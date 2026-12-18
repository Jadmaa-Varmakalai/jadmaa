import sanitizeHtml from 'sanitize-html';
import { blogAttributes, blogEmbedUrl, blogImageUrl, blogStyleRules, blogTags } from '../../../src/utils/blogMediaRules.js';
import { isHtmlBlogContent, unescapeHtmlIfEncoded } from '../../../src/utils/richTextUtils.js';

export function cleanIncomingBlogHtml(raw: string): string {
  const decoded = unescapeHtmlIfEncoded(raw);
  if (!isHtmlBlogContent(decoded)) return decoded;
  const marked = decoded.match(/<!--insideImage:([^<>]*?)-->/)?.[1]?.trim();
  const safeImage = marked && blogImageUrl(marked);
  const content = sanitizeHtml(decoded, {
    allowedTags: blogTags,
    allowedAttributes: { '*': blogAttributes },
    allowedStyles: { '*': blogStyleRules },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    allowedIframeHostnames: ['www.youtube-nocookie.com'],
    transformTags: {
      img: (tagName, attribs) => {
        const src = blogImageUrl(attribs.src || '');
        return src ? { tagName, attribs: { ...attribs, src, loading: 'lazy' } } : { tagName: 'span', attribs: {} };
      },
      iframe: (tagName, attribs) => {
        const src = blogEmbedUrl(attribs.src || '');
        return src ? { tagName, attribs: { src, title: 'YouTube video', loading: 'lazy', referrerpolicy: 'strict-origin-when-cross-origin', allowfullscreen: 'true' } }
          : { tagName: 'span', attribs: {} };
      },
      a: (tagName, attribs) => ({ tagName, attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs }),
    },
  });
  return safeImage ? `<!--insideImage:${safeImage}-->\n${content}` : content;
}
