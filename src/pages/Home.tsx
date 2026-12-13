import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SEO, buildMedicalBusinessSchema } from '../components/common/SEO';
import { CourseCard } from '../components/courses/CourseCard';
import { mockTestimonials } from '../data/testimonials';
import { CheckCircle2, ArrowRight, Star, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import { courseApi } from '../lib/api/courseApi';
import type { Course } from '../types';
import { reviewsApi, type Testimonial } from '../lib/api/reviewsApi';
import { CountUp } from '../components/common/CountUp';
import { useSiteContent } from '../context/SiteContentContext';
import { ScrollReveal } from '../components/ScrollReveal';

export const Home: React.FC = () => {
  const { content } = useSiteContent();
  const { home, contact, about } = content;

  // Read static stats from canonical SiteContent with safe numeric parsing
  const traditionValue = parseInt(home.stats.traditionValue || '1000', 10) || 1000;
  const branchesValue = parseInt(home.stats.branchesValue || String(contact.branches.length || 3), 10) || 3;
  const fallbackCoursesValue = parseInt(home.stats.coursesFallbackValue || '5', 10) || 5;
  const experienceValue = parseInt(home.stats.experienceValue || '10', 10) || 10;

  const [featuredCourses, setFeaturedCourses] = useState<Course[]>(() => {
    const cached = courseApi.getCachedCourses();
    return cached.length > 0 ? cached : [];
  });
  const [loading, setLoading] = useState(() => courseApi.getCachedCourses().length === 0);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => mockTestimonials as any);

  // Dynamically derive Structured Courses stat from live published courses
  const liveCoursesCount = featuredCourses.filter(
    (c) => c.status !== 'DRAFT' && c.status !== 'ARCHIVED'
  ).length;
  const coursesValue =
    liveCoursesCount > 0 || (!loading && !coursesError)
      ? liveCoursesCount
      : fallbackCoursesValue;

  // Featured Courses Carousel State
  const coursesTrackRef = React.useRef<HTMLDivElement>(null);
  const [coursesDirection, setCoursesDirection] = useState<'left' | 'right'>('right');
  const [coursesPaused, setCoursesPaused] = useState<boolean>(false);
  const [isCoursesDragging, setIsCoursesDragging] = useState<boolean>(false);
  const coursesDragStart = React.useRef<{ startX: number; scrollLeft: number }>({ startX: 0, scrollLeft: 0 });
  const [activeCourseIndex, setActiveCourseIndex] = useState(0);

  const handleCoursesScroll = () => {
    if (!coursesTrackRef.current) return;
    const { scrollLeft, clientWidth } = coursesTrackRef.current;
    const cardWidth = clientWidth * 0.78;
    const newIndex = Math.round(scrollLeft / (cardWidth || 1));
    setActiveCourseIndex(Math.min(featuredCourses.length - 1, Math.max(0, newIndex)));
  };

  // Testimonials Carousel State
  const testimonialsTrackRef = React.useRef<HTMLDivElement>(null);
  const [testimonialsPaused, setTestimonialsPaused] = useState<boolean>(false);
  const [isTestimonialsDragging, setIsTestimonialsDragging] = useState<boolean>(false);
  const testimonialsDragStart = React.useRef<{ startX: number; scrollLeft: number }>({ startX: 0, scrollLeft: 0 });

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await courseApi.getCourses();
        if (Array.isArray(data)) {
          setFeaturedCourses(data);
          setCoursesError(null);
        }
      } catch (err: any) {
        console.error('Failed to fetch courses', err);
        if (featuredCourses.length === 0) {
          setCoursesError(err?.message || 'Failed to load courses');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
    const fetchTestimonials = async () => {
      try {
        const data = await reviewsApi.getReviews();
        if (data && data.length > 0) {
          setTestimonials(data);
        }
      } catch (err) {
        console.warn('Failed to fetch dynamic testimonials, using default', err);
      }
    };
    fetchTestimonials();
  }, []);

  // Finite ping-pong smooth auto-scroll animation loop for Featured Courses
  useEffect(() => {
    const el = coursesTrackRef.current;
    if (!el) return;

    let animId: number;
    let pauseTimeout: ReturnType<typeof setTimeout> | null = null;
    let isPausedAtEdge = false;
    const speed = 0.8; // pixels per frame

    const step = () => {
      if (!coursesPaused && !isCoursesDragging && !isPausedAtEdge && el) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 10) {
          if (coursesDirection === 'right') {
            el.scrollLeft += speed;
            if (el.scrollLeft >= maxScroll - 2) {
              isPausedAtEdge = true;
              pauseTimeout = setTimeout(() => {
                setCoursesDirection('left');
                isPausedAtEdge = false;
              }, 1500);
            }
          } else {
            el.scrollLeft -= speed;
            if (el.scrollLeft <= 2) {
              isPausedAtEdge = true;
              pauseTimeout = setTimeout(() => {
                setCoursesDirection('right');
                isPausedAtEdge = false;
              }, 1500);
            }
          }
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(animId);
      if (pauseTimeout) clearTimeout(pauseTimeout);
    };
  }, [coursesDirection, coursesPaused, isCoursesDragging, featuredCourses]);

  // Continuous seamless infinite auto-scroll loop for Testimonials (Right to Left: 1 to N)
  useEffect(() => {
    const el = testimonialsTrackRef.current;
    if (!el) return;

    let animId: number;
    const speed = 0.85; // pixels per frame

    const step = () => {
      if (!testimonialsPaused && !isTestimonialsDragging && el) {
        el.scrollLeft += speed;
        // When scrolled past one full set of reviews, seamlessly offset back
        const segmentWidth = el.scrollWidth / 3;
        if (segmentWidth > 0 && el.scrollLeft >= segmentWidth) {
          el.scrollLeft -= segmentWidth;
        }
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [testimonialsPaused, isTestimonialsDragging, testimonials]);

  // Window-level mouse drag handling for Courses track (finite clamped scroll)
  useEffect(() => {
    if (!isCoursesDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = coursesTrackRef.current;
      if (!el) return;
      e.preventDefault();
      const maxScroll = el.scrollWidth - el.clientWidth;
      const walk = (e.pageX - coursesDragStart.current.startX) * 1.5;
      el.scrollLeft = Math.max(0, Math.min(maxScroll, coursesDragStart.current.scrollLeft - walk));
    };

    const handleMouseUp = () => {
      setIsCoursesDragging(false);
      setCoursesPaused(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isCoursesDragging]);

  // Window-level mouse drag handling for Testimonials track (infinite wrap)
  useEffect(() => {
    if (!isTestimonialsDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = testimonialsTrackRef.current;
      if (!el) return;
      e.preventDefault();
      const walk = (e.pageX - testimonialsDragStart.current.startX) * 1.5;
      el.scrollLeft = testimonialsDragStart.current.scrollLeft - walk;
      const segmentWidth = el.scrollWidth / 3;
      if (segmentWidth > 0) {
        if (el.scrollLeft >= segmentWidth * 2) el.scrollLeft -= segmentWidth;
        if (el.scrollLeft < 0) el.scrollLeft += segmentWidth;
      }
    };

    const handleMouseUp = () => {
      setIsTestimonialsDragging(false);
      setTestimonialsPaused(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isTestimonialsDragging]);

  // Manual roll helpers for Courses
  const scrollCoursesBy = (delta: number, newDirection?: 'left' | 'right') => {
    if (newDirection) setCoursesDirection(newDirection);
    if (coursesTrackRef.current) {
      coursesTrackRef.current.scrollBy({ left: delta, behavior: 'smooth' });
    }
  };

  // Manual roll helpers for Testimonials
  const scrollTestimonialsBy = (delta: number) => {
    if (testimonialsTrackRef.current) {
      testimonialsTrackRef.current.scrollBy({ left: delta, behavior: 'smooth' });
    }
  };

  const wellnessServices = home.wellness.cards;

  return (
    <>
      <SEO 
        title="JADMAA Varmakalai | Authentic Varmam Courses, Martial Arts & Siddha Therapy"
        description="Learn authentic Varmakalai, traditional Tamil martial arts, and Siddha vital points therapy. Certified lineage courses & clinical healing in Thanjavur, Kumbakonam & Ariyalur."
        keywords="varmakalai course online, learn varma points, varmakalai training thanjavur, varmakalai treatment for back pain, tamil traditional martial arts, varmam self defence"
        url="/"
        schema={buildMedicalBusinessSchema()}
      />

      {/* 1. HERO SECTION */}
      <section className="relative bg-[#FAF6F0] pt-5 pb-10 sm:pt-7 sm:pb-12 md:pt-8 md:pb-14 border-b border-[#E8DDD0] overflow-x-hidden">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-6 items-center">
            
            {/* Left Column (on desktop): Hero Content */}
            <ScrollReveal immediate className="lg:col-span-7 space-y-3.5 sm:space-y-4 text-left relative z-20">
              
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-[#B12B2B] block font-body">
                {home.hero.eyebrow}
              </div>

              <h1 className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#2B2521] tracking-tight leading-[1.15]">
                {home.hero.title}
              </h1>

              <p className="mb-0 text-sm sm:text-base text-[#5C5148] max-w-2xl leading-relaxed font-normal font-body whitespace-pre-line">
                {home.hero.subtitle}
              </p>

              {/* Shared Width Wrapper for Single-Row Stats + CTA Buttons */}
              <div className="w-full max-w-full sm:max-w-[24rem] lg:max-w-xl border-t border-[#E8DDD0] pt-4 mt-4">
                <div className="grid grid-cols-4 gap-2 sm:gap-4 lg:gap-6 text-center">
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-base sm:text-lg lg:text-2xl text-[#2B2521] leading-tight min-h-[1.25em] flex items-center justify-center contain-layout">
                      <CountUp end={traditionValue} suffix="+" />
                    </div>
                    <div className="font-body text-[0.625rem] sm:text-xs text-[#5C5148] leading-snug mt-0.5 font-medium">
                      {home.stats.traditionLabel}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="font-heading font-bold text-base sm:text-lg lg:text-2xl text-[#2B2521] leading-tight min-h-[1.25em] flex items-center justify-center contain-layout">
                      <CountUp end={branchesValue} />
                    </div>
                    <div className="font-body text-[0.625rem] sm:text-xs text-[#5C5148] leading-snug mt-0.5 font-medium">
                      {home.stats.branchesLabel}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="font-heading font-bold text-base sm:text-lg lg:text-2xl text-[#2B2521] leading-tight min-h-[1.25em] flex items-center justify-center contain-layout">
                      <CountUp end={coursesValue} />
                    </div>
                    <div className="font-body text-[0.625rem] sm:text-xs text-[#5C5148] leading-snug mt-0.5 font-medium">
                      {coursesValue === 1 && home.stats.coursesLabel === 'Structured Courses'
                        ? 'Structured Course'
                        : home.stats.coursesLabel}
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="font-heading font-bold text-base sm:text-lg lg:text-2xl text-[#2B2521] leading-tight min-h-[1.25em] flex items-center justify-center contain-layout">
                      <CountUp end={experienceValue} suffix="+" />
                    </div>
                    <div className="font-body text-[0.625rem] sm:text-xs text-[#5C5148] leading-snug mt-0.5 font-medium">
                      {home.stats.experienceLabel}
                    </div>
                  </div>
                </div>

                {/* CTA Buttons aligned to exact same width */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <Link 
                    to={home.hero.primaryCtaHref || '/contact'} 
                    className="btn-jadmaa-primary w-full min-h-[2.75rem] text-sm !py-0 !px-3.5 sm:!px-4 text-center justify-center whitespace-nowrap font-semibold shadow-sm"
                  >
                    {home.hero.primaryCtaLabel}
                  </Link>
                  <Link 
                    to={home.hero.secondaryCtaHref || '/contact'} 
                    className="btn-jadmaa-outline w-full min-h-[2.75rem] text-sm !py-0 !px-3.5 sm:!px-4 text-center justify-center whitespace-nowrap font-semibold shadow-sm"
                  >
                    {home.hero.secondaryCtaLabel}
                  </Link>
                </div>
              </div>

            </ScrollReveal>

            {/* Right Column (on desktop): Hero Practitioner Kick Image (nudged right on desktop, compact above-the-fold on mobile) */}
            <ScrollReveal immediate desktopDelayMs={100} className="lg:col-span-5 flex justify-center lg:justify-end items-end relative z-10 min-h-0 sm:min-h-[300px] lg:min-h-[420px] mt-4 sm:mt-6 lg:mt-0 pt-2 pb-1 lg:pt-2 lg:pb-0 lg:pl-8 xl:pl-12 lg:mr-0 xl:mr-0 overflow-visible">
              <div className="relative group cursor-pointer animate-float inline-flex justify-center w-full max-w-full text-center will-change-transform">
                <picture className="block max-w-full">
                  <source type="image/avif" srcSet="/images/optimized/hero-kick-action-transparent-386w.avif 386w, /images/optimized/hero-kick-action-transparent.avif 386w" />
                  <source type="image/webp" srcSet="/images/optimized/hero-kick-action-transparent-386w.webp 386w, /images/optimized/hero-kick-action-transparent.webp 386w" />
                  <img 
                    src="/images/optimized/hero-kick-action-transparent.webp" 
                    alt="Varmakalai Practitioner Stance" 
                    fetchPriority="high"
                    loading="eager"
                    decoding="async"
                    className="h-[260px] sm:h-[300px] lg:h-[540px] xl:h-[580px] max-h-[260px] sm:max-h-[300px] lg:max-h-[540px] xl:max-h-[580px] max-w-full w-auto object-contain object-top mx-auto drop-shadow-[0_20px_40px_rgba(177,43,43,0.22)] hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </picture>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>

      {/* 2. WHAT IS VARMAKALAI SECTION (Balanced Editorial Flow — No Cards) */}
      <section className="py-12 lg:py-16 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
            {/* Left Column: Heading & Sacred Quote */}
            <div className="lg:col-span-4 space-y-4" data-aos="fade-up">
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-[38px] text-[#241E1B] leading-[1.18] tracking-tight">
                What is Varmakalai
              </h2>
              <blockquote className="font-heading text-lg sm:text-xl font-semibold text-[#2B2521] italic border-l-4 border-[#B12B2B] pl-4 py-1">
                {about.sacredScience.quote}
              </blockquote>
            </div>

            {/* Right Column: Flowing Editorial Paragraphs */}
            <div className="lg:col-span-8 space-y-4 font-body text-[15px] md:text-base text-[#5C5148] leading-[1.75]" data-aos="fade-up" data-aos-delay="100">
              <p className="whitespace-pre-line">
                {about.sacredScience.description}
              </p>

              <p className="text-sm text-[#B12B2B] font-semibold leading-relaxed">
                <strong className="text-[#2B2521]">
                  {about.sacredScience.expressionsLabel.replace(/:+\s*$/, '')}:{' '}
                </strong>
                {about.sacredScience.expressionsList.replace(/\s*•\s*/g, ', ').replace(/\.?$/, '.')}
              </p>

              <p className="whitespace-pre-line">
                {about.lineage.description}
              </p>

              {about.traditions.map((tradition, idx) => (
                <p key={`${tradition.title}-${idx}`} className="whitespace-pre-line">
                  <strong className="text-[#2B2521] font-heading text-lg">{tradition.title}: </strong>
                  {tradition.description}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. ABOUT JADMAA TEASER SECTION */}
      <section className="py-14 lg:py-20 bg-[#FAF6F0] border-b border-[#EBE3D7] text-left overflow-hidden relative">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            
            {/* Right Column (on desktop): About Content */}
            <div className="lg:col-span-8 order-1 lg:order-2 space-y-5" data-aos="fade-up" data-aos-delay="100">
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl lg:text-[38px] text-[#241E1B] leading-[1.18] tracking-tight">
                {home.about.title}
              </h2>
              <div className="space-y-4 font-body text-base md:text-[1.03125rem] text-[#554A42] leading-[1.7] max-w-3xl">
                <p className="whitespace-pre-line">{home.about.paragraph1}</p>
                <p className="whitespace-pre-line">{home.about.paragraph2}</p>
              </div>
              <div className="pt-2">
                <Link 
                  to="/about" 
                  className="inline-flex items-center gap-1.5 font-bold text-[0.9375rem] text-[#B12B2B] hover:text-[#8F2020] transition-colors group font-body"
                >
                  <span>{home.about.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 text-[#B12B2B]" />
                </Link>
              </div>
            </div>

            {/* Left Column (on desktop): Martial Stance Image */}
            <ScrollReveal className="lg:col-span-4 order-2 lg:order-1 flex justify-center items-center relative">
              {/* Subtle ambient aura behind martial stance */}
              <div className="absolute w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-[#B12B2B]/5 blur-3xl pointer-events-none -z-0" />
              <div className="relative z-10 w-full flex justify-center">
                <picture>
                  <source type="image/webp" srcSet="/images/pose-dab-red-transparent.webp" />
                  <img 
                    src="/images/pose-dab-red-transparent.png" 
                    alt="Varmakalai practitioner demonstrating a traditional stance" 
                    loading="lazy"
                    decoding="async"
                    className="h-[250px] sm:h-[320px] lg:h-[360px] max-w-full w-auto mx-auto object-contain object-top drop-shadow-[0_16px_36px_rgba(43,37,33,0.12)] hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </picture>
              </div>
            </ScrollReveal>

          </div>
        </div>
      </section>

      {/* 4. MARTIAL ARTS TRAINING AT JADMAA VARMAKALAI SECTION */}
      <section className="py-12 sm:py-16 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left overflow-hidden">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-10 sm:space-y-12">
          
          {/* Top Row: Left Image & Right Section Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Right Column (on desktop): Big Martial Arts Stance Image */}
            <ScrollReveal className="lg:col-span-5 order-2 lg:order-2 flex justify-center items-center">
              <div className="relative group text-center">
                <picture>
                  <source type="image/avif" srcSet="/images/optimized/training-stance-576w.avif 576w, /images/optimized/training-stance.avif 576w" />
                  <source type="image/webp" srcSet="/images/optimized/training-stance-576w.webp 576w, /images/optimized/training-stance.webp 576w" />
                  <img 
                    src="/images/optimized/training-stance.webp" 
                    alt="Traditional Varmakalai Training Stance at JADMAA" 
                    loading="lazy"
                    decoding="async"
                    className="h-[250px] sm:h-[320px] lg:h-[360px] max-w-full w-auto mx-auto object-contain object-top drop-shadow-[0_16px_32px_rgba(43,37,33,0.18)] hover:scale-105 transition-transform duration-500 ease-out"
                  />
                </picture>
              </div>
            </ScrollReveal>

            {/* Left Column (on desktop): Section Heading, Subtitle & Content */}
            <div className="lg:col-span-7 order-1 lg:order-1 space-y-4" data-aos="fade-up" data-aos-delay="100">
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[36px] text-[#2B2521] leading-[1.15]">
                {home.training.title}
              </h2>
              <p className="font-body text-base sm:text-lg text-[#2B2521] font-medium leading-[1.5]">
                {home.training.subtitle}
              </p>
              <div className="space-y-3 font-body text-[0.9375rem] sm:text-base text-[#5C5148] leading-[1.65]">
                <p className="whitespace-pre-line">{home.training.description}</p>
              </div>

              {/* Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {home.training.highlights.map((highlight, idx) => (
                  <div key={`${highlight}-${idx}`} className="flex items-center space-x-2.5 text-sm sm:text-[0.9375rem] font-medium text-[#2B2521] font-body">
                    <CheckCircle2 className="w-4 h-4 text-[#B12B2B] flex-shrink-0" />
                    <span>{highlight}</span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Cards below */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {home.training.cards.map((card, cardIdx) => (
              <ScrollReveal key={card.id || cardIdx} desktopDelayMs={(cardIdx % 3) * 100} className="h-full">
                <div className="h-full bg-white p-5 sm:p-6 rounded-[14px] border border-[#E8DDD0] shadow-sm space-y-3">
                  <h3 className="font-heading font-semibold text-[1.375rem] text-[#2B2521] leading-[1.2]">
                    {card.title}
                  </h3>
                  <ul className="space-y-2 text-[0.9375rem] text-[#2B2521] font-body">
                    {card.items.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="flex items-start space-x-2.5 animate-list-item group">
                        <CheckCircle2 className="w-4 h-4 text-[#B12B2B] flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                        <span className="leading-[1.5] group-hover:text-[#B12B2B] transition-colors">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            ))}
          </div>

        </div>
      </section>

      {/* 5. FEATURED COURSES SECTION */}
      <section className="py-16 bg-[#FAF6F0] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-8">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4" data-aos="fade-up">
            <div>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.2]">
                {home.courses.title}
              </h2>
              <p className="text-base text-[#5C5148] mt-1 font-body">
                {home.courses.subtitle}
              </p>
            </div>
            
            {/* Interactive Direction & Manual Roll Controls */}
            <div className="flex items-center gap-3">
              <Link to="/courses" className="inline-flex items-center space-x-1 font-semibold text-[0.9375rem] text-[#B12B2B] hover:text-[#8F2020] group font-body mr-2">
                <span>{home.courses.viewAllLabel}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              {featuredCourses.length > 2 && (
                <>
                  {/* Prev (Scroll Left / Set Left Direction) */}
                  <button
                    type="button"
                    onClick={() => scrollCoursesBy(-360, 'left')}
                    title="Scroll Left (Roll Left)"
                    aria-label="Scroll Courses Left"
                    className={`p-2 sm:p-2.5 rounded-full border transition-all duration-200 ${
                      coursesDirection === 'left'
                        ? 'bg-[#B12B2B] text-white border-[#B12B2B] shadow-sm'
                        : 'bg-white text-[#2B2521] border-[#E8DDD0] hover:bg-[#FAF6F0] hover:border-[#B12B2B]'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  {/* Next (Scroll Right / Set Right Direction) */}
                  <button
                    type="button"
                    onClick={() => scrollCoursesBy(360, 'right')}
                    title="Scroll Right (Roll Right)"
                    aria-label="Scroll Courses Right"
                    className={`p-2 sm:p-2.5 rounded-full border transition-all duration-200 ${
                      coursesDirection === 'right'
                        ? 'bg-[#B12B2B] text-white border-[#B12B2B] shadow-sm'
                        : 'bg-white text-[#2B2521] border-[#E8DDD0] hover:bg-[#FAF6F0] hover:border-[#B12B2B]'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Carousel Track Container — Mobile Peek Carousel + Tablet/Desktop Roll */}
          <div className="relative group">
            <div
              ref={coursesTrackRef}
              onScroll={handleCoursesScroll}
              className={`flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar py-2 select-none px-1 sm:px-0 ${
                featuredCourses.length <= 2
                  ? 'justify-start md:justify-center'
                  : 'cursor-grab active:cursor-grabbing justify-start'
              }`}
              onMouseEnter={() => setCoursesPaused(true)}
              onMouseLeave={() => {
                if (!isCoursesDragging) setCoursesPaused(false);
              }}
              onMouseDown={(e) => {
                if (featuredCourses.length <= 2) return;
                setIsCoursesDragging(true);
                coursesDragStart.current = {
                  startX: e.pageX,
                  scrollLeft: coursesTrackRef.current?.scrollLeft || 0,
                };
              }}
              onTouchStart={() => setCoursesPaused(true)}
              onTouchEnd={() => {
                setTimeout(() => setCoursesPaused(false), 2000);
              }}
            >
              {loading ? (
                <div className="w-full text-center py-12 text-[#706B65] flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-[#B12B2B] border-t-transparent rounded-full animate-spin" />
                  <span>Loading authentic courses...</span>
                </div>
              ) : coursesError && featuredCourses.length === 0 ? (
                <div className="w-full text-center py-12 text-red-600">
                  <p className="font-medium">Unable to load courses right now. Please try again.</p>
                </div>
              ) : featuredCourses.length === 0 ? (
                <div className="w-full text-center py-12 text-[#706B65]">
                  <p className="font-medium">No courses available at this time.</p>
                </div>
              ) : (
                featuredCourses.map((course, idx) => (
                  <ScrollReveal
                    key={course.id}
                    desktopDelayMs={(idx % 3) * 100}
                    className="w-[72vw] max-w-[17.5rem] sm:w-[300px] lg:w-[320px] shrink-0 snap-start flex flex-col"
                  >
                    <CourseCard course={course} />
                  </ScrollReveal>
                ))
              )}
            </div>

            {/* Mobile Pagination Indicator Dots */}
            {featuredCourses.length > 1 && (
              <div className="flex md:hidden items-center justify-center gap-1.5 pt-3">
                {featuredCourses.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (coursesTrackRef.current) {
                        const cardWidth = coursesTrackRef.current.clientWidth * 0.78;
                        coursesTrackRef.current.scrollTo({ left: i * cardWidth, behavior: 'smooth' });
                      }
                    }}
                    aria-label={`Go to course ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      activeCourseIndex === i ? 'w-6 bg-[#B12B2B]' : 'w-1.5 bg-[#D5C7B8]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 6. VARMA WELLNESS & TRADITIONAL THERAPY SECTION */}
      <section className="py-12 sm:py-16 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left overflow-hidden">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column (on desktop): Varma Treatment Image */}
            <ScrollReveal desktopDelayMs={50} className="lg:col-span-4 flex justify-center items-center lg:sticky lg:top-24">
              <div className="relative group text-center">
                <picture>
                  <source
                    type="image/avif"
                    srcSet="/images/optimized/wellness-transparent-360w.avif 360w, /images/optimized/wellness-transparent-480w.avif 480w, /images/optimized/wellness-transparent-682w.avif 682w, /images/optimized/wellness-transparent.avif 1024w"
                    sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 420px"
                  />
                  <source
                    type="image/webp"
                    srcSet="/images/optimized/wellness-transparent-360w.webp 360w, /images/optimized/wellness-transparent-480w.webp 480w, /images/optimized/wellness-transparent-682w.webp 682w, /images/optimized/wellness-transparent.webp 1024w"
                    sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 420px"
                  />
                  <img 
                    src="/images/wellness-transparent.png" 
                    alt="Traditional Varma therapy session at JADMAA Varmakalai" 
                    loading="lazy"
                    decoding="async"
                    className="h-[250px] sm:h-[320px] lg:h-[440px] xl:h-[480px] max-w-full w-auto mx-auto object-contain object-top rounded-xl drop-shadow-[0_16px_32px_rgba(43,37,33,0.14)] hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </picture>
              </div>
            </ScrollReveal>

            {/* Right Column (on desktop): Heading, Paragraph & 2x2 Therapy Cards */}
            <div className="lg:col-span-8 space-y-5 sm:space-y-6">
              <div className="space-y-3" data-aos="fade-up">
                <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.15]">
                  {home.wellness.title}
                </h2>
                <p className="font-body text-base text-[#5C5148] leading-[1.65] mb-0 whitespace-pre-line">
                  {home.wellness.description}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
            {wellnessServices.map((service, svcIdx) => (
              <ScrollReveal
                key={service.id || svcIdx}
                desktopDelayMs={(svcIdx % 2) * 100}
                className="min-w-0 h-full"
              >
                <div className="min-w-0 h-full p-3.5 sm:p-5 bg-white rounded-xl sm:rounded-[14px] border border-[#E8DDD0] shadow-sm flex flex-col">
                  <h4 className="font-heading font-semibold text-lg text-[#2B2521] leading-snug mb-2 sm:mb-2.5">
                    {service.title}
                  </h4>
                  <ul className="space-y-1.5 sm:space-y-2 text-[0.9375rem] text-[#2B2521] font-body">
                    {service.items.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="flex items-start gap-2.5 animate-list-item group min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#B12B2B] flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                        <span className="text-[#5C5148] leading-snug group-hover:text-[#2B2521] transition-colors">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            ))}
          </div>

          {/* Enquire for Varma Treatment Button */}
          <div className="pt-2">
            <Link
              to={home.wellness.ctaHref || '/contact?type=treatment'}
              className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-[#B12B2B] hover:bg-[#8C1E1E] text-white font-bold text-sm rounded-lg shadow-sm transition-all duration-200 group"
            >
              <span>{home.wellness.ctaLabel}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <p className="font-body text-sm text-[#5C5148] italic border-t border-[#E8DDD0] pt-4 mb-0 leading-[1.6] whitespace-pre-line">
            {home.wellness.disclaimer}
          </p>
            </div>
          </div>

        </div>
      </section>

      {/* 7. WHY CHOOSE JADMAA SECTION */}
      <section className="py-16 bg-[#FAF6F0] border-b border-[#E8DDD0] text-left overflow-hidden">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            <div className="lg:col-span-6 space-y-4" data-aos="fade-up">
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.2]">
                {home.whyChoose.title}
              </h2>
              <p className="font-body text-base text-[#5C5148] leading-[1.65] whitespace-pre-line">
                {home.whyChoose.description}
              </p>
              <div className="pt-2">
                <Link to="/about" className="inline-flex items-center space-x-1.5 font-semibold text-[0.9375rem] text-[#B12B2B] hover:text-[#8F2020] group font-body">
                  <span>{home.whyChoose.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6" data-aos="fade-up" data-aos-delay="100">
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#E8DDD0] shadow-sm space-y-4 hover-lift">
                <h3 className="font-heading font-bold text-xl text-[#2B2521]">
                  {home.whyChoose.boxTitle}
                </h3>
                <ul className="space-y-3 text-[0.9375rem] md:text-base text-[#5C5148] font-body">
                  {home.whyChoose.points.map((pt, idx) => (
                    <li key={`${pt}-${idx}`} className="flex items-start space-x-2.5 animate-list-item group">
                      <CheckCircle2 className="w-5 h-5 text-[#B12B2B] flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                      <span className="group-hover:text-[#B12B2B] transition-colors">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 8. BRANCH LOCATIONS SECTION */}
      <section className="py-12 sm:py-16 bg-[#FAF6F0] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-2" data-aos="fade-up">
            <span className="text-xs md:text-[0.8125rem] font-bold text-[#B12B2B] uppercase tracking-[1.2px] font-body block">
              {home.branches.eyebrow}
            </span>
            <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.2]">
              {home.branches.title}
            </h2>
            <p className="text-base text-[#5C5148] font-body">
              {home.branches.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {contact.branches.map((branch, idx) => (
              <div 
                key={branch.id || idx} 
                className="bg-white rounded-xl border border-[#E8DDD0] p-5 space-y-2.5 sm:space-y-3 hover-lift scroll-card-settle shadow-xs"
                data-aos="fade-up"
                data-aos-delay={(idx + 1) * 100}
              >
                <div className="flex items-center space-x-2 text-[#B12B2B]">
                  <MapPin className="w-4 h-4" />
                  <span className="font-bold text-xs uppercase tracking-wider">{branch.city}</span>
                </div>
                <h3 className="font-heading font-bold text-base text-[#2B2521]">{branch.name}</h3>
                <p className="mb-0 text-[0.9375rem] text-[#5C5148] leading-relaxed font-body">{branch.address}</p>
                <p className="mb-0 text-sm font-bold text-[#2B2521] pt-1 font-body">{branch.phone}</p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 9. TESTIMONIALS SECTION */}
      <section className="py-12 sm:py-16 bg-[#F2EDE4] border-b border-[#E8DDD0] text-left">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4" data-aos="fade-up">
            <div className="text-left">
              <span className="text-xs md:text-[0.8125rem] font-bold text-[#B12B2B] uppercase tracking-[1.2px] font-body block">
                {home.testimonials.eyebrow}
              </span>
              <h2 className="font-heading font-bold text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.2]">
                {home.testimonials.title}
              </h2>
            </div>

            {/* Testimonials Controls: Manual Nudge */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => scrollTestimonialsBy(-340)}
                title="Scroll Previous"
                aria-label="Scroll Reviews Left"
                className="p-2 sm:p-2.5 rounded-full border border-[#E8DDD0] bg-white text-[#2B2521] hover:bg-[#FAF6F0] hover:border-[#B12B2B] hover:text-[#B12B2B] shadow-sm transition-all duration-200"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={() => scrollTestimonialsBy(340)}
                title="Scroll Next"
                aria-label="Scroll Reviews Right"
                className="p-2 sm:p-2.5 rounded-full border border-[#E8DDD0] bg-white text-[#2B2521] hover:bg-[#FAF6F0] hover:border-[#B12B2B] hover:text-[#B12B2B] shadow-sm transition-all duration-200"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden group">
            {/* Fade effect at the edges */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-16 bg-gradient-to-r from-[#F2EDE4] to-transparent z-10"></div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-16 bg-gradient-to-l from-[#F2EDE4] to-transparent z-10"></div>
            
            <div
              ref={testimonialsTrackRef}
              className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-2 cursor-grab active:cursor-grabbing select-none"
              onMouseEnter={() => setTestimonialsPaused(true)}
              onMouseLeave={() => {
                if (!isTestimonialsDragging) setTestimonialsPaused(false);
              }}
              onMouseDown={(e) => {
                setIsTestimonialsDragging(true);
                testimonialsDragStart.current = {
                  startX: e.pageX,
                  scrollLeft: testimonialsTrackRef.current?.scrollLeft || 0,
                };
              }}
              onTouchStart={() => setTestimonialsPaused(true)}
              onTouchEnd={() => setTestimonialsPaused(false)}
            >
              {(() => {
                const baseList = testimonials.length > 0 ? testimonials : (mockTestimonials as any);
                return [...baseList, ...baseList, ...baseList];
              })().map((t: any, idx: number) => (
                <div key={`${t.id}-${idx}`} className="w-[78vw] max-w-[19rem] sm:w-[340px] shrink-0 snap-start bg-white rounded-xl border border-[#E8DDD0] p-5 space-y-3 flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow">
                  <div className="space-y-2">
                    <div className="flex text-amber-500">
                      {[...Array(t.rating)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <p className="mb-0 text-sm sm:text-base md:text-lg text-[#5C5148] italic leading-relaxed">"{t.content}"</p>
                  </div>
                  <div className="pt-2 border-t border-[#E8DDD0] flex items-center space-x-3">
                    {t.avatar ? (
                      <img src={t.avatar || '/images/logo-1.png'} alt={t.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[#E8DDD0] flex items-center justify-center text-[#2B2521] font-bold text-sm">
                        {t.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="mb-0 font-heading font-bold text-sm sm:text-base text-[#2B2521]">{t.name}</p>
                      <p className="mb-0 text-xs sm:text-sm md:text-base text-[#5C5148]">{t.role}{t.location ? ` • ${t.location}` : ''}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};