import type { Request, Response } from 'express';
import type { CampaignRegistration, Prisma } from '@prisma/client';
import { prisma } from '../../db.js';
import { razorpayService } from '../payments/razorpay.service.js';
import { BrevoService } from '../../services/email/brevo.service.js';
import { getFromAddress } from '../../services/email/smtp.provider.js';
import { computeOfferStatus } from './offer.utils.js';
import { formatCampaignEventDate, toCampaignEventDate } from '../../../src/lib/campaignEventDate.js';
import { publicWorkshopContent } from './workshopContent.js';
import { WORKSHOP_CAPACITY, getWorkshopBatchForSeat } from '../../../src/lib/workshopBatches.js';

const HOLD_MS = 20 * 60 * 1000;
const ACTIVE = ['HOLD', 'CONFIRMED'];
const validId = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
type Link = Awaited<ReturnType<typeof razorpayService.getCampaignPaymentLink>>;
type OfferConfig = { slug: string; category?: string | null; pricingType?: string | null; offerPrice: number; currency?: string | null; bookingLimit?: number | null };
export const campaignCheckoutEnabled = () => process.env.CAMPAIGN_HOSTED_CHECKOUT_ENABLED === 'true';
const isFeaturedWorkshop = (slug: string) => slug.toLowerCase() === 'workshop';
export const usesHostedCampaignCheckout = (offer: OfferConfig) =>
  campaignCheckoutEnabled() && offer.offerPrice > 0 && offer.pricingType !== 'ENQUIRY_ONLY' &&
  (!offer.currency || offer.currency === 'INR');
const maxSeats = (offer: OfferConfig) => isFeaturedWorkshop(offer.slug)
  ? Math.min(WORKSHOP_CAPACITY, offer.bookingLimit || WORKSHOP_CAPACITY)
  : offer.bookingLimit || null;
class CheckoutError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const respond = (res: Response, error: unknown) => {
  if (error instanceof CheckoutError) return res.status(error.status).json({ success: false, error: { message: error.message } });
  console.error('[Campaign checkout]', error instanceof Error ? error.name : 'unknown error');
  return res.status(503).json({ success: false, error: { message: 'Checkout could not be verified yet. Please try again shortly.' } });
};
const personId = (req: Request) => (req as Request & { user?: { id?: string } }).user?.id;
const clip = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const publicRegistration = (registration: CampaignRegistration, eventDate?: Date | null) => ({
  eventDate: toCampaignEventDate(eventDate),
  id: registration.id, status: registration.status, amountPaise: registration.amountPaise,
  seatNumber: registration.seatNumber, batchName: registration.batchName,
  batchTime: registration.batchTime, confirmedAt: registration.confirmedAt,
  registrationNumber: registration.status === 'CONFIRMED' ? reference(registration.id) : null,
  checkoutUrl: registration.status === 'HOLD' ? registration.paymentLinkUrl : null,
});
const reference = (id: string) => 'C-' + id;
const lockOffer = (tx: Prisma.TransactionClient, id: string) =>
  tx.$queryRaw`SELECT "id" FROM "CourseOffer" WHERE "id" = ${id} FOR UPDATE`;
const countPaid = (tx: Prisma.TransactionClient, offerId: string) =>
  tx.offerBooking.count({ where: { offerId, status: 'SUCCESS', payment: { status: 'SUCCESS' } } });

export const verifiedCampaignCount = async (offer: OfferConfig & { id: string; currentBookings: number }) =>
  usesHostedCampaignCheckout(offer) && isFeaturedWorkshop(offer.slug) ? countPaid(prisma, offer.id) : offer.currentBookings;

const safeLinkUrl = (link: Link) => {
  const location = new URL(link.short_url);
  if (location.protocol !== 'https:' || !['rzp.io', 'razorpay.com', 'pages.razorpay.com'].includes(location.hostname)) {
    throw new CheckoutError(503, 'Razorpay did not return an approved checkout address.');
  }
  return location.href;
};

