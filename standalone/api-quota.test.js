import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApiQuotas, parseSub2Api, quotaUrl } from './api-quota.js';

const id1 = '00000000-0000-4000-8000-000000000001', id2 = '00000000-0000-4000-8000-000000000002';
const profile = (id = id1, baseUrl = 'https://example.com/v1') => ({ id, baseUrl, name: 'Test ' + id.at(-1), key: 'synthetic-key-' + id.at(-1) });
const limited = { mode: 'quota_limited', isValid: true, quota: { limit: 200, used: 15.67, remaining: 184.33, unit: 'USD' },
  rate_limits: [{ window: '5h', limit: 20, used: 5, remaining: 15, reset_at: '2026-12-17T12:00:00Z' }],
  usage: { today: { requests: 4, total_tokens: 1200, actual_cost: 1.25 }, total: { requests: 40, total_tokens: 12000, actual_cost: 15.67 } } };
const response = (data = limited, status = 200) => new Response(JSON.stringify(data), { status });

test('sub2api endpoint preserves deployment prefix and normalizes v1 paths', () => {
  for (const [raw, expected] of [['https://example.com', '/v1/usage'], ['https://example.com/v1/', '/v1/usage'],
    ['https://example.com/proxy/v1/usage/', '/proxy/v1/usage'], ['https://example.com/proxy', '/proxy/v1/usage']]) assert.equal(quotaUrl(raw).pathname, expected);
  for (const raw of ['http://example.com', 'https://user:pass@example.com', 'https://example.com?key=secret', 'https://example.com/#fragment',
    'file:///secret', 'https://example.com/%2fother', 'https://example.com\\evil', ' https://example.com']) assert.throws(() => quotaUrl(raw));
  assert.equal(quotaUrl('http://127.0.0.1:8080').protocol, 'http:'); assert.equal(quotaUrl('http://[::1]:8080/v1').pathname, '/v1/usage');
});
test('limited quota, returned remaining, totals and reset time match screenshot semantics', () => {
  const parsed = parseSub2Api(limited); assert.equal(parsed.windows[0].limit, 200); assert.equal(parsed.windows[0].used, 15.67);
  assert.equal(parsed.windows[0].remaining, 184.33); assert.equal(parsed.windows[0].percent, 7.835);
  assert.equal(parsed.windows[1].resetAt, '2026-12-17T12:00:00.000Z'); assert.equal(parsed.today.requests, 4); assert.equal(parsed.total.tokens, 12000);
});
test('subscription windows and wallet retain missing fields as unknown, never fabricated zero', () => {
  const parsed = parseSub2Api({ subscription: { daily_usage_usd: 2, daily_limit_usd: 10, weekly_usage_usd: 3 }, balance: 12 });
  assert.equal(parsed.windows[0].percent, 20); assert.equal(parsed.windows[0].remaining, null); assert.equal(parsed.windows[1].limit, null);
  assert.equal(parsed.windows[1].percent, null); assert.equal(parsed.balance, 12); assert.equal(parsed.today, null);
  assert.equal(parseSub2Api({ remaining: 42.5 }).balance, 42.5);
  assert.equal(parseSub2Api({ quota: { limit: 0, used: 0, remaining: 0 } }).windows[0].percent, null);
  assert.equal(parseSub2Api({ usage: { today: { requests: 0 } } }).today.cost, null);
  assert.throws(() => parseSub2Api({}), /unsupported/); assert.throws(() => parseSub2Api({ isValid: false }), /auth/);
});
test('numeric and label validation removes invalid values and limits remote data', () => {
  const parsed = parseSub2Api({ unit: '<script>', planName: 'hello\nworld', quota: { used: Infinity, limit: 1, remaining: -1 }, rate_limits: Array(50).fill({ window: '5h', used: 2 }) });
  assert.equal(parsed.unit, 'USD'); assert.equal(parsed.plan, 'helloworld'); assert.equal(parsed.windows[0].used, null);
  assert.equal(parsed.windows[0].remaining, null); assert.equal(parsed.windows.length, 13);
});
test('multiple API results isolated, active marking and no credential appears in snapshots or errors', async () => {
  let tick = Date.parse('2026-12-17T00:00:00Z'), calls = [];
  const quotas = createApiQuotas({ now: () => tick, fetchImpl: async (url, options) => {
    calls.push({ url: String(url), options }); return url.hostname === 'bad.example' ? response({ secret: 'never-forward' }, 401) : response();
  } });
  quotas.configure({ activeId: id2, profiles: [profile(), profile(id2, 'https://bad.example')] });
  await quotas.refresh(); const snap = quotas.snapshot();
  assert.equal(snap.accounts.length, 2); assert.equal(snap.accounts[0].status, 'ready'); assert.equal(snap.accounts[1].status, 'error');
  assert.equal(snap.accounts[1].active, true); assert.doesNotMatch(JSON.stringify(snap), /synthetic-key|never-forward|Bearer/);
  assert.equal(calls[0].options.redirect, 'error'); assert.equal(calls[0].options.headers.Authorization, 'Bearer synthetic-key-1');
  assert.equal(new URL(calls[0].url).searchParams.get('days'), '30'); assert.ok(new URL(calls[0].url).searchParams.get('timezone'));
  quotas.mark(id1); assert.equal(quotas.snapshot().accounts[0].active, true); assert.throws(() => quotas.mark('missing'));
  await quotas.refresh({ force: true }); assert.equal(calls.length, 2);
  tick += 10001; await quotas.refresh({ force: true, id: id1 }); assert.equal(calls.length, 3);
});
test('failures preserve last success, bounded body and generic errors do not echo responses', async () => {
  let tick = 100000, mode = 'good';
  const quotas = createApiQuotas({ now: () => tick, fetchImpl: async () => mode === 'good' ? response() : mode === 'large' ? new Response('x'.repeat(300000)) : new Response('secret-response', { status: 429 }) });
  quotas.configure({ profiles: [profile()] }); await quotas.refresh(); const old = quotas.snapshot().accounts[0].refreshedAt;
  for (const next of ['large', 'rate']) { mode = next; tick += 10001; await quotas.refresh({ force: true });
    const row = quotas.snapshot().accounts[0]; assert.equal(row.status, 'error'); assert.equal(row.data.windows[0].used, 15.67); assert.equal(row.refreshedAt, old); assert.doesNotMatch(JSON.stringify(row), /secret-response/); }
});
test('configuration change during fetch cannot commit another account old data; mark during fetch succeeds', async () => {
  let done; const gate = new Promise(resolve => { done = resolve; }); let calls = 0;
  const quotas = createApiQuotas({ fetchImpl: async () => { if (++calls === 1) await gate; return response(); } });
  quotas.configure({ profiles: [profile()] }); const first = quotas.refresh();
  quotas.configure({ profiles: [profile(id2)], activeId: id2 }); const second = quotas.refresh(); done(); await Promise.all([first, second]);
  assert.equal(quotas.snapshot().accounts[0].id, id2); assert.equal(quotas.snapshot().accounts[0].status, 'ready'); assert.equal(calls, 2);
});
test('concurrency is bounded to three accounts and removal drops previous private account state', async () => {
  let running = 0, peak = 0;
  const quotas = createApiQuotas({ fetchImpl: async () => { running++; peak = Math.max(peak, running); await new Promise(resolve => setTimeout(resolve, 5)); running--; return response(); } });
  const profiles = Array.from({ length: 10 }, (_, n) => profile('00000000-0000-4000-8000-' + String(n + 1).padStart(12, '0')));
  quotas.configure({ profiles }); await quotas.refresh(); assert.equal(peak, 3); assert.equal(quotas.snapshot().accounts.filter(row => row.status === 'ready').length, 10);
  quotas.configure({ profiles: [] }); assert.deepEqual(quotas.snapshot().accounts, []);
});
test('hostile server credential echoes are rejected, invalid profiles leave configuration intact', async () => {
  const quotas = createApiQuotas({ fetchImpl: async () => response({ balance: 3, planName: profile().key }) });
  quotas.configure({ profiles: [profile()] }); await quotas.refresh(); assert.equal(quotas.snapshot().accounts[0].status, 'error');
  assert.doesNotMatch(JSON.stringify(quotas.snapshot()), /synthetic-key/);
  assert.throws(() => quotas.configure({ profiles: [profile(), profile()] })); assert.equal(quotas.snapshot().accounts.length, 1);
});
test('real loopback HTTP uses Authorization only at selected endpoint and refuses credential redirects', async () => {
  const received = [], server = createServer((req, res) => {
    received.push({ url: req.url, authorization: req.headers.authorization });
    if (req.url.startsWith('/redirect/')) { res.writeHead(302, { Location: '/unexpected' }); res.end(); }
    else { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(limited)); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const origin = 'http://127.0.0.1:' + server.address().port;
    const quotas = createApiQuotas(); quotas.configure({ profiles: [profile(id1, origin), profile(id2, origin + '/redirect')] });
    await quotas.refresh(); assert.equal(quotas.snapshot().accounts[0].status, 'ready'); assert.equal(quotas.snapshot().accounts[1].status, 'error');
    assert.equal(received.length, 2); assert.equal(received[0].authorization, 'Bearer synthetic-key-1');
    assert.equal(received.some(row => row.url === '/unexpected'), false); assert.doesNotMatch(JSON.stringify(quotas.snapshot()), /synthetic-key/);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
