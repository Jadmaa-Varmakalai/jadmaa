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
    <section className="relative overflow-hidden bg-gradient-to-br from-[#1C0D0A] via-[#28110D] to-[#140907] text-[#FAF6F0] py-6 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-10 select-none">
      {/* Ambient crimson & warm gold radial auras */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_35%,rgba(177,43,43,0.28),transparent_55%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_60%,rgba(217,119,6,0.12),transparent_50%)] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          
          {/* ============================================================ */}
          {/* LEFT: DEEP HERITAGE MAROON VISUAL CARD                       */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 flex justify-center order-1">
            <div className="relative w-full max-w-[460px] bg-gradient-to-b from-[#2E1510] to-[#190B08] border border-[#D97706]/30 rounded-2xl p-3 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.55)]">
              {/* Image Framing (object-top prevents head cropping) */}
              <div className="h-[250px] sm:h-[290px] w-full rounded-xl overflow-hidden bg-[#FAF6F0] relative flex items-center justify-center group">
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
                    objectPosition: campaign.imagePosition || 'top',
                  }}
                  className={`w-full h-full relative z-5 transition-transform duration-500 ${campaign.imageFit === 'contain' ? 'p-2 object-contain' : 'object-cover object-top group-hover:scale-105'}`}
                />

                {/* Sleek Discount Pill */}
                {discountLabel && (
                  <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-[#B12B2B] text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    <span>{discountLabel}</span>
                  </div>
                )}
              </div>

              {/* Bottom Card Highlight Strip */}
              <div className="pt-3 mt-2.5 flex items-center justify-between text-xs border-t border-white/10">
                {calculatedDiscount > 0 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-[#FBBF24]/10 border border-[#FBBF24]/30 flex items-center justify-center text-[#FBBF24]">
                        <Percent className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#E8DDD0]/60 uppercase tracking-wider font-semibold">
                          Offer Discount
                        </span>
                        <span className="font-mono font-bold text-[#FBBF24] text-sm">
                          {calculatedDiscount}% OFF
                        </span>
                      </div>
                    </div>

                    {campaign.originalPrice && campaign.promotionalPrice && campaign.originalPrice > campaign.promotionalPrice && (
                      <div className="text-right">
                        <span className="block text-[10px] text-[#34D399]/80 uppercase tracking-wider font-semibold">
                          Total Savings
                        </span>
                        <span className="font-mono font-bold text-[#34D399] text-sm">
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
          {/* RIGHT: HIGH-CONTRAST LUXURY OFFER STACK                      */}
          {/* ============================================================ */}
          <div className="lg:col-span-6 order-2 text-left">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#F59E0B] mb-1.5 block">
              {badgeText}
            </span>

            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#FAF6F0] leading-[1.12] tracking-tight">
              {headline}
            </h1>

            <p className="text-sm sm:text-base text-[#E8DDD0]/85 leading-relaxed mt-2 max-w-lg line-clamp-3">
              {subheadline}
            </p>

            {/* Premium Countdown Timer Box */}
            <div className="mt-4 bg-black/35 border border-[#D97706]/25 rounded-xl px-4 py-3 max-w-md">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#FBBF24] mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Special Promotional Pricing Ends In:</span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { label: 'DAYS', val: timeLeft.days },
                  { label: 'HOURS', val: timeLeft.hours },
                  { label: 'MINS', val: timeLeft.minutes },
                  { label: 'SECS', val: timeLeft.seconds },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-[#160A08] border border-white/10 rounded-lg py-2 text-center shadow-inner"
                  >
                    <span className="text-xl sm:text-2xl font-bold text-white tabular-nums block leading-none">
                      {String(item.val).padStart(2, '0')}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider text-[#E8DDD0]/60 mt-1 block">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing & Action Buttons */}
            <div className="mt-4">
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

