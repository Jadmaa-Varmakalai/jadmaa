import React from 'react';
import { Link } from 'react-router-dom';
import { SEO } from '../components/common/SEO';
import { CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveImage } from '../components/common/ResponsiveImage';
import { useSiteContent } from '../context/SiteContentContext';

export const About: React.FC = () => {
  const { content } = useSiteContent();
  const { about } = content;

  return (
    <>
      <SEO 
        title="About JADMAA Varmakalai | Preserving Tradition. Empowering Generations."
        description="Learn about JADMAA Varmakalai, Founder Aasan Mr. Bojagarajan, Thalaimai Aasan R.Rajendran lineage, and authentic Varmakalai training in Thanjavur, Kumbakonam, and Ariyalur."
      />

      <div className="bg-[#FAF6F0] min-h-screen font-body text-[#2B2521] text-left">
        
        {/* Section 1: Title & Tagline */}
        <PageHeader
          eyebrow={about.eyebrow}
          title={about.title}
          subtitle={about.tagline}
        />

        {/* Section 2: Image + Intro paragraphs */}
        <section className="py-12 bg-[#F2EDE4] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              
              {/* Left Image - Transparent Martial Stance */}
              <div className="lg:col-span-4 flex justify-center items-center relative">
                <div className="absolute w-64 h-64 sm:w-72 sm:h-72 rounded-full bg-[#B12B2B]/5 blur-3xl pointer-events-none -z-0" />
                <div className="relative z-10 w-full max-w-[340px] sm:max-w-[380px] flex justify-center">
                  <picture>
                    <source type="image/webp" srcSet="/images/pose-dab-red-transparent.webp" />
                    <img 
                      src="/images/pose-dab-red-transparent.png" 
                      alt="Varmakalai practitioner demonstrating a traditional stance" 
                      loading="lazy"
                      decoding="async"
                      className="max-h-[380px] sm:max-h-[440px] lg:max-h-[500px] w-auto mx-auto object-contain drop-shadow-[0_16px_36px_rgba(43,37,33,0.12)] hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </picture>
                </div>
              </div>

              {/* Right Content */}
              <div className="lg:col-span-8 space-y-4 font-body text-[16px] text-[#5C5148] leading-[1.6]">
                {about.introParagraphs.map((para, idx) => (
                  <p key={idx} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>

            </div>
          </div>
        </section>

        {/* Section 3: Meet Our Founder */}
        <section className="py-12 bg-[#FAF6F0] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-6">
            <h2 className="font-heading font-medium text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.15]">
              {about.founder.heading}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* Founder Image & caption */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="w-full overflow-hidden rounded-[14px]">
                  <ResponsiveImage 
                    src="/images/founder.webp" 
                    alt={about.founder.photoCaption} 
                    priority={true}
                    width={480}
                    height={360}
                    aspectRatio="4/3"
                    sizes="(max-width: 640px) 100vw, 480px"
                    className="w-full h-auto object-cover rounded-[14px] hover:scale-105 transition-transform duration-500 ease-out"
                  />
                </div>
                <p className="font-body text-[14px] text-[#5C5148] italic">
                  {about.founder.photoCaption}
                </p>
              </div>

              {/* Founder Bio */}
              <div className="lg:col-span-7 space-y-2">
                <span className="font-body text-[13px] font-semibold text-[#5C5148] uppercase tracking-[1px] block">
                  {about.founder.roleLabel}
                </span>
                <h3 className="font-heading font-medium text-[22px] sm:text-[26px] text-[#2B2521] leading-[1.2]">
                  {about.founder.name}
                </h3>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] pt-2 whitespace-pre-line">
                  {about.founder.bio}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Section 4: Why Choose JADMAA Varmakalai? */}
        <section className="py-12 bg-[#F2EDE4] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-6">
            <h2 className="font-heading font-medium text-2xl sm:text-3xl lg:text-[34px] text-[#2B2521] leading-[1.15]">
              {about.whyChooseHeading}
            </h2>

            <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0]">
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-8 font-body text-[15px] text-[#2B2521]">
                {about.whyChooseItems.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="flex items-start space-x-2.5 animate-list-item group">
                    <CheckCircle2 className="w-4 h-4 text-[#B12B2B] flex-shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                    <span className="leading-[1.5] group-hover:text-[#B12B2B] transition-colors">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Section 5: Vision & Mission */}
        <section className="py-12 bg-[#FAF6F0] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-3">
                <h3 className="font-heading font-medium text-[22px] text-[#2B2521] leading-[1.2]">
                  {about.visionTitle}
                </h3>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] whitespace-pre-line">
                  {about.visionText}
                </p>
              </div>

              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-3">
                <h3 className="font-heading font-medium text-[22px] text-[#2B2521] leading-[1.2]">
                  {about.missionTitle}
                </h3>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] whitespace-pre-line">
                  {about.missionText}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Section 6: Holistic & Curriculum */}
        <section className="py-12 bg-[#F2EDE4] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-3">
                <h3 className="font-heading font-medium text-[22px] text-[#2B2521] leading-[1.2]">
                  {about.holisticTitle}
                </h3>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] whitespace-pre-line">
                  {about.holisticText}
                </p>
              </div>

              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-4">
                <h3 className="font-heading font-medium text-[22px] text-[#2B2521] leading-[1.2]">
                  {about.curriculumTitle}
                </h3>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6]">
                  {about.curriculumIntro}
                </p>
                <ul className="space-y-2 font-body text-[15px] text-[#2B2521]">
                  {about.curriculumLevels.map((lvl, idx) => (
                    <li key={`${lvl}-${idx}`} className="flex items-center space-x-2.5 animate-list-item group">
                      <CheckCircle2 className="w-4 h-4 text-[#B12B2B] flex-shrink-0 group-hover:scale-110 transition-transform" />
                      <span className="group-hover:text-[#B12B2B] transition-colors">{lvl}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] pt-1 whitespace-pre-line">
                  {about.curriculumOutro}
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* Section 6.5: Sacred Science of Varma, Lineage, Philosophy & Traditions */}
        <section className="py-12 bg-[#FAF6F0] border-b border-[#E8DDD0]">
          <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* The Sacred Science of Varma */}
              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-4">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#B12B2B] block">
                  {about.sacredScience.eyebrow}
                </span>
                <blockquote className="font-heading text-lg sm:text-xl font-semibold text-[#2B2521] italic border-l-4 border-[#B12B2B] pl-4 py-1">
                  {about.sacredScience.quote}
                </blockquote>
                <p className="font-body text-[15px] text-[#5C5148] leading-[1.65] whitespace-pre-line">
                  {about.sacredScience.description}
                </p>
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2B2521] mb-2">
                    {about.sacredScience.expressionsLabel}
                  </p>
                  <p className="text-sm text-[#B12B2B] font-semibold leading-relaxed">
                    {about.sacredScience.expressionsList}
                  </p>
                </div>
              </div>

              {/* Lineage & Training Philosophy */}
              <div className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-4">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#B12B2B] block">
                  {about.lineage.eyebrow}
                </span>
                <p className="font-body text-[15px] text-[#5C5148] leading-[1.65] whitespace-pre-line">
                  {about.lineage.description}
                </p>
                <blockquote className="font-body text-sm text-[#2B2521] bg-[#FAF6F0] p-4 rounded-xl border border-[#E8DDD0] italic">
                  {about.lineage.quote}
                </blockquote>
                <p className="font-body text-sm font-semibold text-[#2B2521]">
                  {about.lineage.motto}
                </p>
              </div>
            </div>

            {/* Northern & Southern Traditions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {about.traditions.map((tradition, idx) => (
                <div key={`${tradition.title}-${idx}`} className="bg-white p-6 sm:p-8 rounded-[14px] border border-[#E8DDD0] space-y-3">
                  <h3 className="font-heading font-semibold text-[22px] text-[#2B2521]">
                    {tradition.title}
                  </h3>
                  <p className="font-body text-[15px] text-[#5C5148] leading-[1.65] whitespace-pre-line">
                    {tradition.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 7: Join Now CTA */}
        <section className="py-12 sm:py-16 bg-[#FAF6F0]">
          <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <p className="font-body text-[16px] text-[#5C5148] leading-[1.6] whitespace-pre-line">
              {about.ctaText}
            </p>
            <div>
              <Link 
                to="/contact" 
                className="inline-block bg-[#B12B2B] hover:bg-[#8F2020] text-white font-semibold text-[15px] px-7 py-3 rounded-[8px] transition-colors"
              >
                {about.ctaButtonLabel}
              </Link>
            </div>
          </div>
        </section>

      </div>
    </>
  );
};