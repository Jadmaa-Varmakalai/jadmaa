import assert from 'node:assert/strict';
import test from 'node:test';
import { publicWorkshopContent, workshopContentSchema } from '../server/modules/offers/workshopContent.js';
import { getWorkshopBatchForSeat, WORKSHOP_CAPACITY } from '../src/lib/workshopBatches.js';

test('validates workshop content, preserving absent vs explicitly empty sections', () => {
  const times = ['8:00 AM – 9:00 AM', '10:00 AM – 11:00 AM', '12:00 PM – 1:00 PM'];
  const content = { venue: ' Main Hall ', intro: 'Workshop note', sections: [], batchTimes: times };
  assert.deepEqual(publicWorkshopContent(' Workshop ', content), { ...content, venue: 'Main Hall' });
  assert.equal(publicWorkshopContent('kids-workshop', content), null);
  assert.deepEqual(publicWorkshopContent('workshop', { intro: 'Note' }), { intro: 'Note' });
  assert.equal(workshopContentSchema.safeParse({ batchTimes: ['1', '   ', '3'] }).success, false);
  assert.equal(workshopContentSchema.safeParse({ batchTimes: ['1', '2'] }).success, false);
  assert.equal(workshopContentSchema.safeParse({ venue: 'x'.repeat(161) }).success, false);
  assert.equal(workshopContentSchema.safeParse({ intro: '<b>HTML</b>' }).success, false);
  assert.equal(workshopContentSchema.safeParse({ bookingLimit: 1000 }).success, false);
  const section = { id: 'topics', title: 'Topics', type: 'topics', topics: ['Example'] };
  assert.equal(workshopContentSchema.safeParse({ sections: [section, section] }).success, false);
  assert.equal(workshopContentSchema.safeParse({ sections: [section] }).success, true);
});

test('configured times alter times only, not 35/35/30 membership or capacity', () => {
  const times: [string, string, string] = ['First time', 'Second time', 'Third time'];
  assert.equal(WORKSHOP_CAPACITY, 100);
  assert.deepEqual([1, 35, 36, 70, 71, 100].map(seat => getWorkshopBatchForSeat(seat, times)?.time),
    ['First time', 'First time', 'Second time', 'Second time', 'Third time', 'Third time']);
  assert.equal(getWorkshopBatchForSeat(101, times), null);
  assert.equal(getWorkshopBatchForSeat(36)?.time, '10:30 AM – 1:30 PM');
});

test('admin save and public landing round-trip canonical workshop content but not other offers', async () => {
  let saved: Record<string, any> = {
    id: 'fixture-id', slug: 'workshop', status: 'PUBLISHED', isEnabled: true,
    title: 'Workshop', shortDescription: '', description: '', originalPrice: 100, offerPrice: 99,
    currentBookings: 0, galleryImages: [], course: null, category: 'UNRELATED_CATEGORY', _count: { bookings: 0 },
  };
  (globalThis as any).prisma = {
    auditLog: { create: async () => ({}) },
    courseOffer: {
      findUnique: async () => saved,
      findFirst: async () => saved,
      findMany: async () => [saved],
      update: async ({ data }: any) => { saved = { ...saved, ...data }; return saved; },
    },
  };
  const { getAdminOffers, getAdminOfferById, updateOffer } = await import('../server/modules/offers/offer.admin.controller.js');
  const { getOfferBySlug } = await import('../server/modules/offers/offer.controller.js');

  async function call(fn: typeof updateOffer, body: Record<string, unknown> = {}) {
    const result = { status: 200, payload: null as any };
    const res = {
      setHeader() {},
      status(code: number) { result.status = code; return res; },
      json(payload: unknown) { result.payload = payload; return res; },
    };
    await fn({ params: { id: saved.id, slug: saved.slug }, query: {}, body, user: { id: 'fixture-admin' } } as any, res as any);
    return result;
  }

  const cfg = { venue: 'Main Hall', sections: [], batchTimes: ['First session', 'Second session', 'Third session'] };
  assert.equal((await call(updateOffer, { workshopContent: cfg })).status, 200);
  assert.equal((await call(updateOffer, { shortDescription: 'updated' })).status, 200);
  assert.equal((await call(updateOffer, { workshopContent: { batchTimes: ['', '2', '3'] } })).status, 400);
  for (const fn of [getAdminOffers, getAdminOfferById, getOfferBySlug]) {
    const result = await call(fn);
    assert.equal(result.status, 200, JSON.stringify(result.payload));
    const data = Array.isArray(result.payload.data) ? result.payload.data[0] : result.payload.data;
    assert.deepEqual(data.workshopContent, cfg);
  }
  saved = { ...saved, slug: 'different-workshop' };
  assert.equal((await call(updateOffer, { workshopContent: { venue: 'Must be ignored' } })).status, 200);
  assert.deepEqual(saved.workshopContent, cfg);
  assert.equal((await call(getOfferBySlug)).payload.data.workshopContent, null);
});
