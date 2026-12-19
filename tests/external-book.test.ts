import assert from 'node:assert/strict';
import test from 'node:test';
import { externalBookPurchase, externalPurchaseUrl, isExternalProduct } from '../src/lib/externalProduct.js';
import { generateSeoSlug } from "../src/lib/seo/slug.js";
import { productPlainText, productSearchDescription } from '../src/lib/seo/catalogMetadata.js';

test('Amazon books use their stored HTTPS link, including the short Amazon domain', () => {
  const product = { productType: 'DIGITAL_EXTERNAL', externalUrl: 'https://a.co/d/example', ctaLabel: 'Old CTA' };
  assert.equal(isExternalProduct(product), true);
  assert.deepEqual(externalBookPurchase(product), {
    href: product.externalUrl, amazon: true, seller: 'Amazon', label: 'Buy Book on Amazon',
  });
  assert.equal(isExternalProduct({ productType: 'DIGITAL_DIRECT' }), false);
  assert.equal(isExternalProduct({ externalUrl: 'https://www.amazon.in/dp/example' }), true);
  assert.equal(externalBookPurchase({ externalUrl: 'https://seller.example/books/example' }).amazon, false);
  assert.equal(externalPurchaseUrl('not a link'), null);
  assert.equal(externalPurchaseUrl('http://seller.example/book'), null);
});

test('card copy and automatically generated product metadata strip formatting before truncating', () => {
  const description = '<span style="color: red">வர்மக்கலை: ஓர் ஆசானின் பார்வை</span><br><strong>Tamil Kindle edition.</strong>';
  const badImportedMeta = '<span style="color: rgb(15, 17, 17); font-weight: 700">வர்மக்கலை</span><br';
  assert.equal(productPlainText(description), 'வர்மக்கலை: ஓர் ஆசானின் பார்வை Tamil Kindle edition.');
  assert.equal(productPlainText(badImportedMeta), 'வர்மக்கலை');
  assert.equal(productSearchDescription('book', badImportedMeta, description), productPlainText(description));
  assert.equal(productSearchDescription('book', 'Handwritten summary', description), 'Handwritten summary');
  const long = productSearchDescription('book', null, '<p>' + 'Readable summary for the reader. '.repeat(9) + '</p>');
  assert.ok(long.length <= 160);
  assert.ok(!long.includes('<'));
});

test('Tamil book title produces a readable slug without fetching from Amazon', () => {
  assert.match(generateSeoSlug('வர்மக்கலை: ஓர் ஆசானின் பார்வை'), /^varmakkalai-[a-z0-9-]+$/);
});
