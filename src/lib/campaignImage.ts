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
  const isFeaturedWorkshop = offer.slug?.toLowerCase() === 'workshop';
  const candidates = [
    offer.bannerImageUrl, offer.popupImageUrl, offer.mobileImageUrl, offer.course?.thumbnailUrl,
  ];
  for (const candidate of candidates) {
    const url = candidate?.trim();
    if (!url) continue;
    // Do not let the featured workshop's old bundled artwork override its new portrait.
    const imageName = url.split(/[?#]/, 1)[0].split('/').pop() || '';
    if (isFeaturedWorkshop && /^(pose-dab-red|hero-kick-action-transparent)(?:[.-]|$)/i.test(imageName)) continue;
    return url;
  }
  return isFeaturedWorkshop ? WORKSHOP_PORTRAIT : DEFAULT_CAMPAIGN_IMAGE;
}
