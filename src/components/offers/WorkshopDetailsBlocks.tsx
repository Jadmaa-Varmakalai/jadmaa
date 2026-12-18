import React, { useState } from 'react';
import { formatCampaignEventDate } from '../../lib/campaignEventDate';
import type { PublicOfferDetails } from '../../lib/api/offerApi';
import { CampaignCheckoutStatus, useCampaignCheckout } from './CampaignCheckoutStatus';
import { adminApi } from '../../lib/api/adminApi';
import { WORKSHOP_BATCHES, formatWorkshopSeat } from '../../lib/workshopBatches';
import { CheckCircle2, ShieldAlert, Phone, MessageCircle, ChevronDown } from 'lucide-react';

const LEARNING_TOPICS = [
  'Introduction to Varmakalai',
  'Varma Basic Exercise',
  'Basic Body Movements',
  'Self-Defence Techniques',
  'Traditional Training Methods',
  'Varma Lesson One',
  'Varma Point 3',
  'Awareness & Discipline',
];

const BATCHES = WORKSHOP_BATCHES.map(({ batch, firstSeat, lastSeat, time }) => ({
  batch,
  reg: `${formatWorkshopSeat(firstSeat)}–${formatWorkshopSeat(lastSeat)}`,
  time,
  seats: `${lastSeat - firstSeat + 1} Participants`,
}));

const FAQS = [
  { q: 'What is the workshop duration & fee?', a: '3 hours in-person training. Registration fee is ₹99/-.' },
  { q: 'How many seats are available?', a: 'Limited to 100 participants total across 3 batches. Closes once full.' },
  { q: 'Can I choose my batch?', a: 'Batch Number and timing are assigned by JADMAA management and shared via WhatsApp after payment verification.' },
  { q: 'Do I need prior martial arts experience?', a: 'No. Beginners, youth, men & women, fitness seekers, and children (with parent/guardian consent) can join.' },
  { q: 'What should I bring & what are the food rules?', a: 'Wear loose workout attire, bring a floor mat/cloth, personal gear if any, and a water bottle. No food or snacks are provided or allowed during training except water.' },
  { q: 'Who should avoid or declare medical conditions?', a: 'Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision is final.' },
];

