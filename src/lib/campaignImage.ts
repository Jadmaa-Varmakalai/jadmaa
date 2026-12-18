export const WORKSHOP_PORTRAIT = '/images/campaigns/workshop-instructor.webp';
const DEFAULT_CAMPAIGN_IMAGE = '/images/optimized/training-stance.webp';

type CampaignArtwork = {
  slug?: string | null;
  bannerImageUrl?: string | null;
  popupImageUrl?: string | null;
  mobileImageUrl?: string | null;
  course?: { thumbnailUrl?: string | null } | null;
};

export function resolveCampaignImage(offer: CampaignArtwork): string {
  // This specific workshop uses the approved campaign portrait even when
  // an older production row still references legacy uploaded artwork.
  if (offer.slug?.trim().toLowerCase() === 'workshop') return WORKSHOP_PORTRAIT;
  const candidates = [
    offer.bannerImageUrl, offer.popupImageUrl, offer.mobileImageUrl, offer.course?.thumbnailUrl,
  ];
  for (const candidate of candidates) {
    const url = candidate?.trim();
    if (url) return url;
  }
  return DEFAULT_CAMPAIGN_IMAGE;
}
