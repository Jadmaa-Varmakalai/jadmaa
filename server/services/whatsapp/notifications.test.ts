import assert from 'node:assert/strict';
import test from 'node:test';
import { createWhatsAppNotifier, type WhatsAppNotice, type WhatsAppProvider } from './notifications.js';

const promotion: WhatsAppNotice = {
  to: '+919876543210', reference: 'test-student', event: 'customer.promotion', values: { offer: 'Example' },
};
const promotionalTemplate = { category: 'marketing', id: 'promo', language: 'en', status: 'approved' } as const;
const otpTemplate = { category: 'authentication', id: 'otp', language: 'en', status: 'approved' } as const;
function fixture() {
  const calls: Parameters<WhatsAppProvider['sendTemplate']>[0][] = [];
  const provider: WhatsAppProvider = {
    name: 'fake-agency',
    sendTemplate: async sent => { calls.push(sent); return { accepted: true }; },
  };
  const config = { enabled: 'true', providerName: provider.name, provider,
    templates: { 'customer.promotion': promotionalTemplate, 'customer.authentication-otp': otpTemplate } };
  return { calls, config };
}

test('missing feature flag or wrong provider never calls the adapter', async () => {
  const { calls, config } = fixture();
  assert.deepEqual(await createWhatsAppNotifier({ ...config, enabled: undefined })(promotion),
    { status: 'skipped', reason: 'disabled' });
  assert.deepEqual(await createWhatsAppNotifier({ ...config, providerName: 'different' })(promotion),
    { status: 'skipped', reason: 'provider-unconfigured' });
  assert.equal(calls.length, 0);
});

test('promotion requires latest affirmative marketing opt-in and honors opt-out', async () => {
  const { calls, config } = fixture();
  const consent = { utilityOptIn: true, marketingOptIn: false, optedOut: false };
  const send = createWhatsAppNotifier({ ...config, loadLatestConsent: async () => consent });
  assert.deepEqual(await send(promotion), { status: 'skipped', reason: 'consent-required' });
  assert.equal(calls.length, 0);
  consent.marketingOptIn = true;
  assert.deepEqual(await send(promotion), { status: 'accepted' });
  consent.optedOut = true;
  assert.deepEqual(await send(promotion), { status: 'skipped', reason: 'opted-out' });
  assert.equal(calls.length, 1);
});

test('OTP requires an explicit WhatsApp request and approved authentication template', async () => {
  const { calls, config } = fixture();
  const notice: WhatsAppNotice = {
    to: promotion.to, reference: promotion.reference, event: 'customer.authentication-otp',
    otp: '123456', requestedViaWhatsApp: false,
  };
  const send = createWhatsAppNotifier(config);
  assert.deepEqual(await send(notice), { status: 'skipped', reason: 'otp-request-required' });
  const pending = createWhatsAppNotifier({ ...config, templates: {
    'customer.authentication-otp': { ...otpTemplate, status: 'pending' },
  } });
  assert.deepEqual(await pending({ ...notice, requestedViaWhatsApp: true }),
    { status: 'skipped', reason: 'template-unavailable' });
  assert.equal(calls.length, 0);
  assert.deepEqual(await send({ ...notice, requestedViaWhatsApp: true }), { status: 'accepted' });
  assert.deepEqual(calls[0].values, { otp: '123456' });
});
