import { resolveFrontendIndex } from './frontendIndex.js';
import { appendBlogShareRevision, blogShareCardImage, blogShareRevision } from '../../../src/lib/blogShareCard.js';
import { isExternalProduct } from '../../../src/lib/externalProduct.js';
import {
  BLOG_DESCRIPTION, BLOG_TITLE, CONTACT_DESCRIPTION, CONTACT_TITLE, COURSES_DESCRIPTION, COURSES_TITLE,
  SHOP_DESCRIPTION, SHOP_TITLE, courseSearchDescription, productSearchDescription, uniqueBrandTitle,
} from '../../../src/lib/seo/catalogMetadata.js';
import { HOME_SEO_TITLE, HOME_SEO_DESCRIPTION } from '../../../src/lib/seo/homeMetadata.js';
import { ABOUT_TITLE, ABOUT_DESCRIPTION, ABOUT_FOUNDER_IMAGE, ABOUT_FOUNDER_IMAGE_WIDTH, ABOUT_FOUNDER_IMAGE_HEIGHT, FOUNDER_EN, FOUNDER_TA, MENTOR_TA } from '../../../src/lib/seo/aboutProfile.js';
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../db.js';
import { transliterateTamilToEnglish, generateSeoSlug } from '../../utils/slugify.js';
import defaultBlogsData from '../../../src/data/jadmaa_blogs.js';
import fs from 'fs';
import path from 'path';

const defaultBlogs: any[] = defaultBlogsData as unknown as any[];

const BASE_URL = (process.env.FRONTEND_URL || 'https://jadmaa.com').replace(/\/+$/, '');

const BOT_USER_AGENTS = /googlebot|bingbot|yandex|baiduspider|twitterbot|facebookexternalhit|facebot|rogerbot|linkedinbot|embedly|quora link preview|quora|showyoubot|outbrain|pinterest|slackbot|vkshare|w3c_validator|whatsapp|telegrambot|duckduckbot|discordbot|applebot|meta-externalagent|meta-externalfetcher|instagram|snapchat/i;

function safeDecode(str: string): string {
  try {
    return decodeURIComponent(str || '');
  } catch {
    return str || '';
  }
}

/**
 * Escapes XML/HTML special characters for valid tag attributes
 */
