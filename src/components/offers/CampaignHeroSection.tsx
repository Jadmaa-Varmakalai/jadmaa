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
  imageFit?: 'cover' | 'contain' | 'fill' | string;
  imagePosition?: string;
  themePreset?: 'dark-luxury' | 'classic-cream';
}

export interface CampaignHeroSectionProps {
  campaign: CampaignHeroData;
  onClaim: () => void;
  onBrowseMore?: () => void;
}

export const CampaignHeroSection: React.FC<CampaignHeroSectionProps> = ({
  campaign,
  onClaim,
  onBrowseMore,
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

  return (
    <section className="relative overflow-hidden bg-[#FAF6F0] text-[#2B2521] pt-4 pb-8 sm:pt-6 sm:pb-10 lg:pt-8 lg:pb-12 px-4 sm:px-6 lg:px-10 select-none border-b border-[#E8DDD0]">
      {/* Subtle warm heritage glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#B12B2B]/5 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          
          {/* ============================================================ */}
          {/* LEFT: COMPACT WARM HERITAGE OFFER CARD                       */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 flex justify-center order-1">
            <div className="relative w-full max-w-[460px] bg-white rounded-2xl border border-[#E8DDD0] p-4 sm:p-5 shadow-[0_12px_36px_rgba(43,37,33,0.08)]">
              {/* Hero Artwork Box */}
              <div className="w-full aspect-[4/3] max-h-[340px] xl:max-h-[380px] rounded-xl overflow-hidden bg-[#FAF6F0] border border-[#E8DDD0] relative flex items-center justify-center group">
                {campaign.imageFit === 'contain' && (
                  <div
                    className="absolute inset-0 bg-cover bg-center filter blur-xl opacity-30 scale-110 pointer-events-none"
                    style={{ backgroundImage: `url(${heroImage})` }}
                  />
                )}
                <img
                  src={heroImage}
                  alt={headline}
                  style={{
                    objectFit: (campaign.imageFit as any) || 'cover',
                    objectPosition: campaign.imagePosition || 'center',
                  }}
                  className={`w-full h-full relative z-5 transition-transform duration-500 ${campaign.imageFit === 'contain' ? 'p-2 object-contain' : 'group-hover:scale-105'}`}
                />

                {/* Overlay Badge */}
                <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-md bg-[#2B2521]/85 backdrop-blur-xs text-[#FAF6F0] text-[10px] font-bold uppercase tracking-wider">
                  {badgeText}
                </div>

                {/* Discount Tag */}
                {discountLabel && (
                  <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#B12B2B] text-white font-bold text-xs sm:text-sm shadow-md">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span>{discountLabel}</span>
                  </div>
                )}
              </div>

              {/* Lower Offer Summary Row */}
              <div className="mt-3.5 pt-3 border-t border-[#E8DDD0] flex items-center justify-between gap-3 text-xs">
                {calculatedDiscount > 0 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#B12B2B]/10 border border-[#B12B2B]/20 flex items-center justify-center text-[#B12B2B]">
                        <Percent className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#5C5148] uppercase tracking-wider font-semibold">
                          Offer Discount
                        </span>
                        <span className="font-mono font-bold text-[#B12B2B] text-sm">
                          {calculatedDiscount}% OFF
                        </span>
                      </div>
                    </div>

                    {campaign.originalPrice && campaign.promotionalPrice && campaign.originalPrice > campaign.promotionalPrice && (
                      <div className="text-right">
                        <span className="block text-[10px] text-emerald-700 uppercase tracking-wider font-semibold">
                          Total Savings
                        </span>
                        <span className="font-mono font-bold text-emerald-700 text-sm">
                          Save ₹{(campaign.originalPrice - campaign.promotionalPrice).toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-[#B12B2B] font-semibold">
                    {isTreatment ? 'Special Promotional Session' : 'Special Promotional Enrolment'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* RIGHT: HEADLINE, COMPACT COUNTDOWN, PRICE & ABOVE-FOLD CTAS  */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 space-y-3.5 sm:space-y-4 order-2 text-left">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#B12B2B] block">
              {badgeText}
            </span>

            <h1 className="font-heading text-3xl lg:text-4xl font-bold text-[#2B2521] leading-[1.15] tracking-tight">
              {headline}
            </h1>

            <p className="text-sm text-[#5C5148] font-normal leading-relaxed max-w-lg line-clamp-3">
              {subheadline}
            </p>

            {/* Compact Countdown Timer */}
            <div className="p-3 sm:p-3.5 rounded-xl bg-white border border-[#E8DDD0] shadow-2xs max-w-md">
              <div className="flex items-center gap-1.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-[#B12B2B]">
                <Clock className="w-3.5 h-3.5" />
                <span>Special Promotional Pricing Ends In:</span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center font-mono">
                {[
                  { label: 'DAYS', val: timeLeft.days },
                  { label: 'HOURS', val: timeLeft.hours },
                  { label: 'MINS', val: timeLeft.minutes },
                  { label: 'SECS', val: timeLeft.seconds },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-1.5 sm:p-2 rounded-lg bg-[#FAF6F0] border border-[#E8DDD0] flex flex-col items-center justify-center"
                  >
                    <span className="text-xl sm:text-2xl font-bold text-[#2B2521] leading-none">
                      {String(item.val).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] font-sans font-bold tracking-wider text-[#5C5148] mt-1">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Row */}
            {(campaign.originalPrice || campaign.promotionalPrice) && (
              <div className="flex items-baseline gap-3 pt-1">
                {campaign.promotionalPrice !== undefined && (
                  <div className="flex items-baseline gap-1">
                    <span className="text-sm text-[#B12B2B] font-bold">₹</span>
                    <span className="text-2xl sm:text-3xl font-bold text-[#B12B2B]">
                      {campaign.promotionalPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
                {campaign.originalPrice !== undefined && campaign.promotionalPrice !== undefined && campaign.originalPrice > campaign.promotionalPrice && (
                  <span className="text-sm sm:text-base line-through text-[#7A6E65] font-medium">
                    ₹{campaign.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                {discountLabel && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#B12B2B]/10 border border-[#B12B2B]/20 text-[#B12B2B] text-xs font-bold">
                    {discountLabel}
                  </span>
                )}
              </div>
            )}

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClaim}
                className="py-2.5 px-5 sm:py-3 sm:px-6 rounded-xl bg-[#B12B2B] hover:bg-[#8F2020] active:scale-95 text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {onBrowseMore && (
                <button
                  type="button"
                  onClick={onBrowseMore}
                  className="py-2.5 px-5 sm:py-3 sm:px-6 rounded-xl border border-[#E8DDD0] hover:border-[#B12B2B] bg-white hover:bg-[#FAF6F0] text-[#2B2521] text-sm font-semibold transition flex items-center justify-center cursor-pointer"
                >
                  View Details
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

