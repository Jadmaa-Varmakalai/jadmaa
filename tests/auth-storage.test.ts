import assert from 'node:assert/strict';
import test from 'node:test';
import { getAuthStorageChange } from '../src/context/authStorageSync';
import { authApi } from '../src/lib/api/authApi';
import { fetchApi } from '../src/lib/api/apiClient';

const storage = new Map<string, string>();
const sharedStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
} as Storage;

test('shared storage sync responds to account and logout, not access rotation or tab storage', () => {
  const event = { storageArea: sharedStorage, key: 'jadmaa_token', oldValue: 'fixture', newValue: null };
  assert.equal(getAuthStorageChange(event, sharedStorage), 'logout');
  assert.equal(getAuthStorageChange({ ...event, key: null }, sharedStorage), 'logout');
  assert.equal(getAuthStorageChange({ ...event, key: 'jadmaa_user', newValue: 'user' }, sharedStorage), 'account');
  assert.equal(getAuthStorageChange({ ...event, newValue: 'rotated' }, sharedStorage), null);
  assert.equal(getAuthStorageChange({ ...event, storageArea: {} as Storage }, sharedStorage), null);
});

test('logout supplies the refresh token to the server', async t => {
  storage.clear();
  sharedStorage.setItem('jadmaa_refresh_token', 'fixture-refresh');
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, '/api/v1/auth/logout');
    assert.deepEqual(JSON.parse(String(options.body)), { refreshToken: 'fixture-refresh' });
    return new Response(JSON.stringify({ success: true }));
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: sharedStorage });
  try { await authApi.logout(); } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('a normal in-flight refresh completing after logout cannot restore credentials', async t => {
  storage.clear();
  sharedStorage.setItem('jadmaa_token', 'fixture-access');
  sharedStorage.setItem('jadmaa_refresh_token', 'fixture-refresh');
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url === '/api/v1/auth/refresh') {
      sharedStorage.removeItem('jadmaa_token');
      sharedStorage.removeItem('jadmaa_refresh_token');
      return new Response(JSON.stringify({ data: { token: 'new-token', refreshToken: 'new-refresh' } }));
    }
    assert.equal(url, '/api/v1/auth/me');
    return new Response(JSON.stringify({ error: { message: 'Expired' } }), { status: 401 });
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: sharedStorage });
  try {
    await assert.rejects(fetchApi('/auth/me'), /Expired/);
    assert.equal(sharedStorage.getItem('jadmaa_token'), null);
    assert.equal(sharedStorage.getItem('jadmaa_refresh_token'), null);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