function escapeXml(unsafe: string): string {
  return (unsafe || '').replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

/**
 * Ensures an image URL is fully qualified with domain (required by WhatsApp/Facebook)
 */
function getAbsoluteImageUrl(imgUrl?: string | null): string {
  if (!imgUrl || !imgUrl.trim()) {
    return `${BASE_URL}/images/blog/varmakalai-history-origins-cover.jpg`;
  }
  const trimmed = imgUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${BASE_URL}${clean}`;
}

/** Public image URLs for Search. Never include data URLs or private file endpoints. */
function publicImageUrls(values: Array<string | null | undefined>): string[] {
  const urls = new Set<string>();
  for (const value of values) {
    if (!value?.trim()) continue;
    try {
      const url = new URL(value.trim(), BASE_URL);
      if (url.protocol !== 'https:' || url.username || url.password ||
          !/\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(url.pathname) ||
          (url.origin === new URL(BASE_URL).origin && !/^\/(?:images|uploads)\//.test(url.pathname))) continue;
      url.hash = '';
      urls.add(url.href);
    } catch (_) {}
  }
  return [...urls].slice(0, 1000);
}

function sitemapImages(values: Array<string | null | undefined>): string {
  return publicImageUrls(values).map((url) =>
    `    <image:image><image:loc>${escapeXml(url)}</image:loc></image:image>\n`
  ).join('');
}

/**
 * Determines OpenGraph image mime type
 */
function getImageMimeType(url: string): string {
  if (/\.png($|\?)/i.test(url)) return 'image/png';
  if (/\.webp($|\?)/i.test(url)) return 'image/webp';
  if (/\.gif($|\?)/i.test(url)) return 'image/gif';
  return 'image/jpeg';
}

/**
 * Generates dynamic sitemap.xml with all published courses, blogs, products, offers, and static routes
 */
export const getSitemapXml = async (_req: Request, res: Response) => {
  try {
    const [courses, blogs, products, offers] = await Promise.all([
      prisma.course.findMany({
        where: { status: 'PUBLISHED' },
        select: { slug: true, updatedAt: true, thumbnailUrl: true },
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.blogPost.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true, thumbnailUrl: true },
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true, images: true },
        orderBy: { updatedAt: 'desc' }
      }),
      prisma.courseOffer.findMany({
        where: { status: 'PUBLISHED', isEnabled: true },
        select: { slug: true, updatedAt: true, bannerImageUrl: true, mobileImageUrl: true, galleryImages: true },
        orderBy: { updatedAt: 'desc' }
      })
    ]);

    const staticRoutes = [
      { url: '/', changefreq: 'daily', priority: '1.0' },
      { url: '/courses', changefreq: 'daily', priority: '0.9' },
      { url: '/blog', changefreq: 'daily', priority: '0.8' },
      { url: '/products', changefreq: 'daily', priority: '0.8' },
      { url: '/about', changefreq: 'weekly', priority: '0.7' },
      { url: '/contact', changefreq: 'weekly', priority: '0.7' },
      { url: '/privacy-policy', changefreq: 'monthly', priority: '0.3' },
      { url: '/terms', changefreq: 'monthly', priority: '0.3' },
      { url: '/refund-policy', changefreq: 'monthly', priority: '0.3' }
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n`;
    xml += `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;

    // Static pages
    for (const route of staticRoutes) {
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(`${BASE_URL}${route.url}`)}</loc>\n`;
      if (route.url === '/about') xml += sitemapImages([ABOUT_FOUNDER_IMAGE]);
      xml += `    <changefreq>${route.changefreq}</changefreq>\n`;
      xml += `    <priority>${route.priority}</priority>\n`;
      xml += `  </url>\n`;
    }

    // Courses
    for (const course of courses) {
      const lastmod = (course.updatedAt || new Date()).toISOString().split('T')[0];
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(`${BASE_URL}/courses/${encodeURIComponent(course.slug)}`)}</loc>\n`;
      xml += sitemapImages([course.thumbnailUrl]);
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.9</priority>\n`;
      xml += `  </url>\n`;
    }

    // Blogs
    for (const blog of blogs) {
      const lastmod = (blog.updatedAt || new Date()).toISOString().split('T')[0];
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(`${BASE_URL}/blog/${encodeURIComponent(blog.slug)}`)}</loc>\n`;
      xml += sitemapImages([blog.thumbnailUrl]);
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.8</priority>\n`;
      xml += `  </url>\n`;
    }

    // Products
    for (const prod of products) {
      const lastmod = (prod.updatedAt || new Date()).toISOString().split('T')[0];
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(`${BASE_URL}/products/${encodeURIComponent(prod.slug)}`)}</loc>\n`;
      xml += sitemapImages(prod.images);
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>weekly</changefreq>\n`;
      xml += `    <priority>0.8</priority>\n`;
      xml += `  </url>\n`;
    }

    // Offers / Campaigns
    for (const offer of offers) {
      const lastmod = (offer.updatedAt || new Date()).toISOString().split('T')[0];
      xml += `  <url>\n`;
      xml += `    <loc>${escapeXml(`${BASE_URL}/offers/${encodeURIComponent(offer.slug)}`)}</loc>\n`;
      xml += sitemapImages([offer.bannerImageUrl, offer.mobileImageUrl, ...offer.galleryImages]);
      xml += `    <lastmod>${lastmod}</lastmod>\n`;
      xml += `    <changefreq>daily</changefreq>\n`;
      xml += `    <priority>0.85</priority>\n`;
      xml += `  </url>\n`;
    }

    xml += `</urlset>\n`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=14400');
    return res.send(xml);
  } catch (err: any) {
    console.error('getSitemapXml error:', err);
    res.status(500).send('Error generating sitemap');
  }
};

/**
 * Serves canonical robots.txt with crawling rules and sitemap reference
 */
