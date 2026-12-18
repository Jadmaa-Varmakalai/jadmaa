import assert from 'node:assert/strict';
import test from 'node:test';
import { deliverAdminNotification } from './admin-notification.js';

test('dispatches to the primary inbox before the additional admin lookup and deduplicates addresses', async () => {
  const sent: string[] = [];
  let finishLookup!: (emails: string[]) => void;
  const pending = deliverAdminNotification({
    configuredRecipients: ' INFO@JADMAA.COM, other@example.test ,',
    listActiveAdmins: () => new Promise(resolve => { finishLookup = resolve; }),
    send: async recipient => { sent.push(recipient); return { success: true }; },
  });
  assert.deepEqual(sent, ['info@jadmaa.com', 'other@example.test']);
  finishLookup(['OTHER@example.test', 'active-admin@example.test']);
  assert.deepEqual(await pending, { success: true });
  assert.deepEqual(sent, ['info@jadmaa.com', 'other@example.test', 'active-admin@example.test']);
});

test('preserves direct delivery when the admin lookup fails', async () => {
  let warned = false;
  const sent: string[] = [];
  assert.deepEqual(await deliverAdminNotification({
    configuredRecipients: '',
    listActiveAdmins: async () => { throw new Error('test DB down'); },
    send: async email => { sent.push(email); return { success: true }; },
    onLookupFailure: () => { warned = true; },
  }), { success: true });
  assert.deepEqual(sent, ['info@jadmaa.com']);
  assert.ok(warned);
});

test('does not report success if provider rejection or a transport error occurs', async () => {
  const errors: string[] = [];
  const result = await deliverAdminNotification({
    configuredRecipients: 'other@example.test',
    listActiveAdmins: async () => [],
    send: async recipient => {
      if (recipient === 'info@jadmaa.com') return { success: false, reason: 'Provider rejected' };
      throw new Error('test transport failure');
    },
    onFailure: reason => errors.push(reason),
  });
  assert.deepEqual(result, { success: false, reason: '2 of 2 admin email deliveries were not accepted by a provider' });
  assert.deepEqual(errors.sort(), ['Provider rejected', 'Transport threw an error']);
});