export const WorkshopDetailsBlocks: React.FC<{ offer?: PublicOfferDetails }> = ({ offer }) => {
  const checkout = useCampaignCheckout(offer);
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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!formData.fullName.trim() || !formData.age.trim() || !formData.mobile.trim() || !formData.whatsapp.trim() || !formData.city.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!declarations.truthful || !declarations.healthDisclosure || !declarations.safetyRules || !declarations.managementFinal) {
      setError('Please accept all participant declarations before proceeding.');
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
        courseTitle: 'JADMAA 3 Hours Special Varmakalai Workshop (₹99)',
        location: formData.city.trim(),
        message: `Age: ${formData.age}, Gender: ${formData.gender}, WhatsApp: ${formData.whatsapp}, Medical: ${formData.medicalIssues.trim() || 'None'}`,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration could not be submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ws-details bg-[#180B08] text-[#FAF6F0]">
      <section id="workshop-details" className="ws-section ws-learning ws-accordion-section scroll-mt-24 bg-gradient-to-b from-[#180B08] to-[#24100C] border-t border-[#D97706]/20 text-left">
        <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="ws-section-intro ws-topics-intro max-w-3xl">
            <p className="font-body text-xs sm:text-sm text-[#E8DDD0]/80 leading-relaxed">
              Introductory session only (continued practice required for full mastery). Registration closes <strong className="text-[#FBBF24]">23 January 2027</strong> • {offer?.eventDate ? <>Event date: <strong className="text-[#FBBF24]">{formatCampaignEventDate(offer.eventDate)}</strong> • Venue: <strong className="text-[#FBBF24]">To be announced</strong></> : <>Date &amp; Venue: <strong className="text-[#FBBF24]">To be announced</strong></>}. Open to beginners, enthusiasts, children (with parent/guardian consent), youth, men &amp; women, fitness seekers, and fellow practitioners.
            </p>
          </div>
          <details open className="ws-disclosure ws-content-section">
            <summary className="ws-accordion-trigger" aria-controls="workshop-topics-panel">
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
                <span>Topics Covered in This Session</span>
                <ChevronDown aria-hidden="true" />
              </h2>
            </summary>
            <div id="workshop-topics-panel" className="ws-accordion-panel ws-topics-panel">
              <div className="ws-learning-list bg-[#24100C]/90 p-4 sm:p-5 rounded-2xl border border-[#D97706]/30">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {LEARNING_TOPICS.map((topic) => (
                    <div key={topic} className="ws-topic flex items-center gap-2 text-xs sm:text-sm text-[#FAF6F0] font-medium">
                      <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                      <span>{topic}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </details>
        </div>
      </section>

      <section id="workshop-guidelines" className="ws-section ws-batches ws-accordion-section scroll-mt-24 bg-[#180B08] border-t border-[#D97706]/20 text-left">
        <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <details open className="ws-disclosure ws-content-section">
            <summary className="ws-accordion-trigger" aria-controls="workshop-guidelines-panel">
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
                <span>Guidelines</span>
                <ChevronDown aria-hidden="true" />
              </h2>
            </summary>
            <div id="workshop-guidelines-panel" className="ws-accordion-panel">
              <div className="ws-policy bg-[#24100C]/90 p-4 sm:p-5 rounded-2xl border border-[#D97706]/30 space-y-2 text-xs sm:text-sm text-[#E8DDD0]/80">
                <div className="flex items-center gap-2 font-bold text-[#FAF6F0]">
                  <ShieldAlert className="w-4 h-4 text-[#F59E0B]" />
                  <span>Safety, Attire, Food &amp; Refund Policy</span>
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong className="text-[#FAF6F0]">Health &amp; Safety:</strong> Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision on participation is final.</li>
                  <li><strong className="text-[#FAF6F0]">Attire &amp; Items:</strong> Wear loose workout attire, bring a floor mat/cloth, personal gear if any, and a water bottle. No food or snacks are provided or allowed during training except water.</li>
                  <li><strong className="text-[#FAF6F0]">Refund Policy:</strong> Fees are non-refundable once paid (transfers require prior management approval; admin cancellation or date change receives a WhatsApp update and rescheduling/resolution).</li>
                </ul>
              </div>
            </div>
          </details>
        </div>
      </section>

      <section id="workshop-batches" className="ws-section ws-batches ws-accordion-section scroll-mt-24 bg-[#180B08] border-t border-[#D97706]/20 text-left">
        <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <details open className="ws-disclosure ws-content-section">
            <summary className="ws-accordion-trigger" aria-controls="workshop-batches-panel">
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
                <span>Workshop Batches</span>
                <ChevronDown aria-hidden="true" />
              </h2>
            </summary>
            <div id="workshop-batches-panel" className="ws-accordion-panel">
              <div className="ws-section-intro space-y-1">
                <p className="text-xs sm:text-sm text-[#E8DDD0]/80">
                  {checkout.enabled ? 'For this workshop, batches are allocated in confirmed payment order. Your batch appears in your dashboard and confirmation email.' : 'Batch number and timing are shared after payment verification.'}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                {BATCHES.map((b) => (
                  <div key={b.batch} className="ws-batch-card bg-[#24100C]/90 p-3.5 sm:p-4 rounded-xl border border-[#D97706]/30 space-y-1">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">{b.batch}</div>
                    <div className="font-heading font-bold text-base sm:text-lg text-[#FAF6F0]">{b.time}</div>
                    <div className="text-xs text-[#E8DDD0]/75">Reg {b.reg} • {b.seats}</div>
                  </div>
                ))}
              </div>
            </div>
          </details>
        </div>
      </section>

      {/* Block C – Payment-Mandatory Registration Form */}
      <section id="workshop-register" className="ws-section ws-register scroll-mt-24 py-6 sm:py-10 bg-gradient-to-b from-[#180B08] to-[#24100C] border-t border-[#D97706]/20 text-left">
        <div className="ws-register-inner max-w-3xl mx-auto px-4 sm:px-6">
          <div className="ws-form-card bg-[#24100C]/95 p-5 sm:p-7 rounded-2xl border border-[#D97706]/40 shadow-xl space-y-4">
            <div>
              <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
                Workshop Registration
              </h2>
              <p className="text-xs sm:text-sm text-[#E8DDD0]/80 mt-1">
                {checkout.enabled
                  ? 'Pay through Razorpay. After payment is verified, your confirmation will appear here and on your dashboard, and will be sent to your account email.'
                  : 'Registration is confirmed only after payment verification by the academy.'}
              </p>
            </div>

            {checkout.id && !checkout.preview ? <CampaignCheckoutStatus checkout={checkout} />
              : checkout.enabled && !checkout.preview && !checkout.loading && !checkout.isLoggedIn ? (
                <button type="button" className="ws-submit px-6 py-3 font-bold rounded-full" onClick={checkout.goToSignIn}>
                  Sign in to register
                </button>
              ) : submitted ? (
              <div className="ws-success p-5 bg-[#180B08] rounded-xl border border-[#D97706]/30 text-center space-y-3">
                <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
                <h3 className="font-heading font-bold text-lg text-[#FAF6F0]">Registration Submitted</h3>
                <p className="text-xs sm:text-sm text-[#E8DDD0]/80">
                  Thank you, {formData.fullName}. The academy will contact you with the next steps. This enquiry is not a paid registration.
                </p>
                <a
                  href={`https://wa.me/919345220020?text=${encodeURIComponent(`Hello JADMAA, I registered for the 3 Hours Special Varmakalai Workshop (₹99). Name: ${formData.fullName}, City: ${formData.city}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-xs sm:text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> Confirm on WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {error && <div role="alert" className="p-2.5 rounded-lg bg-red-950/80 border border-red-500/50 text-xs text-red-200">{error}</div>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ws-fullName" className="block text-xs font-semibold text-[#E8DDD0] mb-1">Full Name *</label>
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
                      <label htmlFor="ws-age" className="block text-xs font-semibold text-[#E8DDD0] mb-1">Age *</label>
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
                      <label htmlFor="ws-gender" className="block text-xs font-semibold text-[#E8DDD0] mb-1">Gender *</label>
                      <select
                        id="ws-gender"
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ws-mobile" className="block text-xs font-semibold text-[#E8DDD0] mb-1">Mobile Number *</label>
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
                    <label htmlFor="ws-whatsapp" className="block text-xs font-semibold text-[#E8DDD0] mb-1">WhatsApp Number *</label>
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
                    <label htmlFor="ws-city" className="block text-xs font-semibold text-[#E8DDD0] mb-1">City / District *</label>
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
                  <label htmlFor="ws-medicalIssues" className="block text-xs font-semibold text-[#E8DDD0] mb-1">Medical Issues (other surgeries / health conditions if any)</label>
                  <textarea
                    rows={2}
                    id="ws-medicalIssues"
                    value={formData.medicalIssues}
                    onChange={(e) => setFormData({ ...formData, medicalIssues: e.target.value })}
                    placeholder="Write 'None' if not applicable"
                    className="w-full px-3 py-2 rounded-lg border border-[#D97706]/30 bg-[#180B08] text-[#FAF6F0] text-sm focus:border-[#F59E0B] outline-none resize-none"
                  />
                </div>

                <div className="space-y-1.5 text-xs text-[#E8DDD0]/80 pt-1">
                  {[
                    { key: 'truthful', label: 'I confirm all information provided above is truthful and accurate.' },
                    { key: 'healthDisclosure', label: 'I have fully disclosed any surgeries or health conditions and understand participation is subject to safety.' },
                    { key: 'safetyRules', label: 'I agree to follow all safety, attire, and training rules during the workshop.' },
                    { key: 'managementFinal', label: 'I agree that JADMAA management’s decision on batch assignment and participation is final.' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(declarations as any)[item.key]}
                        onChange={(e) => setDeclarations({ ...declarations, [item.key]: e.target.checked })}
                        className="mt-0.5 accent-[#B12B2B]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="ws-submit w-full py-3 rounded-full bg-gradient-to-r from-[#B12B2B] to-[#D97706] hover:from-[#8F2020] hover:to-[#B45309] text-white font-bold text-sm transition-all cursor-pointer disabled:opacity-60 shadow-lg"
                >
                  {submitting ? 'Please wait…' : checkout.enabled ? `Pay ₹${offer?.offerPrice.toLocaleString('en-IN')} & Register Now` : 'Submit registration enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Block D – Short FAQ & Contact */}
      <section className="ws-section ws-faq py-6 sm:py-10 bg-[#180B08] border-t border-[#D97706]/20 text-left">
        <div className="ws-section-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-4">
          <h2 className="font-heading font-bold text-xl sm:text-2xl text-[#FAF6F0]">
            Frequently Asked Questions
          </h2>
          <div className="ws-faq-grid grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="ws-faq-card bg-[#24100C]/90 rounded-xl border border-[#D97706]/30 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`ws-faq-answer-${idx}`}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <h3 className="font-heading font-bold text-sm sm:text-base text-[#FAF6F0]">{item.q}</h3>
                    <ChevronDown className={`w-4 h-4 text-[#F59E0B] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div id={`ws-faq-answer-${idx}`} className="ws-faq-answer px-3.5 sm:px-4 pb-3.5 sm:pb-4 text-xs sm:text-sm text-[#E8DDD0]/80 border-t border-[#D97706]/15 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="ws-contact flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-[#D97706]/20 text-xs sm:text-sm text-[#E8DDD0]/80">
            <div className="flex items-center gap-2 font-semibold text-[#FAF6F0]">
              <Phone className="w-4 h-4 text-[#F59E0B]" />
              <span><a href="https://wa.me/919345220020" target="_blank" rel="noopener noreferrer">WhatsApp</a> / <a href="tel:+919345220020">Call: 93452 20020</a></span>
            </div>
            <div className="font-semibold text-[#FAF6F0]">
              JADMAA Varmakalai — Ancient Power, Modern Training.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