async function attachLink(row: CampaignRegistration, link: Link) {
  if (
    link.reference_id !== reference(row.id) || !link.id.startsWith('plink_') ||
    Number(link.amount) !== row.amountPaise || link.currency !== 'INR'
  ) throw new CheckoutError(409, 'The checkout details could not be matched.');
  if (row.paymentLinkId && row.paymentLinkId !== link.id) {
    throw new CheckoutError(409, 'The checkout link did not match this registration.');
  }
  if (!row.paymentLinkId) {
    await prisma.campaignRegistration.updateMany({
      where: { id: row.id, paymentLinkId: null },
      data: { paymentLinkId: link.id, paymentLinkUrl: safeLinkUrl(link) },
    });
  }
  return prisma.campaignRegistration.findUniqueOrThrow({ where: { id: row.id } });
}

async function reconcile(row: CampaignRegistration, knownLink?: Link) {
  if (row.status !== 'HOLD') return row;
  const link = knownLink ?? (row.paymentLinkId
    ? await razorpayService.getCampaignPaymentLink(row.paymentLinkId)
    : await razorpayService.findCampaignPaymentLink(reference(row.id)));
  if (!link) {
    // A failed create can be ambiguous. Only release after the original
    // provider expiration window and an authoritative reference lookup.
    if (Date.now() > row.expiresAt.getTime() + 60000 && !row.paymentLinkId) {
      await prisma.campaignRegistration.updateMany({
        where: { id: row.id, status: 'HOLD', paymentLinkId: null }, data: { status: 'EXPIRED' },
      });
    }
    return prisma.campaignRegistration.findUniqueOrThrow({ where: { id: row.id } });
  }
  row = await attachLink(row, link);
  if (link.status === 'cancelled' || link.status === 'expired') {
    await prisma.campaignRegistration.updateMany({
      where: { id: row.id, status: 'HOLD' }, data: { status: 'EXPIRED' },
    });
    return prisma.campaignRegistration.findUniqueOrThrow({ where: { id: row.id } });
  }
  if (link.status !== 'paid') return row;
  const payments = Array.isArray(link.payments) ? link.payments : [];
  const captures = payments.filter(item => item?.status === 'captured' && typeof item.payment_id === 'string');
  const paymentId = captures.length === 1 ? captures[0].payment_id : null;
  if (Number(link.amount_paid) !== row.amountPaise || !paymentId) {
    throw new CheckoutError(409, 'The full payment could not be verified.');
  }
  const captured = await razorpayService.getPayment(paymentId);
  if (captured.status !== 'captured' || Number(captured.amount) !== row.amountPaise || captured.currency !== 'INR') {
    throw new CheckoutError(409, 'Razorpay has not confirmed capture of the full amount.');
  }

  return prisma.$transaction(async (tx) => {
    await lockOffer(tx, row.offerId);
    const saved = await tx.campaignRegistration.findUniqueOrThrow({ where: { id: row.id }, include: { offer: true } });
    if (saved.status === 'CONFIRMED') return saved;
    if (saved.status !== 'HOLD') throw new CheckoutError(409, 'Payment needs manual review. Please do not pay again.');
    const paid = await countPaid(tx, saved.offerId);
    const limit = maxSeats(saved.offer);
    if (limit !== null && paid >= limit) throw new CheckoutError(409, 'Payment was received but the registration needs manual review. Please do not pay again.');
    const seatNumber = limit !== null || isFeaturedWorkshop(saved.offer.slug) ? paid + 1 : null;
    const batch = isFeaturedWorkshop(saved.offer.slug) && seatNumber
      ? getWorkshopBatchForSeat(seatNumber, publicWorkshopContent(saved.offer.slug, saved.offer.workshopContent)?.batchTimes)
      : null;
    const paidAt = new Date();
    const payment = await tx.payment.create({ data: {
      userId: saved.userId, offerId: saved.offerId, courseId: saved.offer.courseId,
      merchantOrderId: link.id, gatewayTransactionId: paymentId, gateway: 'RAZORPAY',
      amount: saved.amountPaise / 100, currency: 'INR', status: 'SUCCESS', paidAt,
    } });
    const enrollment = saved.offer.courseId ? await tx.enrollment.upsert({
      where: { userId_courseId: { userId: saved.userId, courseId: saved.offer.courseId } },
      create: { userId: saved.userId, courseId: saved.offer.courseId, paymentId: payment.id, status: 'ACTIVE' },
      update: { paymentId: payment.id, status: 'ACTIVE' },
    }) : null;
    const form = saved.registrationData as { mobile?: string };
    await tx.offerBooking.create({ data: {
      bookingNumber: reference(saved.id), offerId: saved.offerId, courseId: saved.offer.courseId,
      userId: saved.userId, paymentId: payment.id, enrollmentId: enrollment?.id,
      category: saved.offer.category, amount: saved.amountPaise / 100, currency: 'INR',
      status: 'SUCCESS', customerName: saved.participantName,
      customerEmail: saved.participantEmail, customerPhone: form.mobile || null,
    } });
    await tx.courseOffer.update({ where: { id: saved.offerId }, data: { currentBookings: { increment: 1 } } });
    return tx.campaignRegistration.update({ where: { id: saved.id }, data: {
      status: 'CONFIRMED', paymentId, confirmedAt: paidAt, seatNumber, batchName: batch?.batch, batchTime: batch?.time,
    } });
  });
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
async function sendConfirmation(row: CampaignRegistration, offerTitle: string, eventDate?: Date | null) {
  if (row.status !== 'CONFIRMED' || process.env.CAMPAIGN_CONFIRMATION_EMAIL_ENABLED !== 'true') return;
  if (getFromAddress().toLowerCase() !== 'info@jadmaa.com') {
    console.error('[Campaign checkout] Confirmation sender is not configured as info@jadmaa.com');
    return;
  }
  const claim = await prisma.campaignRegistration.updateMany({
    where: { id: row.id, emailStatus: 'PENDING' }, data: { emailStatus: 'SENDING' },
  });
  if (!claim.count) return;
  try {
    const workshop = row.batchName && row.batchTime;
    const formattedDate = formatCampaignEventDate(toCampaignEventDate(eventDate));
    const batch = workshop
      ? `<p><strong>${esc(row.batchName!)} · ${esc(row.batchTime!)} IST</strong></p>
        <p>Attend at your assigned time. ${formattedDate ? 'Event date: ' + esc(formattedDate) + '. Venue will be announced separately.' : 'The workshop date and venue will be announced separately.'}</p>
        <h2>Workshop guidelines</h2><ul>
        <li>Declare relevant surgeries or health issues. Follow the academy’s safety guidance.</li>
        <li>Wear loose workout attire and bring a floor mat or cloth, personal gear if needed, and a water bottle. No food or snacks during training.</li>
        <li>Fees are non-refundable once paid. Transfers require prior management approval. If management cancels or changes the date, the team will contact you about rescheduling or resolution.</li></ul>`
      : '<p>Check your dashboard for registration details.</p>';
    const success = await BrevoService.sendEmail(row.participantEmail, 'Your JADMAA registration is confirmed',
      `<p>Hello ${esc(row.participantName)},</p>
      <p>Your registration for <strong>${esc(offerTitle)}</strong> is confirmed.</p>
      <p>Registration: <strong>${esc(reference(row.id))}</strong> · Paid: ₹${(row.amountPaise / 100).toFixed(2)}</p>
      ${batch}<p><a href="https://jadmaa.com/student/orders">View your registration</a></p>`, 'JADMAA Varmakalai', true);
    await prisma.campaignRegistration.update({
      where: { id: row.id }, data: { emailStatus: success ? 'SENT' : 'FAILED' },
    });
  } catch {
    // Do not automatically resend a request whose delivery status is uncertain.
    console.error('[Campaign checkout] Confirmation mail needs reconciliation');
  }
}

export async function startCampaignCheckout(req: Request, res: Response) {
  try {
    const userId = personId(req);
    if (!userId) throw new CheckoutError(401, 'Sign in to register.');
    const offer = await prisma.courseOffer.findUnique({ where: { slug: String(req.params.slug) }, include: { course: true } });
    if (!offer || !usesHostedCampaignCheckout(offer) || !razorpayService.isConfigured()) {
      throw new CheckoutError(503, 'Online registration is unavailable for this campaign.');
    }
    if (!offer.isEnabled || computeOfferStatus(offer) !== 'PUBLISHED' || (offer.course && offer.course.status !== 'PUBLISHED')) {
      throw new CheckoutError(409, 'This campaign is not open for registration.');
    }

    const name = clip(req.body?.name, 100);
    const mobile = clip(req.body?.mobile, 20);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!name || !/^\+?[0-9 ()-]{10,18}$/.test(mobile) || !user?.email) {
      throw new CheckoutError(400, 'A name, valid phone number, and account email are required.');
    }
    const registrationData: Prisma.InputJsonObject = {
      mobile, whatsapp: clip(req.body?.whatsapp, 20), city: clip(req.body?.city, 100),
      age: clip(req.body?.age, 3), gender: clip(req.body?.gender, 30),
      medicalIssues: clip(req.body?.medicalIssues, 1000),
      acceptedDeclarations: req.body?.acceptedDeclarations === true,
    };
    if (offer.category === 'WORKSHOP' && (!registrationData.acceptedDeclarations || !registrationData.whatsapp ||
      !registrationData.city || typeof registrationData.age !== 'string' || !/^\d{1,3}$/.test(registrationData.age) || Number(registrationData.age) < 8 || Number(registrationData.age) > 125)) {
      throw new CheckoutError(400, 'Complete the workshop details and accept the declarations.');
    }
    const stale = await prisma.campaignRegistration.findMany({
      where: { offerId: offer.id, status: 'HOLD', expiresAt: { lt: new Date() } },
      take: 8, orderBy: { expiresAt: 'asc' },
    });
    await Promise.allSettled(stale.map(row => reconcile(row)));
    const { row, created } = await prisma.$transaction(async (tx) => {
      await lockOffer(tx, offer.id);
      const latest = await tx.courseOffer.findUniqueOrThrow({ where: { id: offer.id } });
      if (!usesHostedCampaignCheckout(latest) || !latest.isEnabled || computeOfferStatus(latest) !== 'PUBLISHED') {
        throw new CheckoutError(409, 'This campaign is no longer open for registration.');
      }
      const existing = await tx.campaignRegistration.findFirst({
        where: { offerId: offer.id, userId, status: { in: ACTIVE } },
      });
      if (existing) return { row: existing, created: false };
      if (latest.courseId && await tx.enrollment.findFirst({ where: { courseId: latest.courseId, userId, status: 'ACTIVE' } })) {
        throw new CheckoutError(409, 'You are already enrolled in this course.');
      }
      const legacy = await tx.offerBooking.findFirst({
        where: { offerId: offer.id, userId, status: 'SUCCESS', payment: { status: 'SUCCESS' } },
      });
      if (legacy) throw new CheckoutError(409, 'You already have a paid registration for this campaign.');
      const limit = maxSeats(latest);
      if (limit !== null) {
        const paid = await countPaid(tx, offer.id);
        const held = await tx.campaignRegistration.count({ where: { offerId: offer.id, status: 'HOLD' } });
        if (paid + held >= limit) {
          throw new CheckoutError(409, paid >= limit ? 'This campaign is sold out.' : 'Remaining places are temporarily held in checkout. Try again shortly.');
        }
      }
      const r = await tx.campaignRegistration.create({ data: {
        offerId: offer.id, userId, participantName: name, participantEmail: user.email, registrationData,
        amountPaise: Math.round(latest.offerPrice * 100), expiresAt: new Date(Date.now() + HOLD_MS),
      } });
      return { row: r, created: true };
    });
    if (!created) {
      const original = await reconcile(row);
      await sendConfirmation(original, offer.title, offer.eventDate);
      if (original.status === 'EXPIRED') throw new CheckoutError(409, 'The checkout link expired. Please start again.');
      if (original.status === 'HOLD' && !original.paymentLinkUrl) throw new CheckoutError(409, 'Checkout is being prepared. Please try again shortly.');
      return res.json({ success: true, data: publicRegistration(original, offer.eventDate) });
    }
    const callback = new URL('/offers/' + encodeURIComponent(offer.slug), 'https://jadmaa.com');
    callback.searchParams.set('registration', row.id);
    const link = await razorpayService.createCampaignPaymentLink({
      amountPaise: row.amountPaise, reference: reference(row.id), description: offer.title,
      expiresAt: Math.floor(row.expiresAt.getTime() / 1000), callbackUrl: callback.href,
      customer: { name, email: user.email, contact: mobile },
    });
    const linked = await attachLink(row, link);
    return res.status(201).json({ success: true, data: publicRegistration(linked, offer.eventDate) });
  } catch (error) { return respond(res, error); }
}

