import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import sharp from 'sharp';

test('every client sees the same article metadata and the split card is a public JPEG', async (context) => {
  const slug = 'test-blog-card-preview';
  const thumbnail = await sharp({ create: { width: 40, height: 40, channels: 3, background: '#2361a1' } }).png().toBuffer();
  const blog = {
    id: 'test-only', slug, title: 'வர்ம அபியாசம்', content: '<p>Preview excerpt</p>',
    metaDesc: 'Preview excerpt', thumbnailUrl: 'data:image/png;base64,' + thumbnail.toString('base64'),
    author: { name: 'JADMAA' }, createdAt: new Date('2026-12-01'), updatedAt: new Date(),
  };
  const globals = globalThis as unknown as { prisma?: unknown };
  const previousPrisma = globals.prisma;
  context.after(() => { globals.prisma = previousPrisma; });
  globals.prisma = { blogPost: { findFirst: async (query: { where: { published: boolean } }) => {
    assert.equal(query.where.published, true);
    return blog;
  } } };
  const { botPrerenderMiddleware } = await import('../server/modules/seo/seo.controller.js');
  const { getBlogOgImage } = await import('../server/modules/blog/blog.controller.js');
  function capture() {
    const headers: Record<string, unknown> = {};
    const result = { headers, body: null as unknown, status: 200, next: false };
    const response = {
      setHeader: (key: string, value: string) => { headers[key.toLowerCase()] = value; },
      status: (code: number) => { result.status = code; return response; },
      send: (body: unknown) => { result.body = body; },
    };
    return { result, response: response as unknown as Response, next: () => { result.next = true; } };
  }
  const images = [];
  for (const agent of ['Mozilla/5.0', 'WhatsApp/2.26.24', 'facebookexternalhit/1.1', '']) {
    for (const section of ['blog', 'blogs']) {
      const { result, response, next } = capture();
      await botPrerenderMiddleware({ path: `/${section}/${slug}`, method: 'GET', headers: { 'user-agent': agent } } as Request, response, next);
      assert.equal(result.next, false);
      assert.equal(result.status, 200);
      const html = String(result.body);
      const tags = [...html.matchAll(/property="og:image" content="([^"]+)"/g)];
      assert.equal(tags.length, 1);
      assert.equal(tags[0][1], `https://jadmaa.com/api/blog/${slug}/og-image.jpg`);
      assert.match(html, /property="og:type" content="article"/);
      assert.match(html, /வர்ம அபியாசம்/);
      images.push(tags[0][1]);
    }
  }
  const { result, response } = capture();
  await getBlogOgImage({ params: { slug }, path: new URL(images[0]).pathname, query: {} } as unknown as Request, response);
  assert.equal(result.status, 200);
  assert.equal(result.headers['content-type'], 'image/jpeg');
  assert.ok(Buffer.isBuffer(result.body));
  const img = sharp(result.body);
  const meta = await img.metadata();
  assert.deepEqual([meta.width, meta.height, meta.format], [1200, 675, 'jpeg']);
  const left = await img.clone().extract({ left: 50, top: 200, width: 1, height: 1 }).raw().toBuffer();
  const right = await img.clone().extract({ left: 1150, top: 300, width: 1, height: 1 }).raw().toBuffer();
  assert.ok(left[2] > left[0] + 60, 'thumbnail occupies the left half');
  assert.ok(right.every(value => value > 245), 'right half uses white template');
});
