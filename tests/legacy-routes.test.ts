import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { classifyLegacyRoute } from '../src/lib/legacyRoutes';
import { createLegacyRouteMiddleware } from '../server/modules/seo/legacyRoutes.middleware';

test('SPA and HTTP share explicit legacy path classification', () => {
  assert.deepEqual(classifyLegacyRoute('/faq/'), { kind: 'gone' });
  assert.deepEqual(classifyLegacyRoute('/careers'), { kind: 'gone' });
  assert.deepEqual(classifyLegacyRoute('/online-course/not-verified/'), { kind: 'not-found' });
  assert.deepEqual(classifyLegacyRoute('/online-course/1-basic-varmakalai-training/'),
    { kind: 'lookup-course', slug: '1-basic-varmakalai-training' });
  assert.equal(classifyLegacyRoute('/courses/1-basic-varmakalai-training'), null);
});

test('legacy requests resolve before the SPA and only exact live matches permanently redirect', async t => {
  const calls: string[] = [];
  const app = express();
  app.use(createLegacyRouteMiddleware(async slug => {
    calls.push(slug);
    if (slug === '2-intermediate-varmakalai-training') throw new Error('Fixture: DB unavailable');
    return slug === '1-basic-varmakalai-training';
  }));
  app.use((_req, res) => { res.send('SPA shell'); });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve,reject) => server.close(err => err ? reject(err) : resolve())));
  await new Promise<void>(resolve => server.once('listening', () => resolve()));
  const host = 'http://127.0.0.1:' + (server.address() as { port: number }).port;
  const check = (path: string, options?: RequestInit) => fetch(host + path, { redirect:'manual', ...options });

  for (const retired of ['/faq/', '/careers', '/careers/?utm_source=old']) {
    const result = await check(retired);
    assert.equal(result.status, 410);
    assert.match(await result.text(), /Page removed/);
  }
  assert.equal((await check('/faq', { method: 'HEAD' })).status, 410);

  const equivalent = await check('/online-course/1-basic-varmakalai-training/?preview=true');
  assert.equal(equivalent.status, 301);
  assert.equal(equivalent.headers.get('Location'), '/courses/1-basic-varmakalai-training');
  const unavailable = await check('/online-course/4-kids-self-defence-training/');
  assert.equal(unavailable.status, 404);
  assert.match(await unavailable.text(), /No matching published course/);
  assert.equal((await check('/online-course/not-verified/')).status, 404);
  assert.equal((await check('/online-course/2-intermediate-varmakalai-training/')).status, 503);
  assert.equal(await (await check('/about')).text(), 'SPA shell');
  assert.deepEqual(calls, [
    '1-basic-varmakalai-training', '4-kids-self-defence-training', '2-intermediate-varmakalai-training',
  ]);
});