export async function verifyCampaignCheckout(req: Request, res: Response) {
  try {
    const id = String(req.params.id);
    const userId = personId(req);
    if (!userId || !validId.test(id)) throw new CheckoutError(404, 'Registration not found.');
    const row = await prisma.campaignRegistration.findFirst({
      where: { id, userId, offer: { slug: String(req.params.slug) } }, include: { offer: { select: { title: true, eventDate: true } } },
    });
    if (!row) throw new CheckoutError(404, 'Registration not found.');
    const updated = await reconcile(row);
    await sendConfirmation(updated, row.offer.title, row.offer.eventDate);
    return res.json({ success: true, data: publicRegistration(updated, row.offer.eventDate) });
  } catch (error) { return respond(res, error); }
}

export async function listMyCampaignRegistrations(req: Request, res: Response) {
  try {
    const userId = personId(req);
    if (!userId) throw new CheckoutError(401, 'Sign in to view registrations.');
    if (!campaignCheckoutEnabled()) return res.json({ success: true, data: [] });
    const rows = await prisma.campaignRegistration.findMany({
      where: { userId, status: 'CONFIRMED' }, orderBy: { confirmedAt: 'desc' }, take: 30,
      include: { offer: { select: { slug: true, title: true, eventDate: true } } },
    });
    return res.json({ success: true, data: rows.map(row => ({ ...publicRegistration(row, row.offer.eventDate), offer: { slug: row.offer.slug, title: row.offer.title } })) });
  } catch (error) { return respond(res, error); }
}

// Called only after the existing Razorpay webhook signature check.
export async function handleCampaignPaymentLinkEvent(linkId: unknown, payloadReference: unknown) {
  if (!campaignCheckoutEnabled() || typeof linkId !== 'string' || !linkId.startsWith('plink_')) return;
  const id = typeof payloadReference === 'string' && payloadReference.startsWith('C-') ? payloadReference.slice(2) : '';
  if (!validId.test(id)) return;
  const row = await prisma.campaignRegistration.findUnique({ where: { id }, include: { offer: { select: { title: true, eventDate: true } } } });
  if (!row) return;
  const link = await razorpayService.getCampaignPaymentLink(linkId);
  const updated = await reconcile(row, link);
  await sendConfirmation(updated, row.offer.title, row.offer.eventDate);
}
