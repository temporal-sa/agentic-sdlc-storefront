import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, resolveTheme, nextTheme, loadStoredTheme, saveTheme } from '../src/theme.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

const throwing = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('denied'); },
};

test('STORAGE_KEY', () => assert.equal(STORAGE_KEY, 'theme'));

test('resolveTheme: stored value wins', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});

test('resolveTheme: falls back to system', () => {
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(undefined, false), 'light');
  assert.equal(resolveTheme('bogus', true), 'dark');
  assert.equal(resolveTheme('bogus', false), 'light');
});

test('nextTheme toggles', () => {
  assert.equal(nextTheme('light'), 'dark');
  assert.equal(nextTheme('dark'), 'light');
});

test('loadStoredTheme: valid, missing, invalid', () => {
  assert.equal(loadStoredTheme(fakeStorage({ theme: 'dark' })), 'dark');
  assert.equal(loadStoredTheme(fakeStorage({ theme: 'light' })), 'light');
  assert.equal(loadStoredTheme(fakeStorage()), null);
  assert.equal(loadStoredTheme(fakeStorage({ theme: 'blue' })), null);
});

test('loadStoredTheme: null/undefined/throwing storage', () => {
  assert.equal(loadStoredTheme(null), null);
  assert.equal(loadStoredTheme(undefined), null);
  assert.equal(loadStoredTheme(throwing), null);
});

test('saveTheme writes and ignores errors', () => {
  const s = fakeStorage();
  saveTheme(s, 'dark');
  assert.equal(s.data[STORAGE_KEY], 'dark');
  assert.doesNotThrow(() => saveTheme(throwing, 'dark'));
  assert.doesNotThrow(() => saveTheme(null, 'dark'));
  assert.doesNotThrow(() => saveTheme(undefined, 'dark'));
});
