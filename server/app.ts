import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { validateSecurityConfiguration } from './config/security.js';

// Validate cryptographic secrets upon application initialization
validateSecurityConfiguration();

import authRoutes from './modules/auth/auth.routes.js';
import courseRoutes from './modules/courses/course.routes.js';
import paymentRoutes from './modules/payments/payment.routes.js';
import enrollmentRoutes from './modules/enrollments/enrollment.routes.js';
import progressRoutes from './modules/progress/progress.routes.js';
import blogRoutes from './modules/blog/blog.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';
import dbRoutes from './modules/admin/db.routes.js';
import reviewsRoutes from './modules/reviews/reviews.routes.js';
import uploadRoutes from './modules/upload/upload.routes.js';
import instructorRoutes from './modules/instructor/instructor.routes.js';
import productRoutes from './modules/products/product.routes.js';
import orderRoutes from './modules/orders/order.routes.js';
import offerRoutes, { adminRouter as offerAdminRoutes } from './modules/offers/offer.routes.js';
import certificateRoutes from './modules/certificates/certificate.routes.js';
import { getSitemapXml, getRobotsTxt, botPrerenderMiddleware } from './modules/seo/seo.controller.js';
import { createLegacyRouteMiddleware } from './modules/seo/legacyRoutes.middleware.js';
import { getOptimizedImage, getBlogOgImage } from './modules/blog/blog.controller.js';
import { initCourseAvailability } from './services/courseAvailability.service.js';
import path from 'path';
import fs from 'fs';

// Warm course availability cache from DB
initCourseAvailability().catch(() => {});

const app = express();
app.disable('x-powered-by');

app.set('trust proxy', 1);
app.use(express.json({
  limit: '20mb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf?.toString();
  }
}));
app.use(express.urlencoded({ limit: '20mb', extended: true }));
app.use(cookieParser());

const ALLOWED_ORIGINS = [
  'https://jadmaa.com',
  'https://www.jadmaa.com',
  ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:5000', 'http://127.0.0.1:5000', 'http://localhost:5173', 'http://localhost:3000'] : []),
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(helmet({
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: { maxAge: 31536000, includeSubDomains: true },
  noSniff: true,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.youtube.com', 'https://s.ytimg.com', 'https://checkout.razorpay.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
      frameSrc: ["'self'", 'https://www.youtube.com', 'https://www.youtube-nocookie.com', 'https://api.razorpay.com'],
      connectSrc: ["'self'", 'https://jadmaa.com', 'https://www.jadmaa.com', 'https://api.razorpay.com', 'https://www.youtube.com'],
    },
  },
}));

