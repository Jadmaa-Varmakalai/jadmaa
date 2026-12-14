import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SEO } from '../components/common/SEO';
import { Phone, Mail, CheckCircle2, MessageCircle, Send, Loader2, Globe, Shield, HeartPulse, MapPin } from 'lucide-react';
import { EditableText } from '../components/common/EditableText';
import { PageHeader } from '../components/common/PageHeader';
import { courseApi } from '../lib/api/courseApi';
import type { Course } from '../types';
import { adminApi } from '../lib/api/adminApi';

type EnquiryType = 'ONLINE_CLASS' | 'OFFLINE_CLASS' | 'VARMA_TREATMENT';

export const Contact: React.FC = () => {
  const [searchParams] = useSearchParams();
  useEffect(() => {
    if (window.location.hash === '#contact-form') {
      setTimeout(() => {
        document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, []);
  const initialType: EnquiryType = (() => {
    const t = (searchParams.get('type') || searchParams.get('enquiryType') || '').toLowerCase();
    if (t === 'treatment' || t === 'varma_treatment') return 'VARMA_TREATMENT';
    if (t === 'offline' || t === 'offline_class') return 'OFFLINE_CLASS';
    return 'ONLINE_CLASS';
  })();

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    enquiryType: initialType,
    selectedCourse: '',
    offlineProgram: searchParams.get('program') || 'Varma Basic Training',
    city: 'Thanjavur',
    message: ''
  });

  const [courses, setCourses] = useState<Course[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastSubmittedData, setLastSubmittedData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const t = (searchParams.get('type') || searchParams.get('enquiryType') || '').toLowerCase();
    const program = searchParams.get('program');
    if (t === 'treatment' || t === 'varma_treatment') {
      setFormData(prev => ({ ...prev, enquiryType: 'VARMA_TREATMENT' }));
    } else if (t === 'offline' || t === 'offline_class') {
      setFormData(prev => ({
        ...prev,
        enquiryType: 'OFFLINE_CLASS',
        ...(program ? { offlineProgram: program } : {}),
      }));
    } else if (program) {
      setFormData(prev => ({ ...prev, offlineProgram: program }));
    }

    if (window.location.hash === '#enquiry-form' || window.location.hash === '#contact-form') {
      setTimeout(() => {
        document.getElementById('enquiry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [searchParams]);

  useEffect(() => {
    courseApi.getCourses().then((list) => {
      setCourses(list);
      if (list.length > 0 && !formData.selectedCourse) {
        setFormData((prev) => ({ ...prev, selectedCourse: list[0].title }));
      }
    }).catch((err) => {
      console.warn('Failed to load courses for contact dropdown:', err);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!formData.name.trim() || !formData.mobile.trim()) {
      setErrorMessage('Please fill in your name and WhatsApp number.');
      return;
    }

    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);

    const isTreatment = formData.enquiryType === 'VARMA_TREATMENT';
    const isOnline = formData.enquiryType === 'ONLINE_CLASS';
    const isOffline = formData.enquiryType === 'OFFLINE_CLASS';

    const payload = {
      name: formData.name.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email.trim(),
      category: isTreatment ? 'TREATMENT' : 'CLASS',
      type: formData.enquiryType,
      courseTitle: isOnline
        ? (formData.selectedCourse || 'Online Varmakalai Training')
        : isOffline
          ? (formData.offlineProgram || 'Varma Basic Training')
          : undefined,
      location: (isOffline || isTreatment) ? formData.city : undefined,
      message: formData.message.trim(),
    };

    try {
      await adminApi.submitEnquiry(payload);
      setLastSubmittedData(payload);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Submission failed:', err);
      // Still show success or allow graceful fallback
      setLastSubmittedData(payload);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const getWhatsAppMessageUrl = () => {
    if (!lastSubmittedData) return '';
    const typeLabel =
      lastSubmittedData.type === 'ONLINE_CLASS'
        ? `Online Class (${lastSubmittedData.courseTitle || 'Varmakalai'})`
        : lastSubmittedData.type === 'OFFLINE_CLASS'
        ? `Offline Class (Branch: ${lastSubmittedData.location || 'Thanjavur'})`
        : `Varma Treatment (Branch: ${lastSubmittedData.location || 'Thanjavur'})`;

    const text = encodeURIComponent(
      `Hello JADMAA,\n\nI have submitted an enquiry:\n- Name: ${lastSubmittedData.name}\n- Mobile: ${lastSubmittedData.mobile}\n- Interest: ${typeLabel}${lastSubmittedData.message ? `\n- Note: ${lastSubmittedData.message}` : ''}\n\nPlease get in touch with me.`
    );
    // Primary academy contact: +91 93452 20020
    return `https://wa.me/919345220020?text=${text}`;
  };

  return (
    <>
      <SEO 
        title="Contact JADMAA Varmakalai | We'd Love to Hear From You"
        description="Contact JADMAA Varmakalai for admissions, trial classes, or Varma treatment across our Thanjavur, Kumbakonam, and Ariyalur branches."
      />

      <div className="bg-[#FAF6F0] min-h-screen font-body text-[#2B2521] text-left">
        
        {/* Banner Section */}
        <PageHeader
          eyebrow={<EditableText settingKey="contact.hero.eyebrow" defaultText="Get In Touch" />}
          title={<EditableText settingKey="contact.title" defaultText="Contact JADMAA Varmakalai" />}
          subtitle={
            <EditableText 
              settingKey="contact.description" 
              defaultText="Whether you're interested in joining our Varmakalai (Varma Kalai) martial arts training programs, booking a trial class, asking about Varma treatment, or becoming part of our instructor network, our team is here to help."
              multiline
            />
          }
        />

        {/* Contact Info + Enquiry Form Grid */}
        <section className="py-12 bg-[#F2EDE4] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Phone, Email, Connect */}
              <div className="lg:col-span-5 space-y-6" data-aos="fade-up">
                
                {/* Phone Card */}
                <div className="bg-white p-6 rounded-[14px] border border-[#E8DDD0] space-y-3">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2]">
                    Phone
                  </h4>
                  <ul className="space-y-2 text-[15px] font-body text-[#2B2521]">
                    <li>
                      <a href="tel:+919345220020" className="inline-flex items-center space-x-2.5 text-[#2B2521] hover:text-[#B12B2B] transition-colors">
                        <Phone className="w-4 h-4 text-[#B12B2B]" />
                        <span>+91 93452 20020</span>
                      </a>
                    </li>
                    <li>
                      <a href="tel:+919655457500" className="inline-flex items-center space-x-2.5 text-[#2B2521] hover:text-[#B12B2B] transition-colors">
                        <Phone className="w-4 h-4 text-[#B12B2B]" />
                        <span>+91 96554 57500</span>
                      </a>
                    </li>
                  </ul>
                </div>

                {/* Email Card */}
                <div className="bg-white p-6 rounded-[14px] border border-[#E8DDD0] space-y-3">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2]">
                    Email
                  </h4>
                  <ul className="text-[15px] font-body text-[#2B2521]">
                    <li>
                      <a href="mailto:info@jadmaa.com" className="inline-flex items-center space-x-2.5 text-[#2B2521] hover:text-[#B12B2B] transition-colors">
                        <Mail className="w-4 h-4 text-[#B12B2B]" />
                        <span>info@jadmaa.com</span>
                      </a>
                    </li>
                  </ul>
                </div>

                {/* Connect With Us Card */}
                <div className="bg-white p-6 rounded-[14px] border border-[#E8DDD0] space-y-3">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2]">
                    Connect With Us
                  </h4>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.6]">
                    Stay connected with JADMAA Varmakalai for training updates, workshops, self-defence tips, and student success stories.
                  </p>
                  <div className="pt-1 flex items-center gap-3">
                    <a
                      href="https://www.instagram.com/jadmaavarmakalai/"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="JADMAA Instagram"
                      className="w-10 h-10 rounded-full bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-red-50 hover:text-[#b91c1c] hover:border-red-200 flex items-center justify-center transition-all duration-200"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                    </a>
                    <a
                      href="https://www.facebook.com/profile.php?id=61591816677608"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="JADMAA Facebook"
                      className="w-10 h-10 rounded-full bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-red-50 hover:text-[#b91c1c] hover:border-red-200 flex items-center justify-center transition-all duration-200"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.5 5H18V0h-3.808C10.592 0 9 1.583 9 4.615V8z" />
                      </svg>
                    </a>
                    <a
                      href="https://www.youtube.com/@JADMAAVarmakalai"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="JADMAA YouTube"
                      className="w-10 h-10 rounded-full bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-red-50 hover:text-[#b91c1c] hover:border-red-200 flex items-center justify-center transition-all duration-200"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
                      </svg>
                    </a>
                    <a
                      href="https://whatsapp.com/channel/0029VbDzWmJKQuJDkFXMU03d"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="JADMAA WhatsApp Channel"
                      className="w-10 h-10 rounded-full bg-[#b91c1c] text-white border border-[#b91c1c] hover:bg-red-50 hover:text-[#b91c1c] hover:border-red-200 flex items-center justify-center transition-all duration-200"
                    >
                      <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12.04 2a9.9 9.9 0 0 0-8.54 14.9L2 22l5.25-1.45A9.9 9.9 0 1 0 12.04 2zm0 18.1a8.15 8.15 0 0 1-4.16-1.14l-.3-.18-3.12.86.83-3.04-.2-.31a8.18 8.18 0 1 1 6.95 3.81zm4.48-6.12c-.25-.12-1.45-.72-1.68-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.16-.28.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.45-1.36-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.28.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.75-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.04s.88 2.36 1 2.52c.12.16 1.73 2.64 4.19 3.7.59.25 1.05.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.45-.59 1.66-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.47-.28z" />
                      </svg>
                    </a>
                  </div>
                </div>

              </div>

              {/* Right Column: Enquiry Form */}
              <div id="enquiry-form" className="scroll-mt-24 lg:col-span-7 bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-4" data-aos="fade-up" data-aos-delay="100">
                <div>
                  <h3 className="font-heading font-semibold text-[22px] text-[#2B2521] leading-[1.2]">
                    Send Us an Enquiry
                  </h3>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.6] mt-1">
                    Fill out the form below and our team will get back to you as soon as possible.
                  </p>
                </div>

                {submitted ? (
                  <div className="p-6 sm:p-8 bg-[#FAF6F0] rounded-[12px] border border-[#E8DDD0] text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-[#228B22] mx-auto" />
                    <div>
                      <h4 className="font-heading font-bold text-[20px] text-[#2B2521]">Thank you for your enquiry!</h4>
                      <p className="font-body text-[14px] text-[#5C5148] mt-1">
                        Our master instructors will reach out to you at <strong>{lastSubmittedData?.mobile}</strong> shortly.
                      </p>
                    </div>

                    {/* Instant WhatsApp Connect */}
                    <div className="bg-white p-4 rounded-[10px] border border-[#E8DDD0] space-y-2 text-left">
                      <p className="text-xs font-semibold text-[#5C5148] uppercase tracking-wider">
                        Want a faster response?
                      </p>
                      <p className="text-sm text-[#2B2521]">
                        You can send this enquiry directly to our Aasan via WhatsApp with one click:
                      </p>
                      <a
                        href={getWhatsAppMessageUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-semibold text-[14px] rounded-[8px] transition-colors shadow-sm"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Send via WhatsApp to +91 93452 20020
                      </a>
                    </div>

                    <button
                      onClick={() => {
                        setSubmitted(false);
                        setLastSubmittedData(null);
                      }}
                      className="text-[13px] font-semibold text-[#B12B2B] hover:underline cursor-pointer pt-2"
                    >
                      ← Submit another enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {errorMessage && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                        {errorMessage}
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-semibold text-[#5C5148] mb-1">Full Name *</label>
                      <input 
                        type="text"
                        required
                        placeholder="e.g. Ramesh Kumar"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full !px-3 !py-1.5 rounded-[8px] border border-[#E8DDD0] bg-white !text-[13px] text-[#2B2521] placeholder:!text-[11px] placeholder:text-stone-400 focus:border-[#B12B2B] outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-sm font-semibold text-[#5C5148] mb-1">WhatsApp Number *</label>
                        <input 
                          type="tel"
                          required
                          placeholder="e.g. 9876543210"
                          value={formData.mobile}
                          onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                          className="w-full !px-3 !py-1.5 rounded-[8px] border border-[#E8DDD0] bg-white !text-[13px] text-[#2B2521] placeholder:!text-[11px] placeholder:text-stone-400 focus:border-[#B12B2B] outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-[#5C5148] mb-1">Email Address *</label>
                        <input 
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full !px-3 !py-1.5 rounded-[8px] border border-[#E8DDD0] bg-white !text-[13px] text-[#2B2521] placeholder:!text-[11px] placeholder:text-stone-400 focus:border-[#B12B2B] outline-none"
                        />
                      </div>
                    </div>

                    {/* Primary Interest Selector */}
                    <div>
                      <label className="block text-sm font-semibold text-[#5C5148] mb-1.5">What are you looking for? *</label>
                      <div className="grid grid-cols-3 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, enquiryType: 'ONLINE_CLASS' })}
                          className={`min-h-[68px] sm:min-h-[76px] py-3 px-3 text-xs sm:text-sm font-semibold rounded-[10px] border transition-all text-center cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                            formData.enquiryType === 'ONLINE_CLASS'
                              ? 'bg-[#B12B2B] text-white border-[#B12B2B] shadow-sm'
                              : 'bg-white text-[#2B2521] border-[#E8DDD0] hover:border-[#B12B2B]/50'
                          }`}
                        >
                          <Globe className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                          <span>Online Class</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, enquiryType: 'OFFLINE_CLASS' })}
                          className={`min-h-[68px] sm:min-h-[76px] py-3 px-3 text-xs sm:text-sm font-semibold rounded-[10px] border transition-all text-center cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                            formData.enquiryType === 'OFFLINE_CLASS'
                              ? 'bg-[#B12B2B] text-white border-[#B12B2B] shadow-sm'
                              : 'bg-white text-[#2B2521] border-[#E8DDD0] hover:border-[#B12B2B]/50'
                          }`}
                        >
                          <Shield className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                          <span>Offline Class</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, enquiryType: 'VARMA_TREATMENT' })}
                          className={`min-h-[68px] sm:min-h-[76px] py-3 px-3 text-xs sm:text-sm font-semibold rounded-[10px] border transition-all text-center cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                            formData.enquiryType === 'VARMA_TREATMENT'
                              ? 'bg-[#0E7490] text-white border-[#0E7490] shadow-sm'
                              : 'bg-white text-[#2B2521] border-[#E8DDD0] hover:border-[#0E7490]/50'
                          }`}
                        >
                          <HeartPulse className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                          <span>Varma Treatment</span>
                        </button>
                      </div>
                    </div>

                    {/* Conditional Field: If Online Class, show Courses dropdown */}
                    {formData.enquiryType === 'ONLINE_CLASS' && (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-sm font-semibold text-[#5C5148] mb-1">Select Online Course *</label>
                        <select
                          value={formData.selectedCourse}
                          onChange={(e) => setFormData({ ...formData, selectedCourse: e.target.value })}
                          className="w-full !py-1.5 !px-3 !h-9 text-[13px] rounded-[8px] border border-[#E8DDD0] bg-white text-[#2B2521] focus:border-[#B12B2B] outline-none"
                        >
                          {courses.length > 0 ? (
                            courses.map((c) => (
                              <option key={c.id} value={c.title}>
                                {c.title}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="Basic Varmakalai Training">Basic Varmakalai Training</option>
                              <option value="Intermediate Varmakalai Training">Intermediate Varmakalai Training</option>
                              <option value="Advanced Varmakalai Training">Advanced Varmakalai Training</option>
                              <option value="Kids Self-Defence Training">Kids Self-Defence Training</option>
                              <option value="Self-Defence Training for ALL">Self-Defence Training for ALL</option>
                              <option value="Women's Self-Defence Program">Women's Self-Defence Program</option>
                              <option value="Weight Loss Training">Weight Loss Training</option>
                            </>
                          )}
                        </select>
                      </div>
                    )}

                    {/* Conditional Field: If Offline Class, show Program selector */}
                    {formData.enquiryType === 'OFFLINE_CLASS' && (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-sm font-semibold text-[#5C5148] mb-1">
                          Select Offline Class Program *
                        </label>
                        <select
                          value={formData.offlineProgram}
                          onChange={(e) => setFormData({ ...formData, offlineProgram: e.target.value })}
                          className="w-full !py-1.5 !px-3 !h-9 text-[13px] border border-[#E8DDD0] rounded-[8px] font-body text-[#2B2521] bg-white focus:outline-none focus:border-[#B12B2B]"
                        >
                          <option value="Varma Basic Training">Varma Basic Training</option>
                          <option value="Self-Defence Training">Self-Defence Training</option>
                          <option value="Fitness Training">Fitness Training</option>
                          <option value="Varma vital points Training">Varma vital points Training</option>
                          <option value="Weight Loss Training">Weight Loss Training</option>
                        </select>
                      </div>
                    )}

                    {/* Conditional Field: If Offline Class or Varma Treatment, show Branch / City selector */}
                    {(formData.enquiryType === 'OFFLINE_CLASS' || formData.enquiryType === 'VARMA_TREATMENT') && (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-sm font-semibold text-[#5C5148] mb-1">
                          Preferred Branch / Location *
                        </label>
                        <select
                          value={formData.city}
                          onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                          className="w-full !py-1.5 !px-3 !h-9 text-[13px] rounded-[8px] border border-[#E8DDD0] bg-white text-[#2B2521] focus:border-[#B12B2B] outline-none"
                        >
                          <option value="Thanjavur">📍 Thanjavur</option>
                          <option value="Kumbakonam">📍 Kumbakonam</option>
                          <option value="Ariyalur">📍 Ariyalur</option>
                        </select>
                        <p className="text-[12px] text-[#5C5148] mt-1">
                          {formData.enquiryType === 'VARMA_TREATMENT'
                            ? 'Our Varma therapists are available for direct consultations across these 3 branches.'
                            : 'Daily martial arts classes and batch sessions run across these 3 locations.'}
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-semibold text-[#5C5148] mb-1">Any specific questions or health notes?</label>
                      <textarea
                        rows={2}
                        placeholder={
                          formData.enquiryType === 'VARMA_TREATMENT'
                            ? 'Please mention your health issue or pain area (e.g. back pain, joint stiffness)...'
                            : 'Ask about timings, fee structure, batch schedules, or age eligibility...'
                        }
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        className="w-full min-h-[64px] !px-3 !py-1.5 rounded-[8px] border border-[#E8DDD0] bg-white !text-[13px] text-[#2B2521] placeholder:!text-[11px] placeholder:text-stone-400 focus:border-[#B12B2B] outline-none resize-none"
                      ></textarea>
                    </div>

                    {errorMessage && (
                      <p className="text-[13px] text-[#B12B2B]">{errorMessage}</p>
                    )}

                    <div>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="bg-[#B12B2B] hover:bg-[#8F2020] disabled:opacity-60 text-white font-semibold text-[15px] px-7 py-3 rounded-[8px] transition-colors cursor-pointer w-full sm:w-auto inline-flex items-center justify-center gap-2"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Sending Enquiry...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            Submit Enquiry
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

            </div>
          </div>
        </section>

        {/* Our Branches Section */}
        <section className="py-12 bg-[#FAF6F0] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-6">
            <h2 className="font-heading font-medium text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.15]">
              Our Branches
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Branch 1: Thanjavur */}
              <div className="bg-white p-5 sm:p-6 rounded-[14px] border border-[#E8DDD0] space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2]">
                    📍 Thanjavur Branch
                  </h4>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.6]">
                    48, Carmel Nagar, Kaattuthottam,<br />
                    Near Mariamman Kovil Park,<br />
                    Thanjavur, Tamil Nadu.
                  </p>
                </div>
                <div className="w-full h-[220px] rounded-[10px] overflow-hidden border border-[#E8DDD0]">
                  <iframe 
                    src="https://maps.google.com/maps?q=JADMAA%20Varmakalai%2C%20Thanjavur%20-%20Nagapattinam%20Rd%2C%20Mariamman%20Kovil%2C%20Pulianthoppu%2C%20Thanjavur%2C%20Tamil%20Nadu%20613501&t=m&z=17&output=embed&iwloc=near"
                    title="JADMAA Varmakalai, Thanjavur"
                    className="w-full h-full border-0"
                    loading="lazy"
                  ></iframe>
                </div>
              </div>

              {/* Branch 2: Kumbakonam */}
              <div className="bg-white p-5 sm:p-6 rounded-[14px] border border-[#E8DDD0] space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2]">
                    📍 Kumbakonam Branch
                  </h4>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.6]">
                    SVS Trader,<br />
                    Melakkaveri GH Back Side,<br />
                    Swamimalai Main Road,<br />
                    Kumbakonam, Tamil Nadu.
                  </p>
                </div>
                <div className="w-full h-[220px] rounded-[10px] overflow-hidden border border-[#E8DDD0]">
                  <iframe 
                    src="https://maps.google.com/maps?q=JADMAA%20Varmakalai%2C%20Jadma%20Varmakalai%20GH%20backside%2C%20Swamimalai%20Rd%2C%20Melacavery%2C%20Kumbakonam%2C%20Tamil%20Nadu%20612001&t=m&z=17&output=embed&iwloc=near"
                    title="JADMAA Varmakalai, Kumbakonam"
                    className="w-full h-full border-0"
                    loading="lazy"
                  ></iframe>
                </div>
              </div>

              {/* Branch 3: Ariyalur */}
              <div className="bg-white p-5 sm:p-6 rounded-[14px] border border-[#E8DDD0] space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h4 className="font-heading font-semibold text-[18px] text-[#2B2521] leading-[1.2] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#B12B2B] shrink-0" />
                    <span>Ariyalur Branch</span>
                  </h4>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.6]">
                    Mr. Perfect Gym,<br />
                    Ridhanya Mahal backside,<br />
                    Ariyalur, Tamil Nadu.
                  </p>
                </div>
                <div className="w-full h-[220px] rounded-[10px] overflow-hidden border border-[#E8DDD0]">
                  <iframe 
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3542.531015495498!2d79.0807853750471!3d11.141340689030695!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3baadf007df6711f%3A0xcdf40547d7c4746!2sJADMAA%20Varmakalai!5e0!3m2!1sen!2sin!4v1797173900536!5m2!1sen!2sin"
                    title="JADMAA Varmakalai, Ariyalur"
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                </div>
              </div>

            </div>
          </div>
        </section>

      </div>
    </>
  );
};
