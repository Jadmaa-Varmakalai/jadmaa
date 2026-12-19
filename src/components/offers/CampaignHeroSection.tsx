import React, { useState, useEffect } from 'react';
import { Clock, ArrowRight, Percent, Flame } from 'lucide-react';

export interface CampaignHeroData {
  id?: string;
  category?: string;
  badgeText?: string;
  discountPercentage?: number | string;
  discountText?: string;
  headline?: string;
  subheadline?: string;
  couponCode?: string;
  expiryDate?: string;
  validTill?: string;
  ctaText?: string;
  targetCourseId?: string;
  targetUrl?: string;
  originalPrice?: number;
  promotionalPrice?: number;
  heroImage?: string;
  mobileHeroImage?: string;
  desktopCrop?: boolean;
  mobileCrop?: boolean;
  imageFit?: 'cover' | 'contain' | 'fill' | string;
  imagePosition?: string;
  themePreset?: 'dark-luxury' | 'classic-cream';
}

export interface CampaignHeroSectionProps {
  campaign: CampaignHeroData;
  onClaim: () => void;
  onBrowseMore?: () => void;
  bottomSlot?: React.ReactNode;
}

export const CampaignHeroSection: React.FC<CampaignHeroSectionProps> = ({
  campaign,
  onClaim,
  onBrowseMore,
  bottomSlot,
}) => {
  // Safe Fallback Resolution
  const isTreatment = campaign.category === 'VARMA_TREATMENT';
  const badgeText = campaign.badgeText || (isTreatment ? 'SPECIAL TREATMENT OFFER' : 'LIMITED TIME OFFER');
  const headline = campaign.headline || (isTreatment ? 'Authentic Varma Treatment' : 'Exclusive Mastery Offer');
  const subheadline =
    campaign.subheadline ||
    (isTreatment
      ? 'Experience traditional healing, chronic pain relief, and natural recovery through authentic Siddha-Varma therapeutic vital points.'
      : 'Unlock authentic lineage secrets with direct guidance, lifetime access, and verified traditional certification.');
  const ctaText = campaign.ctaText || (isTreatment ? 'Book Treatment Session' : 'Claim Offer Now');
  const heroImage =
    campaign.heroImage ||
    '/images/optimized/pose-dab-red-transparent.webp';

  const calculatedDiscount = (() => {
    if (campaign.discountPercentage !== undefined && campaign.discountPercentage !== null && Number(campaign.discountPercentage) > 0) {
      return Number(campaign.discountPercentage);
    }
    if (
      campaign.originalPrice &&
      campaign.promotionalPrice &&
      campaign.originalPrice > campaign.promotionalPrice
    ) {
      return Math.round(
        ((campaign.originalPrice - campaign.promotionalPrice) / campaign.originalPrice) * 100
      );
    }
    return 0;
  })();

  const discountLabel = (() => {
    if (campaign.discountText && campaign.discountText.trim()) return campaign.discountText.trim();
    if (calculatedDiscount > 0) return `${calculatedDiscount}% OFF`;
    return null;
  })();

  const expiryString = campaign.expiryDate || campaign.validTill;

  // Countdown timer calculations
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });

  useEffect(() => {
    if (!expiryString) {
      // Default to 48 hours countdown if no expiry provided
      const defaultTarget = Date.now() + 48 * 60 * 60 * 1000;
      const tick = () => {
        const diff = Math.max(0, defaultTarget - Date.now());
        const totalSecs = Math.floor(diff / 1000);
        setTimeLeft({
          days: Math.floor(totalSecs / 86400),
          hours: Math.floor((totalSecs % 86400) / 3600),
          minutes: Math.floor((totalSecs % 3600) / 60),
          seconds: totalSecs % 60,
          isExpired: totalSecs <= 0,
        });
      };
      tick();
      const interval = setInterval(tick, 1000);
      return () => clearInterval(interval);
    }

    const target = new Date(expiryString).getTime();
    if (isNaN(target)) return;

    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      const totalSecs = Math.floor(diff / 1000);
      setTimeLeft({
        days: Math.floor(totalSecs / 86400),
        hours: Math.floor((totalSecs % 86400) / 3600),
        minutes: Math.floor((totalSecs % 3600) / 60),
        seconds: totalSecs % 60,
        isExpired: totalSecs <= 0,
      });
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiryString]);

  const savings =
    campaign.originalPrice &&
    campaign.promotionalPrice &&
    campaign.originalPrice > campaign.promotionalPrice
      ? campaign.originalPrice - campaign.promotionalPrice
      : 0;

  const [visitorSecondsLeft, setVisitorSecondsLeft] = React.useState<number>(600);

  React.useEffect(() => {
    const storageKey = `jadmaa_offer_10m_${campaign.id || 'default'}`;
    let deadline = Number(localStorage.getItem(storageKey) || 0);
    if (!deadline || Number.isNaN(deadline) || deadline <= Date.now()) {
      deadline = Date.now() + 10 * 60 * 1000;
      try {
        localStorage.setItem(storageKey, String(deadline));
      } catch (_) {}
    }

    const tick = () => {
      const remaining = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
      setVisitorSecondsLeft(remaining);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [campaign.id]);

  const mins = String(Math.floor(visitorSecondsLeft / 60)).padStart(2, '0');
  const secs = String(visitorSecondsLeft % 60).padStart(2, '0');

  return (
    <section className="relative overflow-hidden min-h-[calc(100vh-72px)] flex items-center bg-[#180B08] text-[#FAF6F0] pt-14 pb-5 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-10 select-none">
      {/* Organic layered wave SVG background */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <path
          d="M0,180 C260,60 420,340 720,240 C1020,140 1200,20 1440,120 L1440,900 L0,900 Z"
          fill="#24100C"
          opacity="0.85"
        />
        <path
          d="M0,560 C320,440 580,720 920,600 C1180,510 1320,420 1440,480 L1440,900 L0,900 Z"
          fill="#2E140F"
          opacity="0.55"
        />
      </svg>

      {/* Subtle radial glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#B12B2B]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#D97706]/10 blur-3xl" />

      <div className="max-w-7xl mx-auto w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-8 lg:gap-10 items-center">
          {/* ============================================================ */}
          {/* LEFT: DYNAMIC TILTED 1:1 PROMO CARD + RIBBONS + VECTOR ACCENTS */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center order-1 lg:-ml-4">
            {/* Top uppercase discount header */}
            <div className="mb-1.5 sm:mb-3 text-center">
              <span className="inline-block text-[10px] sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#FAF6F0]">
                {calculatedDiscount > 0
                  ? `UP TO ${calculatedDiscount}% OFF • SPECIAL CAMPAIGN`
                  : 'SPECIAL CAMPAIGN OFFER'}
              </span>
            </div>

            {/* Tilted card stage with geometric accents */}
            <div className="relative w-full max-w-[240px] sm:max-w-[360px] lg:max-w-[420px] mx-auto py-2 px-3 sm:px-5">
              {/* Geometric Accent: Top-right warm gold solid circle */}
              <div className="pointer-events-none absolute -top-2 right-4 sm:right-6 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] shadow-lg" />

              {/* Geometric Accent: Top-right 4x2 dot-matrix grid */}
              <div className="pointer-events-none absolute top-2 right-0 grid grid-cols-4 gap-1.5 opacity-80">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span key={`tr-${i}`} className="w-1.5 h-1.5 rounded-full bg-[#FAF6F0]/70" />
                ))}
              </div>

              {/* Geometric Accent: Bottom-left dark crimson circle + 4x2 dot-matrix */}
              <div className="pointer-events-none absolute -bottom-3 left-2 sm:left-4 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#5A1414] border border-[#B12B2B]/40" />
              <div className="pointer-events-none absolute bottom-2 left-0 grid grid-cols-4 gap-1.5 opacity-80">
                {Array.from({ length: 8 }).map((_, i) => (
                  <span key={`bl-${i}`} className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]/80" />
                ))}
              </div>

              {/* Geometric Accent: Hollow rings */}
              <div className="pointer-events-none absolute top-10 left-1 w-4 h-4 rounded-full border-2 border-[#FAF6F0]/75" />
              <div className="pointer-events-none absolute bottom-10 right-1 w-3.5 h-3.5 rounded-full border-2 border-[#F59E0B]/85" />

              {/* Tilted 1:1 Gold/Crimson-Rimmed Card */}
              <div className="relative z-10 -rotate-2 hover:rotate-0 transition-transform duration-500 rounded-2xl p-2 bg-gradient-to-br from-[#F59E0B] via-[#D97706] to-[#B12B2B] shadow-[0_24px_50px_rgba(0,0,0,0.65)]">
                <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#1D0E0B] relative group">
                  <picture>
                    {campaign.mobileHeroImage && <source media="(max-width: 820px)" srcSet={campaign.mobileHeroImage} />}
                    <img
                      src={heroImage}
                      alt={headline}
                      className={`w-full h-full object-top transition-transform duration-500
                        ${campaign.mobileCrop ? 'max-[820px]:object-contain' : 'max-[820px]:object-cover max-[820px]:group-hover:scale-105'}
                        ${campaign.desktopCrop ? 'min-[821px]:object-contain' : 'min-[821px]:object-cover min-[821px]:group-hover:scale-105'}`}
                    />
                  </picture>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#180B08]/50 via-transparent to-transparent" />
                </div>
              </div>

              {/* Floating Left Ribbon: LIMITED ONLY */}
              <div className="pointer-events-none absolute top-14 sm:top-16 -left-1 sm:-left-3 z-20 -rotate-3">
                <div className="relative bg-[#FAF6F0] text-[#2B2521] text-[10px] sm:text-xs font-black uppercase tracking-wider px-3 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
                  LIMITED ONLY
                  <span
                    aria-hidden="true"
                    className="absolute left-0 -bottom-1.5 w-0 h-0 border-t-[6px] border-t-[#8F2020] border-l-[8px] border-l-transparent"
                  />
                </div>
              </div>

              {/* Floating Right Ribbon: SAVE ₹X or X% OFF */}
              {(savings > 0 || calculatedDiscount > 0) && (
                <div className="pointer-events-none absolute bottom-14 sm:bottom-16 -right-1 sm:-right-3 z-20 rotate-3">
                  <div className="relative bg-[#FAF6F0] text-[#2B2521] text-[10px] sm:text-xs font-black uppercase tracking-wider px-3 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.45)]">
                    {savings > 0
                      ? `SAVE ₹${savings.toLocaleString('en-IN')}`
                      : `${calculatedDiscount}% OFF`}
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-1.5 w-0 h-0 border-t-[6px] border-t-[#8F2020] border-r-[8px] border-r-transparent"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* RIGHT: BOLD STACKED HEADLINE, 10-MIN TIMER, LEFT PRICE, CTAs */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 order-2 text-left">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#F59E0B]">
                {badgeText}
              </span>

              {/* Per-Visitor 10-Minute Countdown (Desktop Fixed Top-Right Only) */}
              <div className="hidden md:inline-flex fixed top-24 right-8 z-40 items-center gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2A0A0A]/95 to-[#1A0805]/95 backdrop-blur-md border border-[#F59E0B]/60 shadow-[0_8px_28px_rgba(177,43,43,0.45)]">
                <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse shrink-0" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Offer closes in
                </span>
                <span className="text-xl font-black tracking-wide text-white tabular-nums">
                  {mins}:{secs}
                </span>
              </div>
            </div>

            <h1 className="w-full text-left font-heading text-3xl sm:text-4xl lg:text-[46px] font-black uppercase text-[#FAF6F0] leading-[1.06] tracking-tight">
              {headline}
            </h1>

            <p className="text-sm sm:text-base text-[#E8DDD0]/80 leading-relaxed mt-3 max-w-lg line-clamp-3">
              {subheadline}
            </p>

            {/* Left-Aligned Price Row + Inline Mobile Timer */}
            <div className="mt-5 flex flex-wrap items-center justify-start gap-4">

              {(campaign.originalPrice !== undefined || campaign.promotionalPrice !== undefined) && (
                <div className="flex items-baseline gap-2.5">
                  {campaign.promotionalPrice !== undefined && (
                    <span className="text-2xl sm:text-3xl font-black text-[#FBBF24]">
                      ₹{campaign.promotionalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {campaign.originalPrice !== undefined &&
                    campaign.promotionalPrice !== undefined &&
                    campaign.originalPrice > campaign.promotionalPrice && (
                      <span className="text-sm text-[#E8DDD0]/50 line-through">
                        ₹{campaign.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                </div>
              )}

              {/* Mobile Inline 10-Minute Countdown Next to Price (Way Bigger & Eye-Catching, No Card/Pill Wrapper) */}
              <div className="inline-flex md:hidden items-center gap-2 tabular-nums">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-pulse shrink-0" />
                <span className="uppercase tracking-wider text-xs text-amber-200 font-extrabold">
                  Offer closes in
                </span>
                <span className="text-2xl font-black tracking-tight leading-none text-amber-300 drop-shadow-[0_2px_10px_rgba(255,138,0,0.45)]">
                  {mins}:{secs}
                </span>
              </div>
            </div>

            {/* Pill CTAs */}
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button
                type="button"
                onClick={onClaim}
                className="bg-gradient-to-r from-[#B12B2B] to-[#D97706] hover:from-[#C53030] hover:to-[#F59E0B] text-white font-bold text-sm px-7 py-3.5 rounded-full shadow-[0_10px_28px_rgba(177,43,43,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {onBrowseMore && (
                <button
                  type="button"
                  onClick={onBrowseMore}
                  className="bg-white/5 hover:bg-white/10 border border-white/20 text-[#FAF6F0] font-semibold text-sm px-6 py-3.5 rounded-full transition-all flex items-center justify-center cursor-pointer"
                >
                  View Details
                </button>
              )}
            </div>

            {/* Compact Circular Social Icons Row */}
            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://www.instagram.com/jadmaavarmakalai/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="JADMAA Instagram"
                className="w-9 h-9 rounded-full bg-[#FAF6F0] text-[#180B08] hover:bg-[#F59E0B] hover:text-white flex items-center justify-center transition-colors shadow-md"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 1.8A3.95 3.95 0 0 0 3.8 7.75v8.5a3.95 3.95 0 0 0 3.95 3.95h8.5a3.95 3.95 0 0 0 3.95-3.95v-8.5a3.95 3.95 0 0 0-3.95-3.95h-8.5zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 1.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61591816677608"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="JADMAA Facebook"
                className="w-9 h-9 rounded-full bg-[#FAF6F0] text-[#180B08] hover:bg-[#F59E0B] hover:text-white flex items-center justify-center transition-colors shadow-md"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.24-1.46 1.5-1.46H16.7V4.95c-.3-.04-1.32-.13-2.51-.13-2.48 0-4.19 1.51-4.19 4.3V11H7.3v3H10v8h3.5z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@JADMAAVarmakalai"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="JADMAA YouTube"
                className="w-9 h-9 rounded-full bg-[#FAF6F0] text-[#180B08] hover:bg-[#F59E0B] hover:text-white flex items-center justify-center transition-colors shadow-md"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.44A2.75 2.75 0 0 0 2.42 7.2 28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.44 7.64.44 7.64.44s5.93 0 7.64-.44a2.75 2.75 0 0 0 1.94-1.95A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81zM10 15.1V8.9l5.2 3.1-5.2 3.1z" />
                </svg>
              </a>
              <a
                href="https://whatsapp.com/channel/0029VbDzWmJKQuJDkFXMU03d"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="JADMAA WhatsApp Channel"
                className="w-9 h-9 rounded-full bg-[#FAF6F0] text-[#180B08] hover:bg-[#F59E0B] hover:text-white flex items-center justify-center transition-colors shadow-md"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.04 2a9.9 9.9 0 0 0-8.54 14.9L2 22l5.25-1.45A9.9 9.9 0 1 0 12.04 2zm0 18.1a8.15 8.15 0 0 1-4.16-1.14l-.3-.18-3.12.86.83-3.04-.2-.31a8.18 8.18 0 1 1 6.95 3.81zm4.48-6.12c-.25-.12-1.45-.72-1.68-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.16-.28.18-.53.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.45-1.36-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.28.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.75-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.04s.88 2.36 1 2.52c.12.16 1.73 2.64 4.19 3.7.59.25 1.05.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.45-.59 1.66-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.47-.28z" />
                </svg>
              </a>
            </div>

            {/* Compact 3-Card Strip Below Social Icons */}
            <div className="mt-3 sm:mt-4 grid grid-cols-3 gap-2 sm:gap-2.5 max-w-xl">
              {(campaign.category === 'WORKSHOP'
                ? [
                    { title: 'Hands-On Point Anatomy', desc: '3 hrs offline basic training' },
                    { title: 'Verified Participation', desc: 'Varma Aasan Bojagarajan' },
                    { title: 'Only 100 Seats Left', desc: '3 batches • ₹99 fee' },
                  ]
                : isTreatment
                  ? [
                      { title: 'Traditional Varma Healing', desc: 'Authentic Siddha-Varma care' },
                      { title: 'Certified Varma Experts', desc: '15+ years lineage' },
                      { title: 'Only 44 Sessions Available', desc: 'Limited-time offer' },
                    ]
                  : [
                      { title: 'Authentic Lineage', desc: 'Traditional Varma curriculum' },
                      { title: 'Certified Training', desc: 'Direct master guidance' },
                      { title: 'Limited Offer', desc: 'Enroll before close' },
                    ]
              ).map((card) => (
                <div
                  key={card.title}
                  className="bg-[#24100C]/90 border border-[#D97706]/30 rounded-xl min-h-[76px] sm:min-h-[88px] py-3.5 px-4 flex flex-col justify-center gap-1 text-left"
                >
                  <div className="text-[10px] sm:text-[11px] font-bold text-[#FAF6F0] leading-tight">
                    {card.title}
                  </div>
                  <div className="text-[9px] sm:text-[10px] text-[#E8DDD0]/75 leading-snug mt-0.5">
                    {card.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {bottomSlot && (
          <div className="mt-8 sm:mt-10">
            {bottomSlot}
          </div>
        )}
      </div>
    </section>
  );
};