app.get(['/api/health', '/api/v1/health'], (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

import { prisma } from './db.js';
import { getCachedPublicSettings, setCachedPublicSettings } from './services/settingsCache.service.js';

// Explicit allowlist of approved public setting keys and prefixes for frontend CMS & display
const APPROVED_PUBLIC_SETTING_PREFIXES = [
  'site.',
  'home.',
  'about.',
  'shop.',
  'contact.',
  'courses.',
  'legal.',
];

const APPROVED_PUBLIC_SETTING_EXACT = [
  'offer_popup_enabled',
  'offer_popup_delay_seconds',
  'unavailable_course_ids',
];

app.get('/api/v1/settings', async (req, res) => {
  try {
    // Always fetch latest CMS state on page load; in-memory cache makes this <1ms while guaranteeing immediate updates after admin edits
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    const cached = getCachedPublicSettings();
    if (cached) {
      return res.json({ success: true, data: cached });
    }

    // Security Hardening: Never expose internal configs, credentials, or instructor applications (PII)
    const settings = await prisma.systemSetting.findMany({
      where: {
        OR: [
          ...APPROVED_PUBLIC_SETTING_PREFIXES.map((prefix) => ({ key: { startsWith: prefix } })),
          { key: { in: APPROVED_PUBLIC_SETTING_EXACT } },
        ],
      },
      select: {
        id: true,
        key: true,
        value: true,
        description: true,
        updatedAt: true,
      },
    });

    const cleanPublicCmsValue = (key: string, val: string): string => {
      if (!val || typeof val !== 'string') return val;
      const isPlain =
        key !== 'shop.hero.title' &&
        !key.startsWith('legal.') &&
        !key.endsWith('.image') &&
        !key.endsWith('.logo') &&
        !key.endsWith('.link') &&
        !key.endsWith('.visible') &&
        !key.endsWith('.enabled') &&
        !key.includes('.social.') &&
        (key.startsWith('home.') ||
          key.startsWith('about.') ||
          key.startsWith('courses.') ||
          key.startsWith('contact.') ||
          key.startsWith('site.header.') ||
          key.startsWith('site.footer.'));
      if (!isPlain) return val;
      const isMultiline = key.includes('subtitle') || key.includes('description') || key.includes('disclaimer') || key.includes('intro.p');
      return val
        .replace(/<br\s*\/?>/gi, isMultiline ? '\n' : ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\u00A0/g, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#8217;|&#39;|&#x27;/gi, "'")
        .replace(/[ \t]+/g, ' ')
        .trim();
    };

    const mappedSettings = settings.map((s) => {
      const cleanedVal = cleanPublicCmsValue(s.key, s.value);
      if (s.key === 'home.hero.cta2' && (cleanedVal === 'Book Demo Class' || !cleanedVal)) {
        return { ...s, value: 'Book Demo' };
      }
      if (s.key === 'home.about.title' && cleanedVal === 'Ancient Power. Modern Training.') {
        return { ...s, value: 'About JADMAA Varmakalai' };
      }
      return cleanedVal !== s.value ? { ...s, value: cleanedVal } : s;
    });

    setCachedPublicSettings(mappedSettings);
    res.json({ success: true, data: mappedSettings });
  } catch (err: any) {
    console.error('[Settings] Error fetching settings:', err);
    if (settingsCache) {
      return res.json({ success: true, data: settingsCache });
    }
    res.status(500).json({ success: false, error: { message: 'Server error' } });
  }
});

const uploadsDirectory = process.env.UPLOADS_DIR && fs.existsSync(process.env.UPLOADS_DIR)
  ? process.env.UPLOADS_DIR
  : fs.existsSync('/opt/jadmaa/uploads')
    ? '/opt/jadmaa/uploads'
    : path.join(process.cwd(), 'public', 'uploads');

app.use('/uploads', express.static(uploadsDirectory, {
  maxAge: '30d',
  setHeaders: (res, filePath) => {
    if (/\.(webp|avif|png|jpe?g|svg)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
    }
  }
}));

app.use('/images', express.static(path.join(process.cwd(), 'public', 'images'), {
  maxAge: '30d',
  setHeaders: (res, filePath) => {
    if (filePath.includes('optimized') || filePath.includes('blog')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (/\.(webp|avif|png|jpe?g|svg)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
    }
  }
}));

// SEO: Dynamic sitemap.xml & robots.txt
app.get('/sitemap.xml', getSitemapXml);
app.get('/robots.txt', getRobotsTxt);

// Retired and legacy URLs must resolve before bot rendering or the SPA shell.
app.use(createLegacyRouteMiddleware(async slug => Boolean(await prisma.course.findFirst({
  where: { slug, status: 'PUBLISHED' },
  select: { slug: true },
}))));

// Bot Pre-render Middleware for Social & Search Crawlers
app.use(botPrerenderMiddleware);

// Global high-performance image optimization endpoint
app.get('/api/v1/optimized-image', getOptimizedImage);

// Dynamic 16:9 Social Share / OpenGraph preview image for blog posts
app.get('/api/blog/:slug/og-image.jpg', getBlogOgImage);
app.get('/api/blog/:slug/og-image.png', getBlogOgImage);
app.get('/api/blog/:slug/og-image', getBlogOgImage);
app.get('/api/v1/blogs/:slug/og-image.jpg', getBlogOgImage);
app.get('/api/v1/blogs/:slug/og-image.png', getBlogOgImage);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/courses', courseRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/enrollments', enrollmentRoutes);
app.use('/api/v1/me', progressRoutes);
app.use('/api/v1/blogs', blogRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/db-admin', dbRoutes);
app.use('/api/v1/reviews', reviewsRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/instructor', instructorRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/offers', offerRoutes);
app.use('/api/v1/admin/offers', offerAdminRoutes);
app.use('/api/v1/certificates', certificateRoutes);

// Fallback handler for non-API routes (SPA index.html)
// Only in production / serverless environments (in local dev, Vite middlewares handle SPA and modules)
if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.includes('.')) return next();
    const distHtml = path.resolve(process.cwd(), 'dist', 'index.html');
    const vpsHtml = '/var/www/jadmaa/frontend/index.html';
    const rootHtml = path.resolve(process.cwd(), 'index.html');
    const htmlPath = fs.existsSync(distHtml) ? distHtml : fs.existsSync(vpsHtml) ? vpsHtml : rootHtml;
    if (fs.existsSync(htmlPath)) {
      return res.sendFile(htmlPath);
    }
    return res.status(404).send('Page not found');
  });
}

export default app;
