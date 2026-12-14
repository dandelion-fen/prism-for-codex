import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createOfficialPriceSync, parseOfficialPriceTable, parseOfficialAnnouncement, discoverAnnouncements,
  validatePriceCatalog, officialPriceURL, PRICE_FEED, PRICE_CACHE } from './price-sync.js';
import { OFFICIAL_PRICE_SOURCE, GPT63_PRICE_SOURCE, resolveReferencePrice } from './official-prices.js';

const now = () => new Date('2026-12-14T06:00:00Z');
const table = (rows = '| gpt-6.3-astra | $8 | $0.40 | $40 |') => `# Text tokens\n## Standard\nPrices in USD per 1M text tokens.\n\n| Model | Input | Cached input | Output |\n| --- | --- | --- | --- |\n${rows}\n`;
// Synthetic paragraph pair matching the public announcement's exact-ID/rate
// facts, with no copied layout or unrelated prose.
const article = `<p>Available in the API as <code>gpt-6.3-astra</code>.</p><p>Prices are $8 for input, $0.40 for cached input, and $40 for output, all per million tokens.</p>`;
const rss = (url = GPT63_PRICE_SOURCE) => `<rss><channel><item><link>${url}</link><pubDate>Fri, 11 Dec 2026 19:00:00 GMT</pubDate></item></channel></rss>`;
const prices = { input: 8, cache_read: 0.4, output: 40 };
async function fixture(t, options = {}) {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), 'prism-official-prices-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    const value = typeof options.responses === 'function' ? await options.responses(url) : options.responses?.[url];
    if (value instanceof Error) throw value;
    return value instanceof Response ? value : new Response(value ?? '', { status: value === undefined ? 403 : 200 });
  };
  const sync = createOfficialPriceSync({ dataDir, fetchImpl, now: options.now || now, signal: options.signal });
  return { dataDir, calls, sync };
}
test('Standard table parsing requires the explicit text-token unit, tier and all three rates', () => {
  assert.deepEqual(parseOfficialPriceTable(table()), { 'gpt-6.3-astra': prices });
  assert.deepEqual(parseOfficialPriceTable(table('| `gpt-6.4-astra` | $3 | $0 | $9 |')), { 'gpt-6.4-astra': { input: 3, cache_read: 0, output: 9 } });
  for (const bad of [table().replace('## Standard', '## Batch'), table().replace('## Standard', '## Flex'),
    table().replace('## Standard', '## Priority'), table().replace('USD per 1M', 'EUR per 1000'),
    table().replace('Standard', 'Standard long context above 272000'), table().replace('Cached input', 'Cache write')]) assert.deepEqual(parseOfficialPriceTable(bad), {});
  for (const bad of [table().replace('$0.40', '-'), table().replace('$0.40', '$9'), table().replace('$8', '$0')]) assert.throws(() => parseOfficialPriceTable(bad));
});
test('HTML tables work without executing scripts and conflicting rows are rejected', () => {
  const html = '<h1>Text tokens</h1><h2>Standard</h2><p>USD per million text tokens</p><table><tr><th>Model</th><th>Input</th><th>Cached input</th><th>Output</th></tr><tr><td>gpt-6.3-astra</td><td>$8</td><td>$0.40</td><td>$40</td></tr></table><script>throw Error("never run")</script>';
  assert.deepEqual(parseOfficialPriceTable(html), { 'gpt-6.3-astra': prices });
  assert.throws(() => parseOfficialPriceTable(table('| gpt-6.3-astra | $8 | $0.4 | $40 |\n| gpt-6.3-astra | $9 | $0.4 | $40 |')));
});
test('announcement accepts explicit exact-ID pricing in one or two paragraphs only', () => {
  assert.deepEqual(parseOfficialAnnouncement(article), { 'gpt-6.3-astra': prices });
  assert.deepEqual(parseOfficialAnnouncement(article.replace('</p><p>', ' ')), { 'gpt-6.3-astra': prices });
  for (const bad of [article.replace('in the API as', 'better than'), article.replace('cached input', 'cache writes'),
    article.replace('million tokens', 'thousand tokens'), article.replace('Prices are', 'Batch prices are'),
    article.replace('gpt-6.3-astra', 'gpt-audio'), article.replace('</p><p>', '</p><p>Unrelated paragraph.</p><p>')]) assert.deepEqual(parseOfficialAnnouncement(bad), {});
  assert.deepEqual(parseOfficialAnnouncement('<script>'+article+'</script>'), {});
});
test('official URL and RSS discovery reject unrelated origins, credentials and stale/future links', () => {
  for (const url of [OFFICIAL_PRICE_SOURCE, PRICE_FEED, GPT63_PRICE_SOURCE]) assert(officialPriceURL(url));
  for (const url of ['http://openai.com/news/rss.xml', 'https://openai.com.evil/index/introducing-gpt-6-3-astra/',
    'https://user:pass@openai.com/news/rss.xml', 'https://openai.com:443/news/rss.xml#bad', 'https://openai.com/index/unknown/']) assert.equal(officialPriceURL(url), false);
  assert.equal(discoverAnnouncements(rss(GPT63_PRICE_SOURCE.slice(0, -1)) + rss(), now()).length, 1);
  assert.equal(discoverAnnouncements(rss().replace('2026', '2025'), now()).length, 0);
  assert.equal(discoverAnnouncements(rss().replace('11 Dec', '31 Dec'), now()).length, 0);
  assert.equal(discoverAnnouncements(rss('https://evil.example/introducing-gpt-6-3-astra'), now()).length, 0);
});
test('official table updates exact IDs, prices and metadata without touching local overrides', async t => {
  const f = await fixture(t, { responses: { [OFFICIAL_PRICE_SOURCE]: table('| gpt-6.3-astra | $8 | $0.4 | $40 |\n| gpt-6.4-astra | $4 | $0.2 | $20 |') } });
  const original = '{"version":1,"models":{"private-model":{"input":1,"cache_read":0,"output":2}}}';
  await writeFile(path.join(f.dataDir, 'pricing.json'), original);
  const state = await f.sync.check(); assert.equal(state.status, 'ready'); assert.equal(state.modelCount, 2);
  const catalog = await f.sync.getCatalog(); assert.equal(catalog.models['gpt-6.4-astra'].input, 4);
  assert.equal(resolveReferencePrice('gpt-6.4-astra', null, catalog.models).basis, 'official-standard');
  assert.equal(await readFile(path.join(f.dataDir, 'pricing.json'), 'utf8'), original);
  for (const { url, init } of f.calls) { assert(officialPriceURL(url)); assert.equal(init.redirect, 'error'); assert.equal(init.credentials, 'omit'); assert.equal(init.headers.Authorization, undefined); }
});
test('official announcement fallback works when developer pricing pages return 403', async t => {
  const f = await fixture(t, { responses: { [PRICE_FEED]: rss(), [GPT63_PRICE_SOURCE]: article } });
  const state = await f.sync.check(); assert.equal(state.status, 'partial'); assert.equal(state.modelCount, 1);
  const cached = JSON.parse(await readFile(path.join(f.dataDir, PRICE_CACHE), 'utf8'));
  assert.equal(cached.models['gpt-6.3-astra'].sourceUrl, GPT63_PRICE_SOURCE);
  assert.equal(cached.models['gpt-6.3-astra'].input, 8);
});
test('daily throttling, manual force and concurrent checks share the intended request budget', async t => {
  let time = now().getTime();
  const f = await fixture(t, { now: () => new Date(time), responses: { [OFFICIAL_PRICE_SOURCE]: table() } });
  const a = f.sync.check(), b = f.sync.check(); assert.equal(a, b); await a;
  const count = f.calls.length; await f.sync.check(); assert.equal(f.calls.length, count);
  await f.sync.check({ force: true }); assert(f.calls.length > count);
  const next = f.calls.length; time += 25 * 3600000; await f.sync.check(); assert(f.calls.length > next);
});
test('failed network/parse keeps the last valid cache byte-for-byte and limits retry frequency', async t => {
  let offline = false, time = now().getTime();
  const f = await fixture(t, { now: () => new Date(time), responses: url => offline ? new Error('offline') : url === OFFICIAL_PRICE_SOURCE ? table() : undefined });
  await f.sync.check(); const before = await readFile(path.join(f.dataDir, PRICE_CACHE), 'utf8');
  time += 25 * 3600000; offline = true;
  assert.equal((await f.sync.check()).status, 'offline'); assert.equal(await readFile(path.join(f.dataDir, PRICE_CACHE), 'utf8'), before);
  const count = f.calls.length; await f.sync.check(); assert.equal(f.calls.length, count);
  assert.equal((await f.sync.getCatalog()).models['gpt-6.3-astra'].output, 40);
});
test('old launch articles cannot overwrite a later synchronized table price', async t => {
  let fallback = false;
  const f = await fixture(t, { responses: url => url === OFFICIAL_PRICE_SOURCE && !fallback ? table().replace('$8', '$9') : url === PRICE_FEED ? rss() : url === GPT63_PRICE_SOURCE ? article : undefined });
  await f.sync.check(); fallback = true; await f.sync.check({ force: true });
  assert.equal((await f.sync.getCatalog()).models['gpt-6.3-astra'].input, 9);
  assert.equal(f.sync.metadata().status, 'partial');
});
test('a later partial discovery preserves per-model verification dates and advances only the check time', async t => {
  let time = now().getTime();
  const f = await fixture(t, { now: () => new Date(time), responses: { [PRICE_FEED]: rss(), [GPT63_PRICE_SOURCE]: article } });
  await f.sync.check(); time += 25 * 3600000;
  const state = await f.sync.check(); const catalog = await f.sync.getCatalog();
  assert.equal(state.status, 'partial'); assert.equal(catalog.models['gpt-6.3-astra'].verifiedAt, '2026-12-14');
  assert.equal(catalog.checkedAt, new Date(time).toISOString());
});
test('suspicious tenfold changes are held while valid new models still synchronize', async t => {
  const f = await fixture(t, { responses: { [OFFICIAL_PRICE_SOURCE]: table('| gpt-6.3-astra | $800 | $0.4 | $4000 |\n| gpt-6.4-astra | $4 | $0.2 | $20 |') } });
  const result = await f.sync.check(); assert.equal(result.rejected, 1); assert.equal(result.status, 'offline');
  assert.equal((await f.sync.getCatalog()).models['gpt-6.3-astra'], undefined);
  assert.equal(resolveReferencePrice('gpt-6.3-astra', null, (await f.sync.getCatalog()).models).input, 8);
});
test('corrupt cache cannot fabricate free prices and malformed dates never crash validation', async t => {
  const f = await fixture(t); await writeFile(path.join(f.dataDir, PRICE_CACHE), '{');
  assert.equal(await f.sync.getCatalog(), null);
  assert.equal((await f.sync.check()).status, 'offline');
  const base = { version: 1, currency: 'USD', unit: 'per-million-text-tokens', tier: 'standard', checkedAt: now().toISOString(), models: {
    'gpt-6.3-astra': { ...prices, sourceUrl: GPT63_PRICE_SOURCE, sourceHash: 'a'.repeat(64), verifiedAt: '2026-12-14' } } };
  assert.equal(validatePriceCatalog(base, now()).models['gpt-6.3-astra'].input, 8);
  for (const verifiedAt of ['2026-99-99', '2026-02-30', '2026-12-31']) assert.throws(() => validatePriceCatalog({ ...base, models: { 'gpt-6.3-astra': { ...base.models['gpt-6.3-astra'], verifiedAt } } }, now()));
});
test('oversized or redirected official responses are rejected without writing a catalog', async t => {
  const f = await fixture(t, { responses: { [OFFICIAL_PRICE_SOURCE]: new Response('bad', { headers: { 'content-length': String(8 * 1024 * 1024) } }) } });
  assert.equal((await f.sync.check()).modelCount, 0);
  const redirected = await fixture(t, { responses: { [OFFICIAL_PRICE_SOURCE]: new Response('', { status: 302, headers: { Location: 'https://evil.example' } }) } });
  assert.equal((await redirected.sync.check()).modelCount, 0);
});
