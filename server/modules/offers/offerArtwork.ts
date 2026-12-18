type ArtworkFields = {
  artworkSourceUrl?: string | null;
  bannerImageUrl?: string | null;
  mobileImageUrl?: string | null;
  popupImageUrl?: string | null;
};

/** Keep persisted variants distinct; display fallbacks belong to callers. */
export function offerArtworkFields(offer: ArtworkFields): Required<ArtworkFields> {
  return {
    artworkSourceUrl: offer.artworkSourceUrl ?? null,
    bannerImageUrl: offer.bannerImageUrl ?? null,
    mobileImageUrl: offer.mobileImageUrl ?? null,
    popupImageUrl: offer.popupImageUrl ?? null,
  };
}

/** Omitted and explicitly cleared fields have different PATCH semantics. */
export function parseArtworkSourceUrl(input: unknown): { ok: true; value: string | null | undefined } | { ok: false } {
  if (input === undefined || input === null) return { ok: true, value: input };
  if (typeof input !== 'string') return { ok: false };
  const value = input.trim();
  if (!value) return { ok: true, value: null };
  if (value.length > 2048 || /[\\\u0000-\u001f\u007f]/.test(value)) return { ok: false };
  if (value.startsWith('/') && !value.startsWith('//')) return { ok: true, value };
  try {
    const url = new URL(value);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return { ok: true, value };
  } catch {}
  return { ok: false };
}
