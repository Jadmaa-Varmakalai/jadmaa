import { workshopTamilCopy as ta } from '../../lib/workshopTamilCopy';
import React, { useState } from 'react';
import { formatCampaignEventDate, parseCampaignEventDate } from '../../lib/campaignEventDate';
import type { PublicOfferDetails } from '../../lib/api/offerApi';
import { CampaignCheckoutStatus, useCampaignCheckout } from './CampaignCheckoutStatus';
import { adminApi } from '../../lib/api/adminApi';
import { WORKSHOP_BATCHES, WORKSHOP_TIME_ZONE, formatWorkshopSeat } from '../../lib/workshopBatches';
import { resolveWorkshopContent, type WorkshopSection } from '../../lib/workshopContent';
import { CheckCircle2, Phone, MessageCircle, ChevronDown } from 'lucide-react';

const registrationDayLabel = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: WORKSHOP_TIME_ZONE,
});

const tamilEventDate = new Intl.DateTimeFormat('ta-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const tamilDeadline = new Intl.DateTimeFormat('ta-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: WORKSHOP_TIME_ZONE });
export function tamilBatchTime(value: string) {
  const [start, end] = value.split(/\s*[–—-]\s*/);
  const time = (part: string) => {
    const match = part.match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
    if (!match) return part;
    const hour = Number(match[1].split(':')[0]);
    return (match[2].toUpperCase() === 'AM' ? 'காலை' : hour >= 3 && hour < 12 ? 'மாலை' : 'மதியம்') + ' ' + match[1];
  };
  return end ? `${time(start)} – ${time(end)}` : time(value);
}

