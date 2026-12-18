import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request, Response } from 'express';
const prisma = {
  course: { async findMany() { return []; } },
  blogPost: { async findMany() { return []; } },
  product: { async findMany() { return []; }, async findFirst() { return null; } },
  courseOffer: { async findMany() { return []; } },
};
const globals = globalThis as typeof globalThis & { prisma?: unknown };
const previousPrisma = globals.prisma;
globals.prisma = prisma;
const { botPrerenderMiddleware, getSitemapXml } = await import('../server/modules/seo/seo.controller.js');
globals.prisma = previousPrisma;


function captureResponse() {
  const result = { body: '', status: 200 };
  const response = {
    setHeader() {},
    send(body: string) { result.body = body; return this; },
    status(status: number) { result.status = status; return this; }
  } as unknown as Response;
  return { result, response };
}

test('sitemap includes canonical detail URLs and public image URLs only', async (t) => {
  const date = new Date('2026-12-18');
  t.mock.method(prisma.course, 'findMany', async () => [{ slug: 'basic-course', updatedAt: date, thumbnailUrl: '/images/course.webp' }]);
  t.mock.method(prisma.blogPost, 'findMany', async () => [{ slug: 'வர்மக்கலை', updatedAt: date, thumbnailUrl: '/images/blog.webp' }]);
  t.mock.method(prisma.product, 'findMany', async () => [{
    slug: 'rare-books', updatedAt: date, images: [
      '/uploads/cover.webp?width=400&v=2', '/uploads/cover.webp?width=400&v=2#ignored',
      '/api/v1/private.jpg', 'data:image/png;base64,abc', 'javascript:ignored', 'https://cdn.example.test/cover.png'
    ]
  }]);
  t.mock.method(prisma.courseOffer, 'findMany', async () => []);
  const { result, response } = captureResponse();
  await getSitemapXml({} as Request, response);
  assert.equal(result.status, 200);
  assert.match(result.body, /\/products\/rare-books<\/loc>/);
  assert.match(result.body, /\/courses\/basic-course<\/loc>/);
  assert.ok(result.body.includes(`/blog/${encodeURIComponent('வர்மக்கலை')}<\/loc>`));
  assert.match(result.body, /<image:loc>[^<]*\/uploads\/cover\.webp\?width=400&amp;v=2<\/image:loc>/);
  assert.equal(result.body.match(/uploads\/cover\.webp/g)?.length, 1);
  assert.match(result.body, /<image:loc>https:\/\/cdn\.example\.test\/cover\.png<\/image:loc>/);
  assert.doesNotMatch(result.body, /shop\/product|\/faq<\/loc>|\/careers<\/loc>|private\.jpg|base64|javascript:/);
});

test('crawler HTML points to the exact product and declares verified local offer data', async (t) => {
  t.mock.method(prisma.product, 'findFirst', async ({ where }: { where: { isActive: boolean } }) => {
    assert.equal(where.isActive, true);
    return { slug: 'rare-books', name: 'Rare Siddhar Books', description: 'Published product', images: ['/images/book.webp'], price: 249, sku: 'BOOK', stockQuantity: 3, productType: 'PHYSICAL' };
  });
  const { result, response } = captureResponse();
  await botPrerenderMiddleware({
    path: '/products/rare-books',
    method: 'GET',
    headers: { 'user-agent': 'Googlebot' }
  } as unknown as Request, response, () => assert.fail('Expected product HTML'));
  assert.match(result.body, /<title>Rare Siddhar Books \| JADMAA Store<\/title>/);
  assert.match(result.body, /<link[^>]*rel="canonical" href="[^"]*\/products\/rare-books"/);
  assert.match(result.body, /"@type":"Product"/);
  assert.match(result.body, /"price":249,"priceCurrency":"INR"/);
});

test('About search metadata uses the portrait of both instructors and Tamil name', async () => {
  const { result, response } = captureResponse();
  await botPrerenderMiddleware({
    path: '/about', method: 'GET', headers: { 'user-agent': 'Googlebot' },
  } as unknown as Request, response, () => assert.fail('Expected About HTML'));
  assert.match(result.body, /வர்மா ஆசான் போஜகராஜன்/);
  assert.match(result.body, /தலைமை ஆசான் ஆர்\. ராஜேந்திரன்/);
  assert.match(result.body, /property="og:image" content="[^"]*\/images\/varma-aasan-bojagarajan-thalaimai-aasan-r-rajendran\.webp"/);
  assert.match(result.body, /"primaryImageOfPage".*\/images\/varma-aasan-bojagarajan-thalaimai-aasan-r-rajendran\.webp/);
});

test('a new course gets a unique title-based URL and appears on publication, not as a draft', async (t) => {
  const { generateSeoSlug, getUniqueSlug } = await import('../server/utils/slugify.js');
  const base = generateSeoSlug('Foundations of Varmakalai', { intentKeywords: ['varmakalai', 'course'] });
  const slug = await getUniqueSlug({ findFirst: async ({ where }) => where.slug === base ? { id: 'first' } : null }, base);
  assert.equal(slug, `${base}-1`);
  const rows = [
    { slug: base, status: 'PUBLISHED', updatedAt: new Date(), thumbnailUrl: null },
    { slug, status: 'DRAFT', updatedAt: new Date(), thumbnailUrl: '/images/course.webp' },
  ];
  t.mock.method(prisma.course, 'findMany', async ({ where }: { where: { status: string } }) => {
    assert.equal(where.status, 'PUBLISHED');
    return rows.filter(row => row.status === where.status);
  });
  const draft = captureResponse();
  await getSitemapXml({} as Request, draft.response);
  assert.equal(draft.result.body.includes(`/courses/${slug}<`), false);
  rows[1].status = 'PUBLISHED';
  const published = captureResponse();
  await getSitemapXml({} as Request, published.response);
  assert.ok(published.result.body.includes(`/courses/${slug}<`));
});

test('Home search and share metadata consistently use Varma Therapy wording', async () => {
  const { result, response } = captureResponse();
  await botPrerenderMiddleware({
    path: '/', method: 'GET', headers: { 'user-agent': 'Googlebot' },
  } as unknown as Request, response, () => assert.fail('Expected Home HTML'));
  assert.match(result.body, /<title>[^<]*Martial Arts &amp; Varma Therapy<\/title>/);
  assert.match(result.body, /name="description" content="[^"]*Varma vital points therapy/);
  assert.match(result.body, /property="og:description" content="[^"]*Varma vital points therapy/);
});
