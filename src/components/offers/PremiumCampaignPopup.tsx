import React from 'react';
import { X, ArrowRight } from 'lucide-react';

export interface CampaignOfferDetails {
  id?: string;
  slug: string;
  title: string;
  shortDescription?: string;
  bannerImageUrl?: string;
  popupImageUrl?: string;
  mobileImageUrl?: string;
  category?: string;
  customCategory?: string;
  branchLocation?: string;
  targetAudience?: string;
  pricingType?: string;
  originalPrice: number;
  offerPrice: number;
  discountAmount?: number;
  discountPercent?: number;
  currency?: string;
  theme?: 'light' | 'dark';
  primaryColor?: string;
  secondaryColor?: string;
  ctaType?: string;
  ctaText?: string;
  ctaUrl?: string;
  secondaryCtaText?: string;
  secondaryCtaUrl?: string;
  countdownEnabled?: boolean;
  expiresAt?: string;
  bookingLimit?: number | null;
  currentBookings?: number;
  course?: {
    id: string;
    title: string;
  } | null;
}

interface PremiumCampaignPopupProps {
  offer: CampaignOfferDetails;
  onClose?: () => void;
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
  isInteractivePreview?: boolean;
}

export const PremiumCampaignPopup: React.FC<PremiumCampaignPopupProps> = ({
  offer,
  onClose,
  onPrimaryCta,
}) => {
  const isWorkshop = offer.slug === 'workshop' || offer.category === 'WORKSHOP';
  const imageSrc = isWorkshop
    ? offer.popupImageUrl || '/images/pose-dab-red-transparent.png'
    : offer.popupImageUrl ||
      offer.bannerImageUrl ||
      offer.mobileImageUrl ||
      '/images/pose-dab-red-transparent.png';

  const remainingSlots =
    typeof offer.bookingLimit === 'number' && offer.bookingLimit > 0
      ? Math.max(0, offer.bookingLimit - (offer.currentBookings || 0))
      : null;

  const badgeLabel =
    remainingSlots !== null
      ? remainingSlots > 0
        ? `ONLY ${remainingSlots} SLOTS LEFT`
        : 'LIMITED SLOTS'
      : offer.customCategory
        ? offer.customCategory.toUpperCase()
        : 'LIMITED OFFER';

  const hasOfferPrice = typeof offer.offerPrice === 'number' && offer.offerPrice > 0;
  const hasOriginalPrice =
    typeof offer.originalPrice === 'number' &&
    offer.originalPrice > (offer.offerPrice || 0);
  const currencySymbol = offer.currency === 'USD' ? '$' : '₹';

  const ctaLabel = offer.ctaText?.trim() || 'Claim Offer';

  return (
    <div className="relative w-full max-w-[360px] sm:max-w-[780px] sm:h-[420px] max-h-[82vh] sm:max-h-[85vh] mx-auto rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#1C0D0A] via-[#24100C] to-[#140907] text-[#FAF6F0] border border-[#D97706]/45 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden grid grid-cols-1 sm:grid-cols-[44%_56%]">
      {/* Left Column: Campaign Artwork (Fixed Slot, Never Stretches Modal) */}
      <div className="bg-[#180B08] h-44 sm:h-full w-full flex items-center justify-center overflow-hidden relative shrink-0">
        <img
          src={imageSrc}
          alt={offer.title || 'Special Campaign Offer'}
          className="w-full h-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#180B08]/50 via-transparent to-transparent" />
      </div>

      {/* Right Column: Dynamic Campaign Details */}
      <div className="p-4 sm:p-7 flex flex-col justify-between min-w-0 h-full overflow-y-auto text-left">
        <div>
          {/* Top Row: Badge + Close Button */}
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <span className="inline-block bg-[#B12B2B]/25 border border-[#F59E0B]/40 text-[#FBBF24] text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md leading-tight">
              {badgeLabel}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close campaign popup"
                className="p-1 -mr-1 -mt-1 rounded-full text-[#E8DDD0]/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Title & Subtitle */}
          <h3 className="mt-2.5 sm:mt-3 font-heading text-base sm:text-xl font-bold text-[#FAF6F0] leading-snug line-clamp-2">
            {offer.title}
          </h3>
          {offer.shortDescription && (
            <p className="mt-1 text-xs sm:text-sm text-[#E8DDD0]/80 leading-relaxed line-clamp-2">
              {offer.shortDescription}
            </p>
          )}

          {/* Pricing / Offer Row */}
          {(hasOfferPrice || (offer.discountPercent && offer.discountPercent > 0)) && (
            <div className="mt-2.5 sm:mt-3 flex items-baseline flex-wrap gap-1.5">
              {hasOfferPrice ? (
                <>
                  <span className="text-lg sm:text-2xl font-black text-[#FBBF24]">
                    {currencySymbol}
                    {offer.offerPrice.toLocaleString('en-IN')}
                  </span>
                  {hasOriginalPrice && (
                    <span className="line-through text-[#E8DDD0]/50 text-xs sm:text-sm font-medium ml-1">
                      {currencySymbol}
                      {offer.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-lg sm:text-2xl font-black text-[#FBBF24]">
                  {offer.discountPercent}% OFF
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Row */}
        <div className="border-t border-[#D97706]/25 pt-3 mt-3 sm:mt-4">
          <button
            type="button"
            onClick={onPrimaryCta}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#B12B2B] to-[#D97706] hover:from-[#8F2020] hover:to-[#B45309] text-white text-xs sm:text-sm font-bold transition-all group cursor-pointer shadow-md"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
