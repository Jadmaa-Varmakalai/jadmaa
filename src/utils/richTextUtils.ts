/**
 * Rich Text & HTML/Markdown Utilities for Blogs
 * Ensures HTML styles (font-size, bold, italic, headings, lists)
 * render cleanly on the website and in the Admin Rich Text Editor.
 */

const FONT_SIZE_MAP: Record<string, string> = {
  '1': '12px',
  '2': '14px',
  '3': '16px',
  '4': '18px',
  '5': '24px',
  '6': '30px',
  '7': '36px',
};

/**
 * Decodes HTML entities ONLY when content appears to be entity-escaped HTML markup
 * (e.g. "&lt;p&gt;&lt;b style=&quot;...&quot;&gt;...&lt;/b&gt;&lt;/p&gt;")
 * so the website never prints raw HTML tags as visible text.
 */
export function unescapeHtmlIfEncoded(raw: string): string {
  if (!raw) return '';

  // Check if string contains escaped HTML block/inline tags like &lt;p&gt;, &lt;b, &lt;/p&gt;, &lt;span, &lt;h2
  const hasEscapedTags = /&lt;\/?(?:p|b|strong|i|em|u|s|span|div|h[1-6]|ul|ol|li|br|a|blockquote|font)\b[^&]*&gt;/i.test(raw);
  if (!hasEscapedTags) return raw;

  return raw
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&amp;/g, '&');
}

/**
 * Converts deprecated <font size="1..7"> tags into <span style="font-size: ...">
 * so custom font sizes render consistently across browsers and Tailwind CSS.
 */
export function convertFontTagsToSpans(html: string): string {
  if (!html) return '';
  return html
    .replace(/<font\b([^>]*)>/gi, (_match, attrs: string) => {
      const sizeMatch = attrs.match(/\bsize\s*=\s*["']?(\d+)["']?/i);
      const colorMatch = attrs.match(/\bcolor\s*=\s*["']?([^"'\s>]+)["']?/i);
      const styleMatch = attrs.match(/\bstyle\s*=\s*["']([^"']*)["']/i);

      const styles: string[] = [];
      if (styleMatch?.[1]) {
        styles.push(styleMatch[1].replace(/;?\s*$/, ''));
      }
      if (sizeMatch?.[1] && FONT_SIZE_MAP[sizeMatch[1]]) {
        styles.push(`font-size: ${FONT_SIZE_MAP[sizeMatch[1]]}`);
      }
      if (colorMatch?.[1]) {
        styles.push(`color: ${colorMatch[1]}`);
      }

      return styles.length > 0 ? `<span style="${styles.join('; ')}">` : '<span>';
    })
    .replace(/<\/font>/gi, '</span>');
}

/**
 * Strips internal metadata comments (<!--topic:...-->, <!--insideImage:...-->)
 */
export function stripBlogMetaComments(content: string): string {
  if (!content) return '';
  return content
    .replace(/^<!--topic:.*?-->\s*/i, '')
    .replace(/<!--insideImage:.*?-->\s*/gi, '');
}

/**
 * Extracts internal <!--insideImage:...--> tag if present
 */
export function extractInsideImageComment(content: string): string {
  if (!content) return '';
  const match = content.match(/<!--insideImage:.*?-->/);
  return match ? match[0] : '';
}

/**
 * Cleans pasted/legacy browser CSS clutter (like letter-spacing: -0.01em)
 * while preserving deliberate styling (font-size, color, alignment, bold, italic).
 */
export function sanitizeInlineStyles(html: string): string {
  if (!html) return '';
  let cleaned = convertFontTagsToSpans(html);

  // Clean style="..." attributes of noisy defaults like letter-spacing: -0.01em
  cleaned = cleaned.replace(/\sstyle\s*=\s*"([^"]*)"/gi, (_match, styleVal: string) => {
    const declarations = styleVal
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .filter((decl) => {
        const lower = decl.toLowerCase();
        if (lower.startsWith('letter-spacing:')) return false;
        if (lower.startsWith('--tw-')) return false;
        if (lower.startsWith('font-family:')) return false;
        if (lower.startsWith('background-color: rgb(255, 255, 255)') || lower.startsWith('background-color: transparent')) return false;
        return true;
      });

    return declarations.length > 0 ? ` style="${declarations.join('; ')}"` : '';
  });

  // Unwrap empty <span> wrappers that have no attributes left
  cleaned = cleaned.replace(/<span>([\s\S]*?)<\/span>/gi, (_m, inner) => inner);

  return cleaned;
}

