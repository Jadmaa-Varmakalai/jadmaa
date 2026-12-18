export const blogTags = [
  'p', 'div', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'b', 'em', 'i', 'u', 's', 'del',
  'sub', 'sup', 'br', 'hr', 'ul', 'ol', 'li', 'a', 'blockquote', 'pre', 'code', 'table', 'tbody',
  'thead', 'tr', 'th', 'td', 'figure', 'figcaption', 'img', 'iframe',
];
export const blogAttributes = ['style', 'href', 'target', 'rel', 'src', 'alt', 'title', 'loading',
  'width', 'height', 'referrerpolicy', 'allowfullscreen', 'data-blog-media', 'data-blog-align'];
export const blogStyleRules: Record<string, RegExp[]> = {
  'font-size': [/^(?:[8-9]|[1-4][0-9]|50)px$/i],
  'font-weight': [/^(?:normal|bold|[1-9]00)$/i],
  'font-style': [/^(?:normal|italic)$/i],
  'text-decoration': [/^(?:underline|line-through|none)$/i],
  'text-align': [/^(?:left|right|center|justify|start|end)$/i],
  'color': [/^#[\da-f]{3,8}$/i, /^rgba?\([\d.,%\s]+\)$/i, /^(?:black|white|red|blue|green|gray|grey|maroon|navy)$/i],
  'background-color': [/^#[\da-f]{3,8}$/i, /^rgba?\([\d.,%\s]+\)$/i, /^(?:transparent|white|yellow)$/i],
  'width': [/^(?:2[5-9]|[3-9]\d|100)%$/],
};

export function cleanBlogStyle(raw: string) {
  return raw.split(';').flatMap(decl => {
    const i = decl.indexOf(':');
    if (i < 1) return [];
    const key = decl.slice(0, i).trim().toLowerCase();
    const value = decl.slice(i + 1).trim();
    return Object.hasOwn(blogStyleRules, key) && blogStyleRules[key].some(rule => rule.test(value))
      ? [`${key}: ${value}`] : [];
  }).join('; ');
}

export function blogImageUrl(raw: string): string | null {
  const url = raw.trim();
  if (/^\/(?![\/\\])[^\s\\]*$/.test(url)) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null;
  } catch { return null; }
}

export function blogEmbedUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    const parts = parsed.pathname.split('/').filter(Boolean);
    let id: string | undefined | null;
    if (host === 'youtu.be') id = parts.length === 1 ? parts[0] : null;
    else if (['www.youtube.com', 'youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(host)) {
      if (parsed.pathname === '/watch') id = parsed.searchParams.get('v');
      else if (['shorts', 'embed'].includes(parts[0]) && parts.length === 2) id = parts[1];
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch { return null; }
}
