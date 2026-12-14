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
  const imageSrc =
    offer.popupImageUrl ||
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
    <div className="relative w-full max-w-[540px] mx-auto rounded-2xl sm:rounded-3xl bg-white shadow-[0_24px_60px_rgba(0,0,0,0.22)] overflow-hidden grid grid-cols-[38%_62%] sm:grid-cols-[42%_58%]">
      {/* Left Column: Campaign Artwork */}
      <div className="bg-[#f7f4ec] min-h-[190px] sm:min-h-[250px] flex items-center justify-center overflow-hidden relative">
        <img
          src={imageSrc}
          alt={offer.title || 'Special Campaign Offer'}
          className="w-full h-full object-cover object-top"
        />
      </div>

      {/* Right Column: Dynamic Campaign Details */}
      <div className="bg-white p-3.5 sm:p-6 flex flex-col justify-between min-w-0 text-left">
        <div>
          {/* Top Row: Badge + Close Button */}
          <div className="flex items-start justify-between gap-1.5 sm:gap-2">
            <span className="inline-block bg-red-100/80 text-[#b91c1c] text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md leading-tight">
              {badgeLabel}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close campaign popup"
                className="p-1 -mr-1 -mt-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Title & Subtitle */}
          <h3 className="mt-3 text-lg sm:text-xl font-bold text-stone-900 leading-snug line-clamp-2">
            {offer.title}
          </h3>
          {offer.shortDescription && (
            <p className="mt-1 text-xs sm:text-sm text-stone-500 leading-relaxed line-clamp-2">
              {offer.shortDescription}
            </p>
          )}

          {/* Pricing / Offer Row */}
          {(hasOfferPrice || (offer.discountPercent && offer.discountPercent > 0)) && (
            <div className="mt-3 flex items-baseline flex-wrap gap-1.5">
              {hasOfferPrice ? (
                <>
                  <span className="text-lg sm:text-xl font-bold text-[#b91c1c]">
                    {currencySymbol}
                    {offer.offerPrice.toLocaleString('en-IN')}
                  </span>
                  {hasOriginalPrice && (
                    <span className="line-through text-stone-400 text-sm font-medium ml-1">
                      {currencySymbol}
                      {offer.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </>
              ) : (
                <span className="text-lg sm:text-xl font-bold text-[#b91c1c]">
                  {offer.discountPercent}% OFF
                </span>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Row */}
        <div className="border-t border-stone-100 pt-3 mt-4">
          <button
            type="button"
            onClick={onPrimaryCta}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#b91c1c] hover:text-[#991b1b] transition-colors group cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
};
