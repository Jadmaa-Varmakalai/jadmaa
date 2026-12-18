import createDOMPurify from 'dompurify';
import { blogAttributes, blogEmbedUrl, blogImageUrl, blogTags, cleanBlogStyle } from './blogMediaRules';

const purifier = typeof window !== 'undefined' ? createDOMPurify(window) : null;
purifier?.addHook('afterSanitizeAttributes', (node) => {
  if (!(node instanceof Element)) return;
  const style = cleanBlogStyle(node.getAttribute('style') || '');
  if (style) node.setAttribute('style', style);
  else node.removeAttribute('style');
  if (node.tagName === 'IMG') {
    const url = blogImageUrl(node.getAttribute('src') || '');
    if (url) node.setAttribute('src', url); else node.remove();
    node.setAttribute('loading', 'lazy');
  }
  if (node.tagName === 'IFRAME') {
    const url = blogEmbedUrl(node.getAttribute('src') || '');
    if (!url) { node.remove(); return; }
    node.setAttribute('src', url);
    node.setAttribute('title', 'YouTube video');
    node.setAttribute('loading', 'lazy');
    node.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    node.setAttribute('allowfullscreen', '');
  }
  if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function sanitizeBlogHtml(html: string): string {
  if (!purifier) return '';
  return purifier.sanitize(html, {
    ALLOWED_TAGS: blogTags,
    ALLOWED_ATTR: blogAttributes,
    ALLOW_DATA_ATTR: false,
  });
}
