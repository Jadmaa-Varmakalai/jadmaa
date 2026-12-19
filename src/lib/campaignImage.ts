export const WORKSHOP_PORTRAIT = '/images/campaigns/workshop-instructor.webp';
const DEFAULT_CAMPAIGN_IMAGE = '/images/optimized/training-stance.webp';

export type CampaignImagePlacement = 'desktop' | 'mobile' | 'popup';
export type CampaignArtwork = {
  slug?: string | null;
  artworkSourceUrl?: string | null;
  bannerImageUrl?: string | null;
  popupImageUrl?: string | null;
  mobileImageUrl?: string | null;
  course?: { thumbnailUrl?: string | null } | null;
};

export function hasCampaignPlacementCrop(offer: CampaignArtwork, placement: CampaignImagePlacement): boolean {
  const source = offer.artworkSourceUrl?.trim();
  const image = (placement === 'mobile' ? offer.mobileImageUrl
    : placement === 'popup' ? offer.popupImageUrl : offer.bannerImageUrl)?.trim();
  return Boolean(source && image && image !== source);
}

export function resolveCampaignImage(offer: CampaignArtwork, placement: CampaignImagePlacement = 'desktop'): string {
  const featuredWorkshop = offer.slug?.trim().toLowerCase() === 'workshop';
  const original = offer.artworkSourceUrl?.trim();
  // An explicit original denotes an admin's new artwork selection. Older
  // workshop records can still hold the retired red portrait in legacy slots.
  if (featuredWorkshop && !original) return WORKSHOP_PORTRAIT;
  const selected = placement === 'mobile' ? offer.mobileImageUrl : placement === 'popup' ? offer.popupImageUrl : offer.bannerImageUrl;
  return selected?.trim() || original || offer.bannerImageUrl?.trim() || offer.popupImageUrl?.trim()
    || offer.mobileImageUrl?.trim() || offer.course?.thumbnailUrl?.trim() || DEFAULT_CAMPAIGN_IMAGE;
}

export function readCampaignArtwork(offer: CampaignArtwork) {
  const source = offer.artworkSourceUrl?.trim();
  const legacyWorkshop = offer.slug?.trim().toLowerCase() === 'workshop' && !source;
  return {
    artworkSourceUrl: source || (legacyWorkshop ? WORKSHOP_PORTRAIT :
      offer.bannerImageUrl?.trim() || offer.mobileImageUrl?.trim() || offer.popupImageUrl?.trim() || ''),
    bannerImageUrl: legacyWorkshop ? '' : (offer.bannerImageUrl?.trim() || ''),
    mobileImageUrl: legacyWorkshop ? '' : (offer.mobileImageUrl?.trim() || ''),
    popupImageUrl: legacyWorkshop ? '' : (offer.popupImageUrl?.trim() || ''),
  };
}
