import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCampaignArtwork, resolveCampaignImage, WORKSHOP_PORTRAIT } from '../src/lib/campaignImage.ts';

test('old Workshop rows keep the sandal-coloured photo until the admin supplies a new original', () => {
  const offer = { slug: 'workshop', bannerImageUrl: '/uploads/legacy-red.webp', mobileImageUrl: '/uploads/legacy-phone.webp', popupImageUrl: '/uploads/legacy-popup.webp' };
  for (const placement of ['desktop', 'mobile', 'popup'] as const) {
    assert.equal(resolveCampaignImage(offer, placement), WORKSHOP_PORTRAIT);
  }
  assert.equal(readCampaignArtwork(offer).artworkSourceUrl, WORKSHOP_PORTRAIT);
  assert.equal(readCampaignArtwork(offer).mobileImageUrl, '');
});

test('display slots resolve independently to the crop or shared original', () => {
  const offer = { slug: 'workshop', artworkSourceUrl: '/uploads/original.webp', bannerImageUrl: '/uploads/desktop.webp', popupImageUrl: '/uploads/popup.webp' };
  assert.equal(resolveCampaignImage(offer, 'desktop'), '/uploads/desktop.webp');
  assert.equal(resolveCampaignImage(offer, 'mobile'), '/uploads/original.webp');
  assert.equal(resolveCampaignImage(offer, 'popup'), '/uploads/popup.webp');
  assert.equal(readCampaignArtwork(offer).artworkSourceUrl, '/uploads/original.webp');
});

test('existing campaigns keep existing slot-specific artwork', () => {
  const offer = { slug: 'therapy', bannerImageUrl: '/uploads/desktop.webp', mobileImageUrl: '/uploads/mobile.webp', popupImageUrl: '/uploads/popup.webp' };
  assert.equal(resolveCampaignImage(offer, 'mobile'), '/uploads/mobile.webp');
  assert.equal(resolveCampaignImage(offer, 'popup'), '/uploads/popup.webp');
});
