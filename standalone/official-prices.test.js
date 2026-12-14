import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICIAL_PRICES, OFFICIAL_PRICE_DATE, resolveReferencePrice } from './official-prices.js';

test('verified official Standard rates resolve exact model IDs and take priority over old local catalogs', () => {
  assert.equal(OFFICIAL_PRICE_DATE, '2026-12-14');
  assert.deepEqual(OFFICIAL_PRICES['gpt-6.3-astra'], { input: 8, cache_read: 0.4, output: 40 });
  assert.equal(resolveReferencePrice('gpt-6.3-astra').verifiedAt, '2026-12-14');
  assert.equal(resolveReferencePrice('gpt-6.2-astra').verifiedAt, '2026-12-08');
  assert.deepEqual(OFFICIAL_PRICES['gpt-6.1-sol'], { input: 2, cache_read: 0.1, output: 10 });
  assert.deepEqual(OFFICIAL_PRICES['gpt-5.6-sol'], { input: 5, cache_read: 0.5, output: 30 });
  assert.deepEqual(OFFICIAL_PRICES['gpt-6-astra'], { input: 10, cache_read: 1, output: 50 });
  const local = { version: 1, models: { 'gpt-6.1-sol': { input: 999, cache_read: 999, output: 999 },
    custom: { input: 1, cache_read: 0, output: 2 } } };
  const preserved = JSON.stringify(local);
  assert.equal(resolveReferencePrice('gpt-6.1-sol', local).input, 2);
  assert.equal(resolveReferencePrice('gpt-6.1-sol', local).basis, 'official-standard');
  assert.equal(resolveReferencePrice('custom', local).basis, 'local-reference');
  assert.equal(JSON.stringify(local), preserved);
  for (const model of ['codex-auto-review', 'gpt-6.3', 'gpt-6.3-astra-fast', 'gpt-6.1-sol-invented', 'toString', '__proto__']) assert.equal(resolveReferencePrice(model), null);
  assert.equal(resolveReferencePrice('invalid', { version: 1, models: { invalid: { input: -1, cache_read: 0, output: 2 } } }), null);
});
