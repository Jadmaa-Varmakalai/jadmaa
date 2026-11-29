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
    <section className="relative overflow-hidden min-h-[calc(100vh-112px)] flex items-center py-10 sm:py-12 lg:py-14 bg-gradient-to-br from-[#1C0D0A] via-[#2B120D] to-[#130806] text-[#FAF6F0] px-4 sm:px-6 lg:px-10 select-none">
      {/* Ambient crimson & warm gold radial auras */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_35%,rgba(177,43,43,0.28),transparent_55%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_60%,rgba(217,119,6,0.12),transparent_50%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* ============================================================ */}
          {/* LEFT: SLEEK 1:1 EDITORIAL IMAGE SHOWCASE CARD                */}
          {/* ============================================================ */}
          <div className="lg:col-span-5 flex justify-center order-1">
            <div className="relative mx-auto w-full max-w-[340px] lg:max-w-[360px] rounded-2xl p-2.5 bg-[#24100C]/90 border border-[#D4AF37]/25 shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-sm">
              {/* 1:1 Square Image Frame (Zero Blank Top Void) */}
              <div className="aspect-square w-full rounded-xl overflow-hidden bg-[#1D0E0B] relative group">
                <img
                  src={heroImage}
                  alt={headline}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />

                {/* Sleek Discount Pill */}
                {discountLabel && (
                  <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-[#B12B2B] text-white text-[11px] font-bold px-3 py-1 rounded-full shadow-md">
                    <Flame className="w-3 h-3 fill-current" />
                    <span>{discountLabel}</span>
                  </div>
                )}
              </div>

              {/* Compact Bottom Value Strip */}
              <div className="pt-2.5 mt-2 px-1.5 flex items-center justify-between text-xs border-t border-white/10">
                {calculatedDiscount > 0 ? (
                  <>
                    <div>
                      <span className="block text-[10px] tracking-widest text-[#E8DDD0]/60 uppercase font-semibold">
                        Offer Discount
                      </span>
                      <span className="text-sm font-bold text-[#FBBF24]">
                        {calculatedDiscount}% OFF
                      </span>
                    </div>

                    {campaign.originalPrice && campaign.promotionalPrice && campaign.originalPrice > campaign.promotionalPrice && (
                      <div className="text-right">
                        <span className="block text-[10px] tracking-widest text-[#E8DDD0]/60 uppercase font-semibold">
                          Total Savings
                        </span>
                        <span className="text-sm font-bold text-emerald-400">
                          Save ₹{(campaign.originalPrice - campaign.promotionalPrice).toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-[#FBBF24] font-semibold">
                    {isTreatment ? 'Special Promotional Session' : 'Special Promotional Enrolment'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* RIGHT: LUXURY OFFER STACK & SPLIT-FLAP CHRONOMETER TIMER     */}
          {/* ============================================================ */}
          <div className="lg:col-span-7 order-2 text-left">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F59E0B] mb-1.5 block">
              {badgeText}
            </span>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#FAF6F0] leading-[1.12] tracking-tight">
              {headline}
            </h1>

            <p className="text-sm sm:text-base text-[#E8DDD0]/85 leading-relaxed mt-2 max-w-lg line-clamp-3">
              {subheadline}
            </p>

            {/* Split-Flap Gold-Accented Chronometer Countdown Timer */}
            <div className="mt-5 inline-block w-full max-w-md rounded-2xl p-4 sm:p-5 bg-gradient-to-b from-white/[0.06] to-black/40 border border-[#D4AF37]/30 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FBBF24] mb-3 flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B12B2B] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F59E0B]" />
                </span>
                <span>Special Promotional Pricing Ends In</span>
              </div>

              {timeLeft.isExpired ? (
                <div className="py-2.5 px-3 rounded-xl bg-[#160A08] border border-[#D4AF37]/30 text-center">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#FBBF24]">
                    LIMITED ENROLMENT SLOTS AVAILABLE
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2.5">
                  {[
                    { label: 'DAYS', val: timeLeft.days },
                    { label: 'HOURS', val: timeLeft.hours },
                    { label: 'MINS', val: timeLeft.minutes },
                    { label: 'SECS', val: timeLeft.seconds },
                  ].map((item, idx, arr) => (
                    <React.Fragment key={item.label}>
                      <div className="flex-1 relative rounded-xl bg-gradient-to-b from-[#26110D] to-[#120705] border border-[#D4AF37]/30 py-2.5 sm:py-3 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_6px_16px_rgba(0,0,0,0.5)] after:content-[''] after:absolute after:inset-x-0 after:top-1/2 after:h-[1px] after:bg-black/60">
                        <span className="relative z-10 text-2xl sm:text-3xl font-bold text-[#FAF6F0] tabular-nums tracking-tight block leading-none">
                          {String(item.val).padStart(2, '0')}
                        </span>
                        <span className="relative z-10 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.15em] text-[#D4AF37]/80 mt-1 block">
                          {item.label}
                        </span>
                      </div>
                      {idx < arr.length - 1 && (
                        <span className="text-[#D4AF37]/60 font-bold text-lg select-none">:</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>

            {/* Pricing & Action Buttons */}
            <div className="mt-5">
              {(campaign.originalPrice || campaign.promotionalPrice) && (
                <div className="flex items-baseline gap-3">
                  {campaign.promotionalPrice !== undefined && (
                    <span className="text-2xl sm:text-3xl font-bold text-[#FBBF24]">
                      ₹{campaign.promotionalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {campaign.originalPrice !== undefined && campaign.promotionalPrice !== undefined && campaign.originalPrice > campaign.promotionalPrice && (
                    <span className="text-sm sm:text-base text-[#E8DDD0]/50 line-through">
                      ₹{campaign.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  {discountLabel && (
                    <span className="bg-[#B12B2B]/30 border border-[#B12B2B] text-[#FCA5A5] text-xs font-semibold px-2.5 py-0.5 rounded-full">
                      {discountLabel}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={onClaim}
                  className="bg-gradient-to-r from-[#B12B2B] to-[#8F2020] hover:from-[#C53030] hover:to-[#9B2C2C] text-white font-semibold text-sm px-6 py-3 rounded-xl shadow-[0_8px_24px_rgba(177,43,43,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {onBrowseMore && (
                  <button
                    type="button"
                    onClick={onBrowseMore}
                    className="bg-white/5 hover:bg-white/10 border border-white/20 text-[#FAF6F0] font-medium text-sm px-5 py-3 rounded-xl transition-all flex items-center justify-center cursor-pointer"
                  >
                    View Details
                  </button>
                )}
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