export const getRobotsTxt = (_req: Request, res: Response) => {
  const robots = `# JADMAA Varmakalai Robots Configuration
User-agent: *
Allow: /
Allow: /courses/
Allow: /blog/
Allow: /shop/
Allow: /offers/
Allow: /about
Allow: /contact

# Block private user portals, auth endpoints and cart/checkout
Disallow: /admin/
Disallow: /student/
Disallow: /instructor/
Disallow: /api/
Disallow: /reset-password
Disallow: /forgot-password
Disallow: /checkout
Disallow: /cart

Sitemap: ${BASE_URL}/sitemap.xml
`;

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.send(robots);
};

/**
 * Pre-renders rich OpenGraph & Twitter card meta tags into raw HTML
 * when social preview crawlers (WhatsApp, Facebook, Instagram DM, Twitter/X, Telegram, LinkedIn)
 * or search engines request shared pages.
 */
export const botPrerenderMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const userAgent = req.headers['user-agent'] || '';
  const isBot = BOT_USER_AGENTS.test(userAgent);

  // Only handle GET requests for web pages
  if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.includes('.')) {
    return next();
  }

  const urlPath = req.path.length > 1 ? req.path.replace(/\/+$/, '') : req.path;
  const isBlogArticle = /^\/blogs?\/[^/]+$/.test(urlPath);

  // Check backward-compatible 301 redirects for legacy percent-encoded or Tamil blog slugs
  if (urlPath.startsWith('/blog/')) {
    const rawSlug = urlPath.replace('/blog/', '').split('?')[0].trim();
    const decodedSlug = safeDecode(rawSlug).trim();

    // Check if the requested slug contains non-ASCII or percent-encoded characters
    const isLegacySlug = rawSlug.includes('%') || /[^\x00-\x7F]/.test(decodedSlug);

    if (isLegacySlug) {
      try {
        const transliterated = transliterateTamilToEnglish(decodedSlug).toLowerCase().replace(/[\s_-]+/g, '-');
        const blog = await prisma.blogPost.findFirst({
          where: {
            OR: [
              { slug: rawSlug },
              { slug: decodedSlug },
              { slug: transliterated },
              { id: rawSlug },
              // Legacy hardcoded mappings
              ...(decodedSlug.includes('சிகிச்சை') || decodedSlug.includes('sikissai') || rawSlug.includes('%E0%AE%9A%E0%AE%BF%E0%AE%9A%E0%AF%8D%E0%AE%9A%E0%AF%88')
                ? [{ slug: 'varma-sikissai-enraal-enna-alikkappatum-muraikal' }]
                : []),
              ...(decodedSlug.includes('யார்') || decodedSlug.includes('ஆசான்') || decodedSlug.includes('aasaan') || rawSlug.includes('%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D')
                ? [{ slug: 'yaar-varma-aasaan-yaar-varmaani-virivaana-vilakkam' }]
                : [])
            ]
          },
          select: { slug: true }
        });

        if (blog && blog.slug) {
          // If human browser, issue 301 redirect
          if (!isBot && blog.slug !== rawSlug && blog.slug !== decodedSlug) {
            return res.redirect(301, `/blog/${blog.slug}`);
          }
        }
      } catch (err) {
        console.warn('Legacy slug resolution error:', err);
      }
    }
  }

  // Share clients can use generic browser user agents. Render identical article metadata for everyone.
  if (!isBot && !isBlogArticle) {
    return next();
  }

  try {
    let pageTitle = urlPath === '/' ? HOME_SEO_TITLE : 'JADMAA | Traditional Martial Arts & Wellness';
    let pageDesc = urlPath === '/' ? HOME_SEO_DESCRIPTION : 'Learn authentic traditional martial arts and vital points wellness at JADMAA. Certified lineage courses & clinical healing in Thanjavur, Kumbakonam & Ariyalur.';
    let pageImage = `${BASE_URL}/images/jadmaa-hero-preview.jpg`;
    let pageImageMime = 'image/jpeg';
    let imageWidth = 1200;
    let imageHeight = 630;
    let pageCanonical = `${BASE_URL}${urlPath}`;
    let socialUrl: string | undefined;
    let pageType = 'website';
    let pageAuthor = 'JADMAA';
    let schemaJson: any = null;

    // 1. Course page: /courses/:slug
    if (urlPath.startsWith('/courses/')) {
      const slug = urlPath.replace('/courses/', '').split('?')[0].trim();
      const course = await prisma.course.findFirst({
        where: { OR: [{ slug }, { id: slug }] },
        include: { instructor: true }
      });

      if (course) {
        pageTitle = course.metaTitle || `${course.title} | JADMAA`;
        pageDesc = courseSearchDescription(course.slug, course.metaDesc, course.subtitle || course.description);
        pageImage = getAbsoluteImageUrl(course.thumbnailUrl);
        pageImageMime = getImageMimeType(pageImage);
        imageWidth = 1200;
        imageHeight = 630;
        pageCanonical = `${BASE_URL}/courses/${encodeURIComponent(course.slug)}`;
        pageType = 'article';
        schemaJson = {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: course.title,
          description: pageDesc,
          image: pageImage,
          provider: {
            '@type': 'Organization',
            name: 'JADMAA',
            sameAs: 'https://jadmaa.com'
          },
          offers: {
            '@type': 'Offer',
            price: course.price,
            priceCurrency: 'INR',
            category: course.category
          }
        };
      }
    } 
    // 2. Blog post: /blog/:slug or /blogs/:slug
    else if (isBlogArticle) {
      const rawSlug = urlPath.replace('/blogs/', '').replace('/blog/', '').split('?')[0].replace(/^\/+|\/+$/g, '').trim();
      const decodedSlug = safeDecode(rawSlug).trim();
      const transliterated = transliterateTamilToEnglish(decodedSlug).toLowerCase().replace(/[\s_-]+/g, '-');
      const unicodeSlug = generateSeoSlug(decodedSlug);

      let blog = await prisma.blogPost.findFirst({
        where: {
          published: true,
          OR: [
            { slug: rawSlug },
            { slug: decodedSlug },
            { slug: transliterated },
            ...(unicodeSlug ? [{ slug: unicodeSlug }] : []),
            { id: rawSlug },
            ...(decodedSlug.includes('வர்ம-சிகிச்சை') || rawSlug.includes('%E0%AE%B5%E0%AE%B0%E0%AF%8D%E0%AE%AE')
              ? [{ slug: 'varma-sikissai-enraal-enna-alikkappatum-muraikal' }]
              : []),
            ...(decodedSlug.includes('யார்-வர்ம') || rawSlug.includes('%E0%AE%AF%E0%AE%BE%E0%AE%B0%E0%AF%8D')
              ? [{ slug: 'yaar-varma-aasaan-yaar-varmaani-virivaana-vilakkam' }]
              : [])
          ]
        },
        include: { author: true }
      });

      if (!blog) {
        const defaultMatch = defaultBlogs.find((d: any) =>
          d.slug === rawSlug ||
          d.slug === decodedSlug ||
          d.slug === transliterated ||
          (unicodeSlug && d.slug === unicodeSlug) ||
          d.id === rawSlug
        );
        if (defaultMatch) {
          blog = {
            ...defaultMatch,
            author: { name: 'Varma Aasan Bojagarajan' },
            createdAt: new Date('2026-10-20'),
            updatedAt: new Date(defaultMatch.updatedAt || '2026-10-20T00:00:00.000Z')
          } as any;
        }
      }

      if (!blog && !isBot) return next();

      if (blog) {
        const rawAuthorName = (blog.author?.name || '').trim();
        const authorName =
          !rawAuthorName ||
          rawAuthorName === 'info@jadmaa.com' ||
          /^admin$/i.test(rawAuthorName) ||
          /bojagarajan/i.test(rawAuthorName)
            ? 'Varma Aasan Bojagarajan'
            : rawAuthorName;

        const rawDescSource = blog.metaDesc || blog.excerpt || blog.content || '';
        pageTitle = blog.metaTitle || `${blog.title} | JADMAA`;
        pageDesc = rawDescSource
          .replace(/<!--[\s\S]*?-->/g, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&amp;/gi, '&')
          .replace(/&#8217;|&#39;|&#x27;/gi, "'")
          .replace(/&quot;/gi, '"')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 160);
        const revision = blogShareRevision(blog.updatedAt);
        const absoluteJpgImageUrl = blogShareCardImage(blog.slug, revision);
        pageImage = absoluteJpgImageUrl;
        pageImageMime = 'image/jpeg';
        imageWidth = 1200;
        imageHeight = 675;
        pageCanonical = `${BASE_URL}/blog/${encodeURIComponent(blog.slug)}`;
        if (req.query?.card === revision) socialUrl = appendBlogShareRevision(pageCanonical, revision);
        pageType = 'article';
        pageAuthor = authorName;
        schemaJson = {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: blog.title,
          description: pageDesc,
          image: pageImage,
          datePublished: blog.createdAt,
          dateModified: blog.updatedAt,
          author: {
            '@type': 'Person',
            name: authorName
          },
          publisher: {
            '@type': 'Organization',
            name: 'JADMAA',
            logo: {
              '@type': 'ImageObject',
              url: `${BASE_URL}/images/logo-1.png`
            }
          }
        };
      }
    }
    // 2b. Blog Listing: /blog or /blogs
    else if (urlPath === '/blog' || urlPath === '/blogs') {
      pageTitle = 'Blog & Educational Guides | JADMAA';
      pageTitle = BLOG_TITLE;
      pageDesc = BLOG_DESCRIPTION;
      pageCanonical = `${BASE_URL}/blog`;
      pageType = 'website';
    }
    // 2c. About Page: /about
    else if (urlPath === '/about') {
      pageTitle = ABOUT_TITLE;
      pageDesc = ABOUT_DESCRIPTION;
      pageImage = getAbsoluteImageUrl(ABOUT_FOUNDER_IMAGE);
      pageImageMime = getImageMimeType(pageImage);
      imageWidth = ABOUT_FOUNDER_IMAGE_WIDTH;
      imageHeight = ABOUT_FOUNDER_IMAGE_HEIGHT;
      pageCanonical = `${BASE_URL}/about`;
      pageType = 'profile';
      schemaJson = {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: pageTitle,
        description: pageDesc,
        url: pageCanonical,
        primaryImageOfPage: { '@type': 'ImageObject', contentUrl: pageImage },
        mainEntity: [
          {
            '@type': 'Person',
            name: FOUNDER_EN,
            alternateName: FOUNDER_TA,
            jobTitle: 'Founder & Chief Instructor, JADMAA Varmakalai',
            image: pageImage,
          },
          {
            '@type': 'Person',
            name: MENTOR_TA,
            jobTitle: 'Grandmaster & Lineage Mentor, Varmakalai',
          },
        ],
      };
    }
    // 2d. Courses Catalog: /courses
    else if (urlPath === '/courses') {
      pageTitle = COURSES_TITLE;
      pageDesc = COURSES_DESCRIPTION;
      pageCanonical = `${BASE_URL}/courses`;
      pageType = 'website';
    }
    // 2e. Products / Store Catalog: /products or /shop
    else if (urlPath === '/products' || urlPath === '/shop') {
      pageTitle = SHOP_TITLE;
      pageDesc = SHOP_DESCRIPTION;
      pageCanonical = `${BASE_URL}/products`;
      pageType = 'website';
    }
    else if (urlPath === '/contact') {
      pageTitle = CONTACT_TITLE;
      pageDesc = CONTACT_DESCRIPTION;
    }
    // 3. Campaign Offer: /offers/:slug
    else if (urlPath.startsWith('/offers/')) {
      const slug = urlPath.replace('/offers/', '').split('?')[0].trim();
      const offer = await prisma.courseOffer.findFirst({
        where: { slug }
      });

      if (offer) {
        pageTitle = offer.metaTitle || `${offer.title} | Special Campaign Offer — JADMAA`;
        pageDesc = offer.metaDesc || offer.shortDescription || offer.description.slice(0, 160).trim();
        pageImage = getAbsoluteImageUrl(offer.bannerImageUrl);
        pageImageMime = getImageMimeType(pageImage);
        imageWidth = 1200;
        imageHeight = 630;
        pageCanonical = `${BASE_URL}/offers/${encodeURIComponent(offer.slug)}`;
        pageType = 'website';
      }
    }
    // 4. Products: /shop/product/:slug or /products/:slug
    else if (urlPath.startsWith('/shop/product/') || urlPath.startsWith('/products/')) {
      const slug = urlPath.replace('/shop/product/', '').replace('/products/', '').split('?')[0].trim();
      const product = await prisma.product.findFirst({
        where: { isActive: true, OR: [{ slug }, { id: slug }] }
      });

      if (product) {
        pageTitle = product.metaTitle || `${product.name} | JADMAA Store`;
        pageDesc = productSearchDescription(product.slug, product.metaDesc, product.description) || SHOP_DESCRIPTION;
        const firstImg = product.images && product.images.length > 0 ? product.images[0] : null;
        pageImage = getAbsoluteImageUrl(firstImg);
        pageImageMime = getImageMimeType(pageImage);
        imageWidth = 1200;
        imageHeight = 630;
        pageCanonical = `${BASE_URL}/products/${encodeURIComponent(product.slug)}`;
        pageType = 'product';
        const images = publicImageUrls(product.images);
        if (images.length) {
          schemaJson = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: pageDesc,
            image: images,
            sku: product.sku,
            url: pageCanonical,
            ...(isExternalProduct(product) ? {} : {
              offers: {
                '@type': 'Offer',
                url: pageCanonical,
                price: product.price,
                priceCurrency: 'INR',
                availability: product.isDigital || product.stockQuantity > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
              }
            })
          };
        }
      }
    }

    pageTitle = uniqueBrandTitle(pageTitle);

    // Build OpenGraph & Twitter Card tags according to exact social platform specs
    // Ordered specifically for WhatsApp / Meta crawlers to parse large preview banners instantly
    const metaTags = `
    <title>${escapeXml(pageTitle)}</title>
    <meta name="description" content="${escapeXml(pageDesc)}" />
    <meta name="author" content="${escapeXml(pageAuthor)}" />
    <meta property="og:site_name" content="JADMAA" />
    <meta property="og:type" content="${pageType}" />
    <meta property="og:url" content="${escapeXml(socialUrl || pageCanonical)}" />
    <meta property="og:title" content="${escapeXml(pageTitle)}" />
    <meta property="og:description" content="${escapeXml(pageDesc)}" />
    <meta property="og:image" content="${escapeXml(pageImage)}" />
    <meta property="og:image:secure_url" content="${escapeXml(pageImage)}" />
    <meta property="og:image:type" content="${pageImageMime}" />
    <meta property="og:image:width" content="${imageWidth}" />
    <meta property="og:image:height" content="${imageHeight}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@Jadmaavarmakalai" />
    <meta name="twitter:title" content="${escapeXml(pageTitle)}" />
    <meta name="twitter:description" content="${escapeXml(pageDesc)}" />
    <meta name="twitter:image" content="${escapeXml(pageImage)}" />
    <link rel="canonical" href="${escapeXml(pageCanonical)}" />
    ${schemaJson ? `<script type="application/ld+json">${JSON.stringify(schemaJson).replace(/</g, '\\u003c')}</script>` : ''}
    `.replace(/<meta |<link /g, tag => `${tag}data-jadmaa-seo-fallback `);

    // Bluehost serves assets directly from its active frontend directory, not
    // the backend's build directory. Use the same build's HTML for deep links.
    const htmlPath = resolveFrontendIndex();
    let html = '';
    if (htmlPath) {
      html = fs.readFileSync(htmlPath, 'utf8');
      // Strip default generic tags from index.html template so social scrapers don't see conflicts
      html = html
        .replace(/<title>[\s\S]*?<\/title>/gi, '')
        .replace(/<meta\s+[^>]*?(?:name|property)=["'](?:og:[^"']+|twitter:[^"']+|description|author|keywords)["'][^>]*\/?>/gi, '')
        .replace(/<link\s+[^>]*?rel=["']canonical["'][^>]*\/?>/gi, '');
      html = html.replace(/<head>/i, `<head>\n${metaTags}\n`);
    } else {
      // Fallback HTML shell when static files aren't on serverless disk
      html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />${metaTags}</head><body><div id="root"></div></body></html>`;
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', isBlogArticle ? 'no-cache, must-revalidate' : 'public, max-age=300, s-maxage=3600');
    return res.send(html);
  } catch (err) {
    console.warn('botPrerenderMiddleware error:', err);
    return next();
  }
};