/**
 * Checks whether content is HTML rather than pure Markdown.
 */
export function isHtmlBlogContent(content: string): boolean {
  if (!content) return false;
  return /<(?:p|div|span|h[1-6]|b|strong|i|em|u|s|ul|ol|li|br|a|blockquote|font|table|img|figure|figcaption|iframe|hr)\b[^>]*>/i.test(content);
}

/**
 * Converts basic Markdown into clean HTML so existing Markdown blogs
 * open formatted inside the visual Rich Text Editor.
 */
export function markdownToHtml(md: string): string {
  if (!md) return '';
  const trimmed = md.trim();
  if (!trimmed) return '';
  if (isHtmlBlogContent(trimmed)) return trimmed;

  const lines = trimmed.split(/\r?\n/);
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const formatInline = (text: string) =>
    text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }

    if (line.startsWith('### ')) {
      closeLists();
      htmlParts.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      htmlParts.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeLists();
      htmlParts.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      closeLists();
      htmlParts.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
    } else if (/^[-*+]\s+/.test(line)) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^[-*+]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else {
      closeLists();
      htmlParts.push(`<p>${formatInline(line)}</p>`);
    }
  }

  closeLists();
  return htmlParts.join('');
}

/**
 * Normalizes blog content for public website rendering in BlogPostDetail:
 * - Strips meta comments
 * - Unescapes accidentally entity-encoded HTML tags
 * - Converts legacy <font> tags to styled <span>s
 * - Converts accidental **bold** / *italic* markdown left inside HTML text nodes
 */
export function normalizeBlogContentForDisplay(rawContent: string): {
  content: string;
  isHtml: boolean;
} {
  if (!rawContent) return { content: '', isHtml: false };

  let content = stripBlogMetaComments(rawContent);
  content = unescapeHtmlIfEncoded(content);
  content = convertFontTagsToSpans(content);

  const isHtml = isHtmlBlogContent(content);
  if (isHtml) {
    // Convert accidental markdown **bold** or *italic* in text segments outside HTML tags
    content = content.replace(/(^|>)([^<]+)(?=<|$)/g, (_m, prefix: string, textPart: string) => {
      const converted = textPart
        .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[\s(])\*([^*\n]+?)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
      return prefix + converted;
    });
  }

  return { content, isHtml };
}

/**
 * Extracts clean plain text from HTML/Markdown strings (for cards, meta descriptions, validation)
 */
export function stripHtmlTags(input: string): string {
  if (!input) return '';
  const decoded = unescapeHtmlIfEncoded(stripBlogMetaComments(input));
  return decoded
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#8217;|&#39;|&#x27;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Cleans CMS plain-text settings that may have legacy inline-editor HTML tags
 * (e.g. "<span>Why Choose JADMAA ?</span>", "<div>...</div>", "<br>", "&nbsp;")
 * so literal tags never appear on screen in React JSX text nodes.
 */
export function sanitizePlainCmsText(input: string, multiline = false): string {
  if (!input || typeof input !== 'string') return '';

  let decoded = unescapeHtmlIfEncoded(input);
  // Decode any single-tag or partial entity-encoded HTML tags too
  if (/&lt;\/?(?:span|div|p|b|strong|i|em|u|br|font|a|h[1-6])\b/i.test(decoded)) {
    decoded = decoded
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;/gi, "'")
      .replace(/&amp;/g, '&');
  }

  if (multiline) {
    decoded = decoded
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|h[1-6])>\s*<(?:p|div|li|h[1-6])\b[^>]*>/gi, '\n')
      .replace(/<\/(?:p|div|li|h[1-6])>/gi, '\n');
  } else {
    decoded = decoded.replace(/<br\s*\/?>/gi, ' ');
  }

  decoded = decoded
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00A0/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#8217;|&#39;|&#x27;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–');

  if (multiline) {
    return decoded
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return decoded.replace(/\s+/g, ' ').trim();
}

