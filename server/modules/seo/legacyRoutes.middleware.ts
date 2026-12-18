import type { RequestHandler } from 'express';
import { canonicalCoursePath, classifyLegacyRoute } from '../../../src/lib/legacyRoutes.js';

function pageHtml(title: string, message: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title} | JADMAA</title></head>
<body><main><h1>${title}</h1><p>${message}</p><a href="/courses">Browse current courses</a></main></body></html>`;
}

export function createLegacyRouteMiddleware(isExactPublishedCourse: (slug: string) => Promise<boolean>): RequestHandler {
  return async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const match = classifyLegacyRoute(req.path);
    if (!match) return next();
    if (match.kind === 'gone') {
      return res.status(410).type('html').send(pageHtml('Page removed', 'This page is no longer available.'));
    }
    if (match.kind === 'lookup-course') {
      try {
        if (await isExactPublishedCourse(match.slug)) {
          // Do not forward obsolete checkout, preview or other WordPress query params.
          res.setHeader('Cache-Control', 'public, max-age=300');
          return res.redirect(301, canonicalCoursePath(match.slug));
        }
      } catch {
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Retry-After', '60');
        return res.status(503).type('html').send(pageHtml('Course lookup unavailable', 'Please try again shortly.'));
      }
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(404).type('html').send(pageHtml('Page not found', 'No matching published course was found.'));
  };
}
