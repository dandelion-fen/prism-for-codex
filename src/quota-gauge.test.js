import test from 'node:test';
import assert from 'node:assert/strict';
import { quotaGauge, activeQuota } from './quota-gauge.js';
const now = Date.parse('2026-12-17T10:00:00Z');
const row = (remaining, limit = 100) => ({ status: 'ready', refreshedAt: new Date(now).toISOString(), data: { windows: [{ label: '总额度', remaining, limit, unit: 'USD' }] } });
test('remaining gauge thresholds are green above 20, orange through 20, red at zero', () => {
  for (const [remaining, state] of [[100, 'healthy'], [20.01, 'healthy'], [20, 'low'], [0.01, 'low'], [0, 'empty']]) assert.equal(quotaGauge(row(remaining), now).state, state);
  assert.equal(quotaGauge(row(0.01), now).display, '<1');
  assert.equal(quotaGauge(row(99.9), now).display, '99');
  assert.equal(quotaGauge(row(150), now).percent, 100);
});
test('authoritative remaining wins, most restrictive bounded window controls the ring', () => {
  const account = row(90); account.data.windows[0].used = 99;
  assert.equal(quotaGauge(account, now).percent, 90);
  account.data.windows.push({ label: '每日套餐', used: 9, limit: 10, unit: 'USD' });
  assert.equal(quotaGauge(account, now).label, '每日套餐'); assert.equal(quotaGauge(account, now).percent, 10);
});
test('unknown, unlimited-looking, wallet-only or malformed values never look sufficient or exhausted', () => {
  for (const account of [row(null), row(0, 0), row(NaN), row(Infinity), { data: { balance: 3 } }, { data: { windows: [{ limit: 100 }] } }]) assert.equal(quotaGauge(account, now).state, 'unknown');
  assert.equal(quotaGauge(null), null);
});
test('old and failed results retain last-known percentage with a stale indication', () => {
  const account = row(50); assert.equal(quotaGauge(account, now).stale, false);
  assert.equal(quotaGauge(account, now + 600001).stale, true);
  account.status = 'error'; assert.equal(quotaGauge(account, now).stale, true); assert.equal(quotaGauge(account, now).percent, 50);
});
test('only an explicitly saved active ID produces a toolbar account, including deletion and clearing', () => {
  const account = { id: 'one', active: true };
  assert.equal(activeQuota({ accounts: [account] }), null);
  assert.equal(activeQuota({ activeId: 'other', accounts: [account] }), null);
  assert.equal(activeQuota({ activeId: 'one', accounts: [account] }), account);
  assert.equal(activeQuota({ activeId: 'one', accounts: [] }), null);
});
