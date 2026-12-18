import assert from 'node:assert/strict';
import test from 'node:test';
import { offerArtworkFields, parseArtworkSourceUrl } from '../server/modules/offers/offerArtwork.js';

const paths = {
  artworkSourceUrl: '/uploads/original.webp',
  bannerImageUrl: '/uploads/desktop.webp',
  mobileImageUrl: '/uploads/mobile.webp',
  popupImageUrl: '/uploads/popup.webp',
};

test('artwork adapter preserves independent URLs, including nullable legacy records', () => {
  assert.deepEqual(offerArtworkFields(paths), paths);
  assert.deepEqual(offerArtworkFields({ mobileImageUrl: paths.mobileImageUrl }), {
    artworkSourceUrl: null, bannerImageUrl: null, mobileImageUrl: paths.mobileImageUrl, popupImageUrl: null,
  });
  assert.deepEqual(parseArtworkSourceUrl(undefined), { ok: true, value: undefined });
  assert.deepEqual(parseArtworkSourceUrl(null), { ok: true, value: null });
  assert.deepEqual(parseArtworkSourceUrl(' /uploads/original.webp '), { ok: true, value: paths.artworkSourceUrl });
  assert.deepEqual(parseArtworkSourceUrl('data:image/webp;base64,a'), { ok: false });
  assert.deepEqual(parseArtworkSourceUrl('//example.test/original.webp'), { ok: false });
  assert.deepEqual(parseArtworkSourceUrl({ url: paths.artworkSourceUrl }), { ok: false });
});

test('offer create/update/duplicate and admin/public readers preserve each image role', async () => {
  let saved: Record<string, any>;
  // The controller's process-local Prisma dependency is replaced before import.
  // Deferred DB calls cannot connect to an external database in this test.
  (globalThis as any).prisma = {
    auditLog: { create: async () => ({}) },
    systemSetting: { findUnique: async ({ where }: any) => ({ value: where.key.includes('delay') ? '0' : 'true' }) },
    courseOffer: {
      findUnique: async ({ where }: any) => where.id ? saved : null,
      findFirst: async () => saved,
      findMany: async () => [saved],
      create: async ({ data }: any) => {
        saved = { ...data, id: 'fixture', course: null, _count: { bookings: 0 }, currentBookings: 0 };
        return saved;
      },
      update: async ({ data }: any) => {
        saved = { ...saved, ...data };
        return saved;
      },
    },
  };
  const { createOffer, duplicateOffer, getAdminOffers, updateOffer } = await import('../server/modules/offers/offer.admin.controller.js');
  const { getActivePopupOffer, getOfferBySlug } = await import('../server/modules/offers/offer.controller.js');

  async function call(fn: typeof createOffer, body: Record<string, unknown> = {}) {
    const result = { status: 200, payload: null as any };
    const res = {
      setHeader() {},
      status(code: number) { result.status = code; return res; },
      json(payload: unknown) { result.payload = payload; return res; },
    };
    await fn({
      params: { id: 'fixture', slug: 'fixture' }, query: {}, body, user: { id: 'admin-fixture' },
    } as any, res as any);
    return result;
  }
  const create = await call(createOffer, {
    ...paths, title: 'Fixture treatment', category: 'VARMA_TREATMENT', offerPrice: 90, originalPrice: 100,
    status: 'PUBLISHED', isEnabled: true, showPopup: true,
  });
  assert.equal(create.status, 201, JSON.stringify(create.payload));
  assert.deepEqual(offerArtworkFields(create.payload.data), paths);
  const update = await call(updateOffer, { bannerImageUrl: '/uploads/new-desktop.webp' });
  assert.deepEqual(offerArtworkFields(update.payload.data), { ...paths, bannerImageUrl: '/uploads/new-desktop.webp' });
  for (const fn of [getAdminOffers, getOfferBySlug, getActivePopupOffer]) {
    const result = await call(fn);
    assert.equal(result.status, 200, JSON.stringify(result.payload));
    const data = Array.isArray(result.payload.data) ? result.payload.data[0] : result.payload.data;
    assert.ok(data);
    assert.deepEqual(offerArtworkFields(data), { ...paths, bannerImageUrl: '/uploads/new-desktop.webp' });
  }
  const duplicate = await call(duplicateOffer);
  assert.equal(duplicate.status, 201);
  assert.deepEqual(offerArtworkFields(duplicate.payload.data), { ...paths, bannerImageUrl: '/uploads/new-desktop.webp' });
  const clear = await call(updateOffer, { artworkSourceUrl: null });
  assert.equal(clear.payload.data.artworkSourceUrl, null);
  assert.equal(clear.payload.data.mobileImageUrl, paths.mobileImageUrl);
});
