import React, { useState, useEffect } from 'react';
import { SEO } from '../components/common/SEO';
import { adminApi } from '../lib/api/adminApi';
import {
  Clock,
  MapPin,
  Users,
  IndianRupee,
  CheckCircle2,
  ShieldAlert,
  Calendar,
  Phone,
  MessageCircle,
  ArrowDown,
} from 'lucide-react';

const TARGET_DATE = new Date('2027-01-23T07:00:00+05:30').getTime();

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

const BATCHES = [
  { batch: 'Batch 01', reg: '001–035', time: '7:00 AM – 10:00 AM', seats: '35 Participants' },
  { batch: 'Batch 02', reg: '036–070', time: '10:30 AM – 1:30 PM', seats: '35 Participants' },
  { batch: 'Batch 03', reg: '071–100', time: '3:00 PM – 6:00 PM', seats: '30 Participants' },
];

const FAQS = [
  { q: 'What is the workshop duration & fee?', a: '3 hours in-person training. Registration fee is ₹99/-.' },
  { q: 'How many seats are available?', a: 'Limited to 100 participants total across 3 batches. Closes once full.' },
  { q: 'Can I choose my batch?', a: 'Batch Number and timing are assigned by JADMAA management and shared via WhatsApp after payment verification.' },
  { q: 'Do I need prior martial arts experience?', a: 'No. Beginners, youth, men & women, fitness seekers, and children (with parent/guardian consent) can join.' },
  { q: 'What should I bring & what are the food rules?', a: 'Wear loose workout attire, bring a floor mat/cloth, personal gear if any, and a water bottle. No food or snacks are provided or allowed during training except water.' },
  { q: 'Who should avoid or declare medical conditions?', a: 'Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision is final.' },
];

