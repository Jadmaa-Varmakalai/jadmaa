/** Exact slugs with independent evidence of a URL on the old public site. */
const archivedCourseSlugs = new Set([
  '1-basic-varmakalai-training',
  '2-intermediate-varmakalai-training',
  '4-kids-self-defence-training',
  '5-self-defence-training-for-all',
  '6-womens-self-defence-program',
  '7-weight-loss-training',
  'varmakalai-foundation-free-starter-course',
]);

export type LegacyRoute =
  | { kind: 'gone' }
  | { kind: 'lookup-course'; slug: string }
  | { kind: 'not-found' };

export function classifyLegacyRoute(pathname: string): LegacyRoute | null {
  const path = pathname.replace(/\/+$/, '');
  if (/^\/(?:faq|careers)(?:\/|$)/i.test(path)) return { kind: 'gone' };
  if (!/^\/online-course(?:\/|$)/i.test(path)) return null;

  const match = /^\/online-course\/([a-z0-9-]+)$/i.exec(path);
  const slug = match?.[1];
  return slug && archivedCourseSlugs.has(slug)
    ? { kind: 'lookup-course', slug }
    : { kind: 'not-found' };
}

export const canonicalCoursePath = (slug: string) => `/courses/${encodeURIComponent(slug)}`;
