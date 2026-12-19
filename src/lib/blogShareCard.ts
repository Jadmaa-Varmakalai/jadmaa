export const BLOG_SHARE_CARD_VERSION = 'card-v2';

export function blogShareRevision(updatedAt?: string | Date | null) {
  const timestamp = updatedAt instanceof Date ? updatedAt.getTime() : updatedAt ? Date.parse(updatedAt) : NaN;
  return Number.isFinite(timestamp) ? `${BLOG_SHARE_CARD_VERSION}-${timestamp.toString(36)}` : BLOG_SHARE_CARD_VERSION;
}

export function blogShareCardImage(slug: string, revision: string) {
  return `https://jadmaa.com/api/blog/${encodeURIComponent(slug)}/og-image.jpg?card=${encodeURIComponent(revision)}`;
}

export function appendBlogShareRevision(url: string, revision: string) {
  return `${url}?card=${encodeURIComponent(revision)}`;
}