export const WorkshopCampaign: React.FC = () => {
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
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

  useEffect(() => {
    const update = () => {
      const diff = Math.max(0, TARGET_DATE - Date.now());
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  const scrollToRegister = () => {
    document.getElementById('workshop-register')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
      await adminApi.submitEnquiry({
        name: formData.fullName.trim(),
        mobile: formData.mobile.trim(),
        email: 'workshop@jadmaa.com',
        category: 'CLASS',
        type: 'OFFLINE_CLASS',
        courseTitle: 'JADMAA 3 Hours Special Varmakalai Workshop (₹99)',
        location: formData.city.trim(),
        message: `Age: ${formData.age}, Gender: ${formData.gender}, WhatsApp: ${formData.whatsapp}, Medical: ${formData.medicalIssues.trim() || 'None'}`,
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="JADMAA 3 Hours Special Varmakalai Workshop | ₹99 Registration"
        description="Learn the fundamentals of Varmakalai, Tamil traditional martial arts, through guided in-person basic training. 3 hours, ₹99 fee, 100 seats only."
        url="/offers/workshop"
      />

      {/* Block 1 – Hero & Countdown */}
      <section className="py-10 sm:py-14 bg-[#FAF6F0] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-3 max-w-3xl">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#2B2521] leading-[1.15]">
              JADMAA 3 Hours Special Varmakalai Workshop
            </h1>
            <p className="font-body text-base text-[#5C5148] leading-relaxed">
              Learn the fundamentals of Varmakalai, Tamil traditional martial arts, through guided in-person basic training.
            </p>
          </div>

          {/* Key Badges */}
          <div className="flex flex-wrap gap-2.5 text-xs sm:text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8DDD0] text-[#2B2521]">
              <Clock className="w-4 h-4 text-[#b91c1c]" /> 3 Hours
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8DDD0] text-[#2B2521]">
              <MapPin className="w-4 h-4 text-[#b91c1c]" /> Offline (In-Person)
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8DDD0] text-[#b91c1c]">
              <IndianRupee className="w-4 h-4" /> ₹99/- Fee
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E8DDD0] text-[#2B2521]">
              <Users className="w-4 h-4 text-[#b91c1c]" /> 100 Seats Only
            </span>
          </div>

          {/* Countdown + Event Meta */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center bg-white p-5 sm:p-6 rounded-2xl border border-[#E8DDD0] shadow-xs">
            <div className="lg:col-span-6 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#b91c1c]">
                Countdown to 23 January 2027
              </div>
              <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
                {[
                  { label: 'Days', value: countdown.days },
                  { label: 'Hours', value: countdown.hours },
                  { label: 'Minutes', value: countdown.minutes },
                  { label: 'Seconds', value: countdown.seconds },
                ].map((item) => (
                  <div key={item.label} className="bg-[#FAF6F0] border border-[#E8DDD0] rounded-xl py-2.5 px-1">
                    <div className="font-heading font-bold text-xl sm:text-2xl text-[#2B2521] tabular-nums">
                      {String(item.value).padStart(2, '0')}
                    </div>
                    <div className="text-[11px] font-medium text-[#5C5148] uppercase">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3 lg:border-l lg:border-[#E8DDD0] lg:pl-6">
              <div className="text-sm text-[#5C5148] space-y-1">
                <p className="font-semibold text-[#2B2521]">100 registrations available — closes once full</p>
                <p className="flex items-center gap-2"><Calendar className="w-4 h-4 text-[#b91c1c]" /> <span><strong>Date:</strong> To be announced</span></p>
                <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#b91c1c]" /> <span><strong>Venue:</strong> To be announced</span></p>
              </div>
              <button
                type="button"
                onClick={scrollToRegister}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <span>REGISTER NOW – ₹99</span>
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Block 2 – About, 8 Learning Points & Trainer */}
      <section className="py-10 sm:py-12 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
              What You Will Learn
            </h2>
            <p className="font-body text-sm sm:text-base text-[#5C5148] leading-relaxed">
              This is an introductory session only (continued practice is required for full mastery). Open to beginners, martial arts enthusiasts, children (with parent/guardian consent), youth, men &amp; women, fitness seekers, and fellow practitioners.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white p-5 sm:p-6 rounded-2xl border border-[#E8DDD0]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEARNING_TOPICS.map((topic, idx) => (
                  <div key={topic} className="flex items-center gap-2.5 text-sm sm:text-base text-[#2B2521] font-medium">
                    <CheckCircle2 className="w-4 h-4 text-[#b91c1c] shrink-0" />
                    <span>{idx + 1}. {topic}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#E8DDD0] space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#b91c1c]">Lead Trainer</div>
              <h3 className="font-heading font-bold text-xl text-[#2B2521]">
                Varma Kalai Aasan Bojagarajan
              </h3>
              <p className="text-sm text-[#5C5148]">
                Founder, JADMAA Varmakalai — 15+ years of Varmakalai training experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Block 3 – Batches & Essential Safety / Policy Notes */}
      <section className="py-10 sm:py-12 bg-[#FAF6F0] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-1">
            <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
              Workshop Batches &amp; Guidelines
            </h2>
            <p className="text-sm text-[#5C5148]">
              Batch Number and timing are assigned by JADMAA management and shared via WhatsApp after payment verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {BATCHES.map((b) => (
              <div key={b.batch} className="bg-white p-4 sm:p-5 rounded-xl border border-[#E8DDD0] space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#b91c1c]">{b.batch}</div>
                <div className="font-heading font-bold text-lg text-[#2B2521]">{b.time}</div>
                <div className="text-xs text-[#5C5148]">Reg {b.reg} • {b.seats}</div>
              </div>
            ))}
          </div>

          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E8DDD0] space-y-2.5 text-sm text-[#5C5148]">
            <div className="flex items-center gap-2 font-bold text-[#2B2521]">
              <ShieldAlert className="w-4 h-4 text-[#b91c1c]" />
              <span>Safety, Attire, Food &amp; Refund Policy</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Health &amp; Safety:</strong> Avoid if you have had heart surgery, internal organ surgery, or a major operation. Declare any other surgeries or health issues in the form; management’s decision on participation is final.</li>
              <li><strong>Attire &amp; Items:</strong> Wear loose workout attire, bring a floor mat/cloth, personal gear if any, and a water bottle. No food or snacks are provided or allowed during training except water.</li>
              <li><strong>Refund Policy:</strong> Fees are non-refundable once paid (transfers require prior management approval; admin cancellation or date change receives a WhatsApp update and rescheduling/resolution).</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Block 4 – Registration Form */}
      <section id="workshop-register" className="scroll-mt-24 py-10 sm:py-14 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[760px] mx-auto px-4 sm:px-6">
          <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E8DDD0] shadow-xs space-y-5">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
                Workshop Registration
              </h2>
              <p className="text-sm text-[#5C5148] mt-1">
                Razorpay – ₹99/- (confirmed after payment verification; Registration ID, Batch Number, Training Timing &amp; Workshop Instructions sent via WhatsApp).
              </p>
            </div>

            {submitted ? (
              <div className="p-6 bg-[#FAF6F0] rounded-xl border border-[#E8DDD0] text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="font-heading font-bold text-xl text-[#2B2521]">Registration Submitted</h3>
                <p className="text-sm text-[#5C5148]">
                  Thank you, {formData.fullName}. Our team will verify your ₹99/- payment and send your Registration ID, Batch Number, and instructions via WhatsApp.
                </p>
                <a
                  href={`https://wa.me/919345220020?text=${encodeURIComponent(`Hello JADMAA, I registered for the 3 Hours Special Varmakalai Workshop (₹99). Name: ${formData.fullName}, City: ${formData.city}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] text-white font-bold text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> Confirm on WhatsApp
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-sm font-semibold text-[#5C5148] mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-semibold text-[#5C5148] mb-1">Age *</label>
                      <input
                        type="number"
                        min="8"
                        required
                        value={formData.age}
                        onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#5C5148] mb-1">Gender *</label>
                      <select
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm bg-white focus:border-[#b91c1c] outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-sm font-semibold text-[#5C5148] mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5C5148] mb-1">WhatsApp Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5C5148] mb-1">City / District *</label>
                    <input
                      type="text"
                      required
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#5C5148] mb-1">Medical Issues (other surgeries / health conditions if any)</label>
                  <textarea
                    rows={2}
                    value={formData.medicalIssues}
                    onChange={(e) => setFormData({ ...formData, medicalIssues: e.target.value })}
                    placeholder="Write 'None' if not applicable"
                    className="w-full px-3 py-2 rounded-lg border border-[#E8DDD0] text-sm focus:border-[#b91c1c] outline-none resize-none"
                  />
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-[#5C5148] pt-1">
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
                        className="mt-1 accent-[#b91c1c]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'PAY ₹99 & REGISTER NOW'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Block 5 – Short FAQ & Contact */}
      <section className="py-10 sm:py-12 bg-[#FAF6F0] text-left">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2B2521]">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <div key={item.q} className="bg-white p-4 sm:p-5 rounded-xl border border-[#E8DDD0] space-y-1">
                <h3 className="font-heading font-bold text-base text-[#2B2521]">{item.q}</h3>
                <p className="text-sm text-[#5C5148]">{item.a}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#E8DDD0] text-sm text-[#5C5148]">
            <div className="flex items-center gap-2 font-semibold text-[#2B2521]">
              <Phone className="w-4 h-4 text-[#b91c1c]" />
              <span>WhatsApp / Call: 93452 20020</span>
            </div>
            <div className="font-semibold text-[#2B2521]">
              JADMAA Varmakalai — Ancient Power, Modern Training.
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
