import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveFrontendIndex } from '../server/modules/seo/frontendIndex.js';
import { appendBlogShareRevision, blogShareRevision, blogShareCardImage } from '../src/lib/blogShareCard.js';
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
  const fixture = mkdtempSync(join(tmpdir(), 'blog-preview-build-'));
  const live = join(fixture, 'index.html');
  writeFileSync(live, '<html><head><title>Default</title><meta property="og:image" content="logo.png"></head><body><div id="root"></div><script src="/assets/current-release.js"></script><link rel="stylesheet" href="/assets/current-release.css"></body></html>');
  const previousIndex = process.env.JADMAA_FRONTEND_INDEX;
  process.env.JADMAA_FRONTEND_INDEX = live;
  context.after(() => {
    if (previousIndex === undefined) delete process.env.JADMAA_FRONTEND_INDEX;
    else process.env.JADMAA_FRONTEND_INDEX = previousIndex;
    rmSync(fixture, { recursive: true, force: true });
  });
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
  const revision = blogShareRevision(blog.updatedAt);
  const canonical = `https://jadmaa.com/blog/${slug}`;
  for (const agent of ['Mozilla/5.0', 'WhatsApp/2.26.24', 'facebookexternalhit/1.1', '']) {
    for (const section of ['blog', 'blogs']) {
      const { result, response, next } = capture();
      await botPrerenderMiddleware({ path: `/${section}/${slug}`, method: 'GET', query: { card: revision }, headers: { 'user-agent': agent } } as Request, response, next);
      assert.equal(result.next, false);
      assert.equal(result.status, 200);
      const html = String(result.body);
      assert.equal(result.headers['cache-control'], 'no-cache, must-revalidate');
      assert.match(html, /src="\/assets\/current-release.js"/);
      assert.match(html, /href="\/assets\/current-release.css"/);
      const tags = [...html.matchAll(/property="og:image" content="([^"]+)"/g)];
      assert.equal(tags.length, 1);
      assert.equal(tags[0][1], blogShareCardImage(slug, revision));
      assert.ok(html.includes(`property="og:url" content="${appendBlogShareRevision(canonical, revision)}"`));
      assert.ok(html.includes(`rel="canonical" href="${canonical}"`));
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

test('generated preview revisions are stable and change when the article is edited', () => {
  const before = blogShareRevision('2026-12-01T00:00:00Z');
  assert.equal(before, blogShareRevision(new Date('2026-12-01T00:00:00Z')));
  assert.notEqual(before, blogShareRevision('2026-12-02T00:00:00Z'));
});

test('live frontend HTML takes priority over a stale backend build', (context) => {
  const fixture = mkdtempSync(join(tmpdir(), 'published-build-'));
  context.after(() => rmSync(fixture, { recursive: true, force: true }));
  mkdirSync(join(fixture, 'dist'));
  writeFileSync(join(fixture, 'dist/index.html'), 'stale');
  const live = join(fixture, 'live.html');
  writeFileSync(live, 'current');
  assert.equal(resolveFrontendIndex(fixture, live), live);
  assert.equal(resolveFrontendIndex(fixture, join(fixture, 'missing.html')), join(fixture, 'dist/index.html'));
});