export const WorkshopDetailsBlocks: React.FC<{ offer?: PublicOfferDetails; tamil?: boolean }> = ({ offer, tamil = false }) => {
  const t = (en: string, ta: string) => tamil ? ta : en;
  const checkout = useCampaignCheckout(offer);
  const editorial = resolveWorkshopContent(offer?.slug.trim().toLowerCase() === 'workshop' ? offer.workshopContent : null);
  const registrationDeadline = offer?.expiresAt ? new Date(offer.expiresAt) : null;
  const date = parseCampaignEventDate(offer?.eventDate);
  const eventDate = tamil && date ? tamilEventDate.format(date) : formatCampaignEventDate(offer?.eventDate);
  const priceLabel = offer ? `₹${offer.offerPrice.toLocaleString('en-IN')}` : '';
  const campaignTitle = offer?.title || 'JADMAA Varmakalai Workshop';
  const sections: WorkshopSection[] = tamil ? [
    { id: 'topics', type: 'topics' as const, title: ta.topicsTitle, topics: ta.topics, body: ta.topicNote },
    { id: 'guidelines', type: 'guidelines' as const, title: ta.guideTitle, body: ta.guidelines.replace(/ \(Heart Surgery\)| \(Internal Organ Surgery\)| \(Major Operation\)/g, '') },
    { id: 'batches', type: 'batches' as const, title: 'பயிற்சிக் குழுக்களும் நேரங்களும்' },
    { id: 'faq', type: 'faq' as const, title: 'அடிக்கடி கேட்கப்படும் கேள்விகள்', questions: ta.faq.map((item, i) => ({
      question: item.question.replace('Batch', 'குழு'),
      answer: i === 1 && priceLabel ? `${priceLabel}/- மட்டும்.`
        : i === 2 ? `மொத்தம் ${offer?.bookingLimit || 100} பேர் மட்டுமே.`
        : i === 3 ? 'முடியாது. கட்டணம் உறுதி செய்யப்பட்ட வரிசைப்படி பயிற்சிக் குழு ஒதுக்கப்படும்.'
        : i === 8 ? ta.confirmation : item.answer,
    })) },
  ] : editorial.sections;
  const [formData, setFormData] = useState({
    fullName: '',
    age: '',
    gender: 'Male',
    mobile: '',
    whatsapp: '',
    city: '',
    medicalIssues: '',
  });
  const [declarations, setDeclarations] = useState({
    truthful: false,
    healthDisclosure: false,
    safetyRules: false,
    managementFinal: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.fullName.trim() || !formData.age.trim() || !formData.mobile.trim() || !formData.whatsapp.trim() || !formData.city.trim()) {
      setError(t('Please fill in all required fields.', 'கட்டாய விவரங்கள் அனைத்தையும் நிரப்புங்கள்.'));
      return;
    }
    if (!declarations.truthful || !declarations.healthDisclosure || !declarations.safetyRules || !declarations.managementFinal) {
      setError(t('Please accept all participant declarations before proceeding.', 'தொடர்வதற்கு முன் பங்கேற்பாளர் ஒப்புதல்கள் அனைத்தையும் ஏற்கவும்.'));
      return;
    }

    setSubmitting(true);
    try {
      if (checkout.enabled) {
        await checkout.begin({ ...formData, name: formData.fullName, acceptedDeclarations: true });
        return;
      }
      await adminApi.submitEnquiry({
        name: formData.fullName.trim(),
        mobile: formData.mobile.trim(),
        email: 'info@jadmaa.com',
        category: 'CLASS',
        type: 'OFFLINE_CLASS',
        courseTitle: priceLabel ? `${campaignTitle} (${priceLabel})` : campaignTitle,
        location: formData.city.trim(),
        message: `Age: ${formData.age}, Gender: ${formData.gender}, WhatsApp: ${formData.whatsapp}, Medical: ${formData.medicalIssues.trim() || 'None'}`,
      });
      setSubmitted(true);
    } catch (err) {
      setError(t(err instanceof Error ? err.message : 'Registration could not be submitted. Please try again.', 'பதிவைச் சமர்ப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ws-details bg-[#180B08] text-[#FAF6F0]">
      <div id="workshop-details" className="scroll-mt-24">
        {(editorial.intro || editorial.venue || eventDate || registrationDeadline) && (
          <div className="ws-section ws-learning ws-accordion-section !pb-0">
            <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
              <div className="ws-section-intro ws-topics-intro max-w-3xl space-y-2">
                {editorial.intro && <p className="font-body whitespace-pre-line text-xs sm:text-sm text-[#E8DDD0]/80">{tamil ? ta.intro : editorial.intro}</p>}
                <p className="font-body text-xs sm:text-sm text-[#E8DDD0]/80">
                  {registrationDeadline && Number.isFinite(registrationDeadline.getTime()) &&
                    <>{t('Registration closes', 'முன்பதிவு முடியும் நாள்:')} <strong className="text-[#FBBF24]">{(tamil ? tamilDeadline : registrationDayLabel).format(registrationDeadline)}</strong> · </>}
                  {t('Event date:', 'பயிற்சி நாள்:')} <strong className="text-[#FBBF24]">{eventDate || t('To be announced', 'தேதி பின்னர் அறிவிக்கப்படும்')}</strong>
                  {editorial.venue && <> · {t('Venue:', 'இடம்:')} <strong className="text-[#FBBF24]">{tamil && editorial.venue === 'To be announced' ? 'இடம் பின்னர் அறிவிக்கப்படும்' : editorial.venue}</strong></>}
                </p>
              </div>
            </div>
          </div>
        )}
        {sections.filter(section => section.type !== 'faq').map((section) => {
          const panelId = `workshop-content-${section.id}`;
          return (
            <section key={section.id} className={`ws-section ws-accordion-section border-t border-[#D97706]/20 text-left ${section.type === 'topics' ? 'ws-learning' : 'ws-batches bg-[#180B08]'}`}>
              <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
                <details open className="ws-disclosure ws-content-section">
                  <summary className="ws-accordion-trigger" aria-controls={panelId}>
                    <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]"><span>{section.title}</span><ChevronDown aria-hidden="true" /></h2>
                  </summary>
                  <div id={panelId} className={`ws-accordion-panel ${section.type === 'topics' ? 'ws-topics-panel' : ''}`}>
                    {section.type === 'topics' ? (
                      <>
                        {section.body && <p className="mb-3 whitespace-pre-line text-sm">{section.body}</p>}
                        <div className="ws-learning-list bg-[#24100C]/90 p-4 sm:p-5 rounded-2xl border border-[#D97706]/30">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(section.topics ?? []).map((topic, i) => (
                              <div key={i} className="ws-topic flex items-center gap-2 text-xs sm:text-sm text-[#FAF6F0] font-medium">
                                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" /><span>{topic}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    ) : section.type === 'guidelines' ? (
                      <div className="ws-policy bg-[#24100C]/90 p-4 sm:p-5 rounded-xl border border-[#D97706]/30 space-y-2 text-xs sm:text-sm text-[#E8DDD0]/80">
                        <ul className="list-disc pl-5 space-y-1">
                          {(section.body ?? '').split('\n').filter(line => line.trim()).map((line, i) => {
                            const separator = line.indexOf(':');
                            return <li key={i}>{separator > 0 && separator < 40
                              ? <><strong className="text-[#FAF6F0]">{line.slice(0, separator + 1)}</strong>{line.slice(separator + 1)}</>
                              : line}</li>;
                          })}
                        </ul>
                      </div>
                    ) : section.type === 'batches' ? (
                      <>
                        <div className="ws-section-intro">
                          <p className="whitespace-pre-line text-xs sm:text-sm text-[#E8DDD0]/80">
                            {section.body || (tamil ? 'கட்டணம் சரிபார்க்கப்பட்ட பிறகு பயிற்சிக் குழுவும் நேரமும் ஒதுக்கப்படும்.' : checkout.enabled ? 'Batches are assigned in confirmed payment order. See your assigned time in My Orders and your confirmation email.' : 'The academy shares your assigned batch and timing after payment verification.')}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                          {WORKSHOP_BATCHES.map(({ batch, firstSeat, lastSeat }, i) => (
                            <div key={batch} className="ws-batch-card bg-[#24100C]/90 p-3.5 sm:p-4 rounded-xl border border-[#D97706]/30 space-y-1">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">{tamil ? `குழு ${String(i + 1).padStart(2, '0')}` : batch}</div>
                              <div className="font-heading font-bold text-base sm:text-lg text-[#FAF6F0]">{tamil ? tamilBatchTime(editorial.batchTimes[i]) : editorial.batchTimes[i]}</div>
                              <div className="text-xs text-[#E8DDD0]/75">{t('Reg', 'பதிவு')} {formatWorkshopSeat(firstSeat)}–{formatWorkshopSeat(lastSeat)} • {lastSeat - firstSeat + 1} {t('Participants', 'பங்கேற்பாளர்கள்')}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="ws-policy whitespace-pre-line rounded-xl border border-[#D97706]/30 bg-[#24100C]/90 p-4 text-sm text-[#E8DDD0]/80">{section.body}</p>
                    )}
                  </div>
                </details>
              </div>
            </section>
          );
        })}
      </div>

      {/* Block C – Payment-Mandatory Registration Form */}
      <section id="workshop-register" className="ws-section ws-register scroll-mt-24 py-6 sm:py-10 bg-gradient-to-b from-[#180B08] to-[#24100C] border-t border-[#D97706]/20 text-left">
        <div className="ws-register-inner max-w-3xl mx-auto px-4 sm:px-6">
          <div className="ws-form-card bg-[#24100C]/95 p-5 sm:p-7 rounded-2xl border border-[#D97706]/40 shadow-xl space-y-4">
            <div>
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
                {tamil ? ta.registration : editorial.copy.registrationTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#E8DDD0]/80 mt-1">
                {tamil ? ta.confirmation : checkout.enabled
                  ? 'Pay through Razorpay. After payment is verified, your confirmation will appear here and on your dashboard, and will be sent to your account email.'
                  : 'Registration is confirmed only after payment verification by the academy.'}
              </p>
              {!tamil && editorial.copy.registrationNote && <p className="mt-2 whitespace-pre-line text-xs sm:text-sm text-[#E8DDD0]/80">{editorial.copy.registrationNote}</p>}
            </div>

            {checkout.id && !checkout.preview ? <CampaignCheckoutStatus checkout={checkout} tamil={tamil} />
              : checkout.enabled && !checkout.preview && !checkout.loading && !checkout.isLoggedIn ? (
                <button type="button" className="ws-submit px-6 py-3 font-bold rounded-full" onClick={checkout.goToSignIn}>
                  {t('Sign in to register', 'பதிவு செய்ய உள்நுழையுங்கள்')}
                </button>
              ) : submitted ? (
              <div className="ws-success p-5 bg-[#180B08] rounded-xl border border-[#D97706]/30 text-center space-y-3">
                <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
                <h3 className="font-heading font-bold text-lg text-[#FAF6F0]">{t('Registration Submitted', 'முன்பதிவுக் கோரிக்கை சமர்ப்பிக்கப்பட்டது')}</h3>
                <p className="text-xs sm:text-sm text-[#E8DDD0]/80">
                  {t(`Thank you, ${formData.fullName}. The academy will contact you with the next steps. This enquiry is not a paid registration.`, `நன்றி, ${formData.fullName}. அடுத்த படிகள் குறித்து அகாடமி உங்களைத் தொடர்புகொள்ளும். இது கட்டணம் செலுத்திய பதிவு அல்ல.`)}
                </p>
                <a
                  href={`https://wa.me/919345220020?text=${encodeURIComponent(`Hello JADMAA, I sent a registration enquiry for ${campaignTitle}${priceLabel ? ` (${priceLabel})` : ''}. Name: ${formData.fullName}, City: ${formData.city}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-xs sm:text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> {t('Confirm on WhatsApp', 'வாட்ஸ்அப்பில் உறுதிசெய்யுங்கள்')}
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && <div role="alert" className="p-2.5 rounded-lg bg-red-950/80 border border-red-500/50 text-xs text-red-200">{error}</div>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ws-fullName" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('Full Name *', ta.form[0] + ' *')}</label>
                    <input
                      type="text"
                      required
                      id="ws-fullName"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="ws-age" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('Age *', ta.form[1] + ' *')}</label>
                      <input
                        type="number"
                        min="8"
                        required
                        id="ws-age"
                        value={formData.age}
                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ws-gender" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('Gender *', ta.form[2] + ' *')}</label>
                      <select
                        id="ws-gender"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                      >
                        <option value="Male">{t('Male', 'ஆண்')}</option>
                        <option value="Female">{t('Female', 'பெண்')}</option>
                        <option value="Other">{t('Other', 'மற்றவை')}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ws-mobile" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('Mobile Number *', ta.form[3] + ' *')}</label>
                    <input
                      type="tel"
                      required
                      id="ws-mobile"
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-whatsapp" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('WhatsApp Number *', ta.form[4] + ' *')}</label>
                    <input
                      type="tel"
                      required
                      id="ws-whatsapp"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ws-city" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('City / District *', ta.form[5] + ' *')}</label>
                    <input
                      type="text"
                      required
                      id="ws-city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ws-medicalIssues" className="block text-xs font-semibold text-[#E8DDD0] mb-1">{t('Medical Issues (other surgeries / health conditions if any)', ta.form[6])}</label>
                  <textarea
                    rows={2}
                    id="ws-medicalIssues"
                    value={formData.medicalIssues}
                    onChange={(e) => setFormData({ ...formData, medicalIssues: e.target.value })}
                    placeholder={t("Write 'None' if not applicable", "பொருந்தாவிட்டால் ‘இல்லை’ என எழுதவும்")}
                    className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5 text-xs text-[#E8DDD0]/80 pt-1">
                  {[
                    { key: 'truthful', label: 'I confirm all information provided above is truthful and accurate.' },
                    { key: 'healthDisclosure', label: 'I have fully disclosed any surgeries or health conditions and understand participation is subject to safety.' },
                    { key: 'safetyRules', label: 'I agree to follow all safety, attire, and training rules during the workshop.' },
                    { key: 'managementFinal', label: 'I agree that JADMAA management’s decision on batch assignment and participation is final.' },
                  ].map((item, idx) => (
                    <label key={item.key} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(declarations as any)[item.key]}
                        onChange={(e) => setDeclarations({ ...declarations, [item.key]: e.target.checked })}
                        className="mt-0.5 accent-[#B12B2B]"
                      />
                      <span>{tamil ? ta.declarations[idx] : item.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="ws-submit w-full py-3 rounded-full bg-gradient-to-r from-[#B12B2B] to-[#D97706] hover:from-[#8F2020] hover:to-[#B45309] text-white font-bold text-sm transition-all cursor-pointer disabled:opacity-60 shadow-lg"
                >
                  {submitting ? t('Please wait…', 'காத்திருக்கவும்…') : checkout.enabled ? t(`Pay ${priceLabel} & Register Now`, `${priceLabel} செலுத்தி இப்போதே பதிவு செய்யுங்கள்`) : t('Submit registration enquiry', 'முன்பதிவுக் கோரிக்கையை அனுப்புங்கள்')}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {sections.filter(section => section.type === 'faq').map(section => (
        <section key={section.id} className="ws-section ws-faq py-6 sm:py-10 bg-[#180B08] border-t border-[#D97706]/20 text-left">
          <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-4">
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">{section.title}</h2>
            <div className="ws-faq-grid grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {(section.questions ?? []).map((item, idx) => {
                const id = `ws-faq-answer-${section.id}-${idx}`;
                const isOpen = openFaq === id;
                return (
                  <div key={id} className="ws-faq-card bg-[#24100C]/90 rounded-xl border border-[#D97706]/30 overflow-hidden">
                    <button type="button" aria-expanded={isOpen} aria-controls={id}
                      onClick={() => setOpenFaq(isOpen ? null : id)}
                      className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer">
                      <h3 className="font-heading font-bold text-sm sm:text-base text-[#FAF6F0]">{item.question}</h3>
                      <ChevronDown className={`w-4 h-4 text-[#F59E0B] shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && <div id={id} className="ws-faq-answer whitespace-pre-line px-3.5 sm:px-4 pb-3.5 sm:pb-4 text-xs sm:text-sm text-[#E8DDD0]/80 border-t border-[#D97706]/15 pt-2.5">{item.answer}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}
      <div className="ws-contact ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 border-t border-[#D97706]/20 text-xs sm:text-sm text-[#E8DDD0]/80">
        <div className="flex items-center gap-2 font-semibold text-[#FAF6F0]">
          <Phone className="w-4 h-4 text-[#F59E0B]" />
          <span><a href="https://wa.me/919345220020" target="_blank" rel="noopener noreferrer">{t('WhatsApp', 'வாட்ஸ்அப்')}</a> / <a href="tel:+919345220020">{t('Call', 'அழைக்க')}: 93452 20020</a></span>
        </div>
        <div className="font-semibold text-[#FAF6F0]">{tamil ? 'ஜாட்மா வர்மக்கலை — தொன்மையான ஆற்றல், நவீனப் பயிற்சி.' : editorial.copy.footerTagline}</div>
      </div>
    </div>
  );
};
