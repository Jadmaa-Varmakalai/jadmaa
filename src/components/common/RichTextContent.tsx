import React from 'react';

interface RichTextContentProps {
  content: string;
  className?: string;
}

/**
 * Safely renders rich HTML from RichTextEditor, or converts legacy plain text
 * (with \n line breaks) into clean paragraphs.
 */
export const RichTextContent: React.FC<RichTextContentProps> = ({ content, className = '' }) => {
  if (!content) return null;
  const trimmed = content.trim();
  const isHtml = /<[a-z][\s\S]*>/i.test(trimmed);

  const html = isHtml
    ? trimmed.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    : trimmed
        .split(/\n{2,}/)
        .map((p) => `<p>${p.replace(/\n/g, '<br />')}</p>`)
        .join('');

  return (
    <div
      className={`prose prose-sm sm:prose-base max-w-none [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-jadmaa-red [&_blockquote]:pl-3 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-jadmaa-red [&_a]:underline ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
