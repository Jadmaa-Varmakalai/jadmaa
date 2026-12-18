import React from 'react';
import { sanitizeBlogHtml } from '../../utils/blogHtml';
import {
  convertFontTagsToSpans,
  isHtmlBlogContent,
  unescapeHtmlIfEncoded,
} from '../../utils/richTextUtils';

interface RichTextContentProps {
  content: string;
  className?: string;
  sanitizeBlog?: boolean;
}

/**
 * Safely renders rich HTML from RichTextEditor (converting legacy <font> tags
 * and unescaping accidentally encoded HTML), or converts legacy plain text
 * (with \n line breaks) into clean paragraphs.
 */
export const RichTextContent: React.FC<RichTextContentProps> = ({ content, className = '', sanitizeBlog = false }) => {
  if (!content) return null;
  const decoded = convertFontTagsToSpans(unescapeHtmlIfEncoded(content)).trim();
  if (!decoded) return null;

  const isHtml = isHtmlBlogContent(decoded);

  const html = isHtml
    ? decoded.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    : decoded
        .split(/\n{2,}/)
        .map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`)
        .join('');

  return (
    <div
      className={`jadmaa-article-content ${sanitizeBlog ? 'jadmaa-blog-article-content' : ''} prose prose-sm sm:prose-base max-w-none [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_u]:underline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-jadmaa-red [&_blockquote]:pl-3 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-jadmaa-red [&_a]:underline ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizeBlog ? sanitizeBlogHtml(html) : html }}
    />
  );
};
