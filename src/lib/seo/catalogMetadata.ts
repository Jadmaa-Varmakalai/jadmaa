import { stripHtmlTags, unescapeHtmlIfEncoded } from '../../utils/richTextUtils';

export const COURSES_TITLE = 'Varmakalai Courses & Certification | JADMAA Academy';
export const COURSES_DESCRIPTION = 'Explore online Varmakalai courses and in-person training in Thanjavur, Kumbakonam and Ariyalur. Compare class formats and enrollment options.';
export const SHOP_TITLE = 'Official JADMAA Store | Varma Books, eBooks & Training Gear';
export const SHOP_DESCRIPTION = 'Browse Varma books, Siddhar eBook collections and Varmakalai training gear from JADMAA. View product details, availability and purchase options.';
export const BLOG_TITLE = 'Blog & Educational Guides | JADMAA';
export const BLOG_DESCRIPTION = 'Comprehensive guides on traditional vital points therapy, martial arts history, and wellness techniques from JADMAA masters.';
export const CONTACT_TITLE = 'Contact JADMAA Varmakalai | Admissions, Classes & Therapy';
export const CONTACT_DESCRIPTION = 'Contact JADMAA Varmakalai for admissions, trial classes or Varma therapy at our Thanjavur, Kumbakonam and Ariyalur branches.';

export function uniqueBrandTitle(title: string): string {
  return title.trim().replace(/(\|\s*JADMAA(?:\s+Varmakalai)?)(?:\s*\|\s*JADMAA(?:\s+Varmakalai)?)+$/i, '$1');
}

export function courseSearchDescription(slug: string, meta?: string | null, fallback?: string | null): string {
  const current = (meta || fallback || '').replace(/\s+/g, ' ').trim();
  if (slug === 'varmakalai-foundation-free-starter-course' && (!current || /^Start Varmakalai free\.?$/i.test(current))) {
    return 'Start learning Varmakalai with JADMAA’s free online foundation course. View the introductory course and find out how to enroll.';
  }
  if (slug === '7-weight-loss-training' && (!current || /^Traditional Varmakalai-based movement for fitness\.?$/i.test(current))) {
    return 'Explore JADMAA’s Weight Loss Training through Varmakalai, a fitness course based on traditional movement. View course details and enrollment options.';
  }
  return current.slice(0, 160);
}

export function productPlainText(value?: string | null): string {
  const decoded = unescapeHtmlIfEncoded(value || '');
  return stripHtmlTags(decoded
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?[a-z][^<>]*$/i, ' '));
}

export function productSearchDescription(slug: string, meta?: string | null, fallback?: string | null): string {
  const summary = productPlainText(fallback);
  const cleanMeta = productPlainText(meta);
  const hasLegacyMarkup = /(?:<|&lt;)\/?[a-z][a-z0-9:-]*(?:[\s/>]|&gt;|$)/i.test(meta || '');
  const current = hasLegacyMarkup ? summary || cleanMeta : cleanMeta || summary;
  if (slug === 'rare-siddhar-varma-book-collections' && (!cleanMeta || /Siddhar Varma Books\s*[–—-]\s*Online Sale/i.test(current))) {
    return 'Browse the Rare Siddhar Varma Book Collections, a digital collection for Varmakalai students and practitioners. View the book and purchase details.';
  }
  if (current.length <= 160) return current;
  // Prefer a whole word when a lengthy formatted description supplies the excerpt.
  const excerpt = current.slice(0, 160);
  const lastBreak = excerpt.lastIndexOf(' ');
  return current[160] !== ' ' && lastBreak > 120 ? excerpt.slice(0, lastBreak) : excerpt.trim();
}
