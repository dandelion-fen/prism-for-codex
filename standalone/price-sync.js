// Public official-source pricing discovery. No account keys, usage or model list
// are sent. Remote content is parsed as data; scripts are never executed.
import { lstat, mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { OFFICIAL_PRICE_SOURCE, OFFICIAL_PRICES } from './official-prices.js';

export const PRICE_FEED = 'https://openai.com/news/rss.xml';
export const PRICE_CACHE = 'official-prices-v1.json';
export const PRICE_INTERVAL = 24 * 60 * 60 * 1000;
const RETRY_INTERVAL = 60 * 60 * 1000;
const MAX_BODY = 4 * 1024 * 1024, MAX_CACHE = 1024 * 1024;
const modelId = value => typeof value === 'string' && /^(?:gpt-[a-z0-9]|o[0-9])[a-z0-9.-]{0,99}$/.test(value) && !/audio|realtime|image|transcrib|tts/.test(value);
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
const rate = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10000;
const digest = value => createHash('sha256').update(value).digest('hex');

export function officialPriceURL(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.hash) return false;
    if (u.hostname === 'developers.openai.com') return ['/api/docs/pricing', '/api/docs/pricing.md'].includes(u.pathname);
    return u.hostname === 'openai.com' && !u.search && (u.pathname === '/news/rss.xml' || /^\/index\/introducing-gpt-[a-z0-9-]+\/?$/.test(u.pathname));
  } catch { return false; }
}
function entities(text) {
  return text.replace(/&(?:amp|lt|gt|quot|apos|nbsp);/g, x => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&nbsp;': ' ' })[x])
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, v) => { const n = v[0].toLowerCase() === 'x' ? parseInt(v.slice(1), 16) : Number(v); return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ''; });
}
function plain(text) {
  return entities(text.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]*>/g, ' ')).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, ' ').trim();
}
function entry(input, cache_read, output) {
  return [input, cache_read, output].every(rate) && input > 0 && output > 0 && cache_read <= input
    ? { input, cache_read, output } : null;
}
function money(cell) {
  const m = /^\$([0-9]+(?:\.[0-9]+)?)$/.exec(plain(cell).replace(/[`*]/g, '').trim());
  return m ? Number(m[1]) : NaN;
}

// Only an explicitly Standard text-token table with USD-per-million units is
// accepted. Batch, Flex, Priority and long-context sections cannot supply rates.
export function parseOfficialPriceTable(body) {
  if (typeof body !== 'string' || Buffer.byteLength(body) > MAX_BODY) throw Error('pricing-size');
  const withoutScripts = body.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const markdown = withoutScripts.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, title) => '\n' + '#'.repeat(Number(level)) + ' ' + plain(title) + '\n')
    .replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_, table) => '\n' + [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(row => '| ' + [...row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(cell => plain(cell[1])).join(' | ') + ' |').join('\n') + '\n');
  const models = {}, headings = [], lines = markdown.split(/\r?\n/);
  let context = '';
  for (let i = 0; i < lines.length; i++) {
    const heading = /^(#{1,6})\s+(.+)$/.exec(lines[i].trim());
    if (heading) { headings.length = heading[1].length - 1; headings.push(plain(heading[2])); }
    context = headings.join(' ') + ' ' + plain(lines.slice(Math.max(0, i - 4), i).join(' '));
    if (!/\bstandard\b/i.test(context) || !/text.*tokens?|tokens?.*text/i.test(context) ||
        !/(?:USD|\$).*(?:1M|million)|(?:1M|million).*(?:USD|\$)/i.test(context) ||
        /\bbatch\b|\bflex\b|\bpriority\b|long.context|>\s*\d|above\s+\d/i.test(context)) continue;
    const headers = lines[i].split('|').slice(1, -1).map(x => plain(x).toLowerCase().trim());
    if (!headers.includes('model') || !headers.includes('input') || !headers.includes('cached input') || !headers.includes('output') || headers.length !== 4) continue;
    for (let j = i + 1; j < lines.length && lines[j].trim().startsWith('|'); j++) {
      const cells = lines[j].split('|').slice(1, -1).map(x => x.trim());
      if (cells.length !== 4 || cells.every(x => /^[- :]+$/.test(x))) continue;
      const label = cells[headers.indexOf('model')].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').trim();
      if (!modelId(label)) continue;
      const parsed = entry(money(cells[headers.indexOf('input')]), money(cells[headers.indexOf('cached input')]), money(cells[headers.indexOf('output')]));
      if (!parsed) throw Error('invalid-price-row');
      if (models[label] && JSON.stringify(models[label]) !== JSON.stringify(parsed)) throw Error('conflicting-price-row');
      models[label] = parsed;
    }
  }
  return models;
}

// A release article is a fallback when the developer site blocks automated
// requests. Require an exact API ID and an explicit three-rate statement in one
// paragraph pair. Comparative mentions do not establish another model's price.
export function parseOfficialAnnouncement(body) {
  if (typeof body !== 'string' || Buffer.byteLength(body) > MAX_BODY) throw Error('article-size');
  const clean = body.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const parts = /<p\b/i.test(clean) ? [...clean.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m => m[1]) : clean.split(/\n\s*\n/);
  const result = {};
  for (let i = 0; i < parts.length; i++) {
    const first = plain(parts[i]);
    if (!/(?:in\s+the\s+API\s+as|API\s+(?:model\s+)?(?:ID|identifier)\s*(?:is|:))/i.test(first)) continue;
    const text = /\$[\d.]+\s+(?:for\s+)?input\b/i.test(first) ? first : first + ' ' + plain(parts[i + 1] || '');
    const matches = [...text.matchAll(/(?:in\s+the\s+API\s+as|API\s+(?:model\s+)?(?:ID|identifier)\s*(?:is|:))\s*([a-z0-9.-]+)/gi)];
    if (matches.length !== 1 || !modelId(matches[0][1])) continue;
    if (!/per\s+million\s+(?:text\s+)?tokens|per\s+1M\s+(?:text\s+)?tokens/i.test(text) || /\bbatch\b|\bflex\b|\bpriority\b|long.context/i.test(text)) continue;
    const patterns = [/\$([\d.]+)\s+(?:for\s+)?input\b/gi, /\$([\d.]+)\s+(?:for\s+)?cached\s+input\b/gi, /\$([\d.]+)\s+(?:for\s+)?output\b/gi];
    const values = patterns.map(pattern => [...text.matchAll(pattern)]);
    if (!values.every(x => x.length === 1)) continue;
    const parsed = entry(...values.map(x => Number(x[0][1])));
    if (!parsed) throw Error('invalid-announcement-rates');
    const id = matches[0][1];
    if (result[id] && JSON.stringify(result[id]) !== JSON.stringify(parsed)) throw Error('conflicting-announcement');
    result[id] = parsed;
  }
  return result;
}

export function discoverAnnouncements(body, now = new Date()) {
  const output = [];
  for (const match of body.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const item = match[1];
    const link = entities(/<link>([^<]+)<\/link>/i.exec(item)?.[1]?.trim() || '');
    const published = Date.parse(/<pubDate>([^<]+)<\/pubDate>/i.exec(item)?.[1] || '');
    if (!officialPriceURL(link) || !link.includes('/index/introducing-gpt-') ||
        !Number.isFinite(published) || published > now.getTime() + 86400000 || now.getTime() - published > 120 * 86400000) continue;
    const canonical = link.replace(/\/?$/, '/');
    if (!output.some(x => x.url === canonical)) output.push({ url: canonical, published });
  }
  return output.sort((a, b) => b.published - a.published).slice(0, 6);
}

function checkedEntry(id, value, now) {
  if (!modelId(id) || !value || !entry(value.input, value.cache_read, value.output) || !date(value.verifiedAt) ||
      value.verifiedAt > now.toISOString().slice(0, 10) || !officialPriceURL(value.sourceUrl) || !/^[a-f0-9]{64}$/.test(value.sourceHash || '')) throw Error('invalid-catalog-entry');
  return { input: value.input, cache_read: value.cache_read, output: value.output, verifiedAt: value.verifiedAt,
    sourceUrl: value.sourceUrl, sourceHash: value.sourceHash };
}
export function validatePriceCatalog(value, now = new Date()) {
  if (value?.version !== 1 || value.currency !== 'USD' || value.unit !== 'per-million-text-tokens' || value.tier !== 'standard' ||
      !value.models || Array.isArray(value.models) || typeof value.models !== 'object' || Object.keys(value.models).length > 256 ||
      !Number.isFinite(Date.parse(value.checkedAt)) || Date.parse(value.checkedAt) > now.getTime() + 60000) throw Error('invalid-catalog');
  const models = {};
  for (const [id, price] of Object.entries(value.models)) models[id] = checkedEntry(id, price, now);
  if (!Object.keys(models).length) throw Error('empty-catalog');
  return { version: 1, currency: 'USD', unit: 'per-million-text-tokens', tier: 'standard', checkedAt: value.checkedAt,
    coverage: value.coverage === 'table' ? 'table' : 'announcements', models };
}

async function officialFetch(url, fetchImpl, signal) {
  if (!officialPriceURL(url)) throw Error('unapproved-source');
  const response = await fetchImpl(url, { signal, redirect: 'error', credentials: 'omit', headers: {
    Accept: 'text/markdown, text/html, application/rss+xml', 'User-Agent': 'Prism-for-Codex-Pricing/1.0' } });
  if (response.status !== 200 || (response.url && response.url !== url)) {
    await response.body?.cancel(); throw Error('official-source-unavailable');
  }
  if (Number(response.headers.get('content-length') || 0) > MAX_BODY) { await response.body?.cancel(); throw Error('response-size'); }
  const buffers = []; let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length; if (length > MAX_BODY) throw Error('response-size'); buffers.push(Buffer.from(chunk));
  }
  return Buffer.concat(buffers).toString('utf8');
}

export function createOfficialPriceSync({ dataDir, fetchImpl = fetch, now = () => new Date(), signal } = {}) {
  if (!path.isAbsolute(dataDir || '')) throw Error('invalid-price-directory');
  const filename = path.join(dataDir, PRICE_CACHE);
  let catalog = null, loading = null, inFlight = null, attempted = 0, lastError = false, sources = 0, rejected = 0;
  async function safeTarget() {
    await mkdir(dataDir, { recursive: true });
    if ((await lstat(dataDir)).isSymbolicLink()) throw Error('price-directory-link');
    try { const stat = await lstat(filename); if (stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_CACHE) throw Error('price-cache-file'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  async function load() {
    if (!loading) loading = (async () => {
      try { await safeTarget(); catalog = validatePriceCatalog(JSON.parse(await readFile(filename, 'utf8')), now()); }
      catch { catalog = null; }
    })();
    await loading;
  }
  function metadata() {
    return { checkedAt: catalog?.checkedAt || null, lastAttemptAt: attempted ? new Date(attempted).toISOString() : null,
      status: lastError ? 'offline' : catalog ? (catalog.coverage === 'table' ? 'ready' : 'partial') : 'bundled',
      automatic: true, intervalHours: 24, modelCount: Object.keys(catalog?.models || {}).length,
      sources, rejected, verifiedAt: Object.values(catalog?.models || {}).map(x => x.verifiedAt).sort().at(-1) || null };
  }
  async function refresh({ force = false } = {}) {
    await load(); const time = now().getTime();
    const due = !catalog || time - Date.parse(catalog.checkedAt) >= PRICE_INTERVAL;
    if (!force && (!due || (attempted && time - attempted < RETRY_INTERVAL))) return metadata();
    attempted = time; rejected = 0; sources = 0;
    const timeout = AbortSignal.timeout(45000), requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const updates = new Map(), currentDate = now().toISOString().slice(0, 10);
    let tableSucceeded = false, feedSucceeded = false;
    const add = (models, url, body, priority) => {
      for (const [id, price] of Object.entries(models)) {
        const previous = updates.get(id);
        if (previous && previous.priority > priority) continue;
        if (previous?.priority === priority && JSON.stringify(previous.price) !== JSON.stringify(price)) throw Error('source-price-conflict');
        updates.set(id, { price, url, sourceHash: digest(body), priority });
      }
    };
    for (const url of [OFFICIAL_PRICE_SOURCE, 'https://developers.openai.com/api/docs/pricing.md']) {
      try { const body = await officialFetch(url, fetchImpl, requestSignal); const models = parseOfficialPriceTable(body);
        if (!Object.keys(models).length) continue; add(models, url, body, 2); sources++; tableSucceeded = true; break; }
      catch { signal?.throwIfAborted(); }
    }
    // Articles add new models only. They are release-time evidence and cannot
    // overwrite a later table-based price change for an existing cached model.
    try {
      const rss = await officialFetch(PRICE_FEED, fetchImpl, requestSignal);
      if (!/<rss\b|<feed\b/i.test(rss) || !/<channel\b/i.test(rss)) throw Error('invalid-news-feed');
      feedSucceeded = true;
      for (const article of discoverAnnouncements(rss, now())) {
        try { const body = await officialFetch(article.url, fetchImpl, requestSignal); const parsed = parseOfficialAnnouncement(body);
          const models = Object.fromEntries(Object.entries(parsed).filter(([id]) => !catalog?.models[id] && !updates.has(id)));
          if (!Object.keys(models).length) continue; add(models, article.url, body, 1); sources++; }
        catch { signal?.throwIfAborted(); }
      }
    } catch { signal?.throwIfAborted(); }
    if (!updates.size && (!feedSucceeded || !catalog)) { lastError = true; return metadata(); }
    const models = { ...(catalog?.models || {}) };
    for (const [id, update] of updates) {
      if (Object.keys(models).length >= 256 && !Object.hasOwn(models, id)) { rejected++; continue; }
      const baseline = models[id] || OFFICIAL_PRICES[id];
      const excessive = baseline && ['input', 'cache_read', 'output'].some(key => baseline[key] > 0 && (update.price[key] / baseline[key] > 10 || (update.price[key] > 0 && update.price[key] / baseline[key] < 0.1)));
      if (excessive) { rejected++; continue; }
      models[id] = { ...update.price, verifiedAt: currentDate, sourceUrl: update.url, sourceHash: update.sourceHash };
    }
    if (!Object.keys(models).length) { lastError = true; return metadata(); }
    const next = validatePriceCatalog({ version: 1, currency: 'USD', unit: 'per-million-text-tokens', tier: 'standard',
      coverage: tableSucceeded ? 'table' : 'announcements', checkedAt: now().toISOString(), models }, now());
    let temporary;
    try {
      await safeTarget(); temporary = path.join(dataDir, 'official-prices-' + randomUUID() + '.tmp');
      await writeFile(temporary, JSON.stringify(next, null, 2), { flag: 'wx', mode: 0o600 });
      await safeTarget(); await rename(temporary, filename); temporary = null;
      catalog = next; lastError = rejected > 0;
    } catch { lastError = true; }
    finally { if (temporary) await rm(temporary, { force: true }).catch(() => {}); }
    return metadata();
  }
  return {
    async getCatalog() { await load(); return catalog; },
    metadata,
    check(options) { if (!inFlight) inFlight = refresh(options).finally(() => { inFlight = null; }); return inFlight; },
  };
}
