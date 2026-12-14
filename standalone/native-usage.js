// Prism-owned local scanner. Only numeric usage, model names and hashed IDs persist.
import { constants } from 'node:fs';
import { lstat, open, realpath, readdir, mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { resolveReferencePrice, OFFICIAL_PRICE_DATE, OFFICIAL_PRICE_SOURCE } from './official-prices.js';

const MAX_LINE = 2 * 1024 * 1024;
const MAX_EVENTS = 200000;
const MAX_FILES = 20000;
const number = value => Number.isSafeInteger(value) && value >= 0;
const hash = value => createHash('sha256').update(value).digest('hex');
const modelName = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/+@-]{0,119}$/.test(value);
const packed = value => value && [value.input_tokens, value.cached_input_tokens ?? 0, value.output_tokens,
  value.reasoning_output_tokens ?? 0].every(number) && (value.cached_input_tokens ?? 0) <= value.input_tokens &&
  (value.reasoning_output_tokens ?? 0) <= value.output_tokens && number(value.input_tokens + value.output_tokens)
  ? [value.input_tokens, value.cached_input_tokens ?? 0, value.output_tokens, value.reasoning_output_tokens ?? 0] : null;

export const defaultDataDir = () => path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), '.local', 'share'), 'Prism for Codex', 'Standalone');

async function safeFile(root, target) {
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('unsafe-path');
  let current = root;
  for (const part of [null, ...relative.split(path.sep)]) {
    if (part !== null) current = path.join(current, part);
    if ((await lstat(current)).isSymbolicLink()) throw new Error('unsafe-path');
  }
  if (path.relative(await realpath(root), await realpath(target)) !== relative) throw new Error('unsafe-path');
}

async function listLogs(home) {
  const files = [];
  let limited = false;
  async function visit(folder, depth) {
    if (depth > 5 || files.length >= MAX_FILES) { limited = true; return; }
    let entries;
    try { await safeFile(home, folder); entries = await readdir(folder, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return; limited = true; return; }
    for (const entry of entries) {
      if (files.length >= MAX_FILES) { limited = true; break; }
      if (entry.isSymbolicLink()) { limited = true; continue; }
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) await visit(file, depth + 1);
      else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        try {
          const stat = await lstat(file);
          files.push({ file, size: stat.size, mtime: stat.mtimeMs, identity: `${stat.dev}:${stat.ino}` });
        } catch { limited = true; }
      }
    }
  }
  await visit(path.join(home, 'sessions'), 0);
  await visit(path.join(home, 'archived_sessions'), 0);
  return { files: files.sort((a, b) => b.mtime - a.mtime), limited };
}

export function createNativeUsage({ home = process.env.CODEX_HOME || path.join(os.homedir(), '.codex'),
  dataDir = defaultDataDir(), timezone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  budgetMs = 1800, budgetBytes = 96 * 1024 * 1024, now = () => new Date(), priceSync } = {}) {
  home = path.resolve(home); dataDir = path.resolve(dataDir);
  const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
  let state, inFlight, eventCount = 0;
  const empty = () => ({ version: 1, timezone, files: {}, events: {}, parents: {}, scannedAt: null });
  const dateKey = value => {
    const parts = dateFormatter.formatToParts(new Date(value));
    const part = name => parts.find(item => item.type === name)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  async function load() {
    if (state) return;
    try {
      const cache = path.join(dataDir, 'usage-v1.json');
      await safeFile(dataDir, cache);
      if ((await lstat(cache)).size > 64 * 1024 * 1024) throw new Error('oversize');
      const value = JSON.parse(await readFile(cache, 'utf8'));
      if (value.version !== 1 || value.timezone !== timezone || !value.files || !value.events || !value.parents ||
        Object.keys(value.events).length > MAX_EVENTS || Object.keys(value.files).length > MAX_FILES) throw new Error('invalid-cache');
      state = value;
    } catch { state = empty(); }
    eventCount = Object.keys(state.events).length;
  }
  async function save() {
    await mkdir(dataDir, { recursive: true });
    if ((await lstat(dataDir)).isSymbolicLink()) throw new Error('unsafe-path');
    const temporary = path.join(dataDir, `usage-${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify(state), { mode: 0o600, flag: 'wx' });
    await rename(temporary, path.join(dataDir, 'usage-v1.json'));
  }
  function line(text, fileState) {
    // Messages, instructions, tool arguments and outputs are never parsed or stored.
    if (!/"type"\s*:\s*"(?:session_meta|turn_context|event_msg)"/.test(text.slice(0, 256))) return;
    if (!text.includes('session_meta') && !text.includes('turn_context') && !/"type"\s*:\s*"token_count"/.test(text)) return;
    let row;
    try { row = JSON.parse(text); } catch { fileState.invalid = true; return; }
    const payload = row.payload;
    if (!payload || typeof payload !== 'object') return;
    if (row.type === 'session_meta') {
      const id = payload.id || payload.session_id;
      if (typeof id === 'string' && id.length < 160) fileState.session = hash(id);
      if (fileState.session && typeof payload.forked_from_id === 'string' && payload.forked_from_id.length < 160)
        state.parents[fileState.session] = hash(payload.forked_from_id);
      if (fileState.session && typeof payload.session_id === 'string' && payload.session_id !== id && payload.session_id.length < 160)
        state.parents[fileState.session] = hash(payload.session_id);
      return;
    }
    if (row.type === 'turn_context') {
      if (modelName(payload.model)) fileState.model = payload.model;
      return;
    }
    if (row.type !== 'event_msg' || payload.type !== 'token_count' || !payload.info) return;
    const total = packed(payload.info.total_token_usage), last = packed(payload.info.last_token_usage);
    if (!total && !last) { fileState.invalid = true; return; }
    if (typeof row.timestamp !== 'string' || row.timestamp.length > 40 || !Number.isFinite(Date.parse(row.timestamp))) { fileState.invalid = true; return; }
    if (Date.parse(row.timestamp) > now().getTime() + 300000) { fileState.invalid = true; return; }
    let usage = last || total;
    if (total && !fileState.previous && last && (total[0] !== last[0] || total[2] !== last[2])) fileState.uncertain = true;
    if (total && fileState.previous) {
      usage = total.every((value, i) => value >= fileState.previous[i])
        ? total.map((value, i) => Math.max(0, value - fileState.previous[i])) : (last || total);
    }
    if (total) fileState.previous = total;
    if (!usage[0] && !usage[2]) return;
    usage[1] = Math.min(usage[1], usage[0]); usage[3] = Math.min(usage[3], usage[2]);
    const fingerprint = hash(JSON.stringify([row.timestamp, fileState.model, total, last]));
    const session = fileState.session;
    const key = hash(session + fingerprint);
    if (!Object.hasOwn(state.events, key)) {
      if (eventCount >= MAX_EVENTS) { fileState.invalid = true; return; }
      state.events[key] = { s: session, x: fingerprint, d: dateKey(row.timestamp), m: fileState.model || 'unknown', u: usage, owners: [fileState.id] };
      eventCount++;
    }
    else if (!state.events[key].owners.includes(fileState.id)) state.events[key].owners.push(fileState.id);
  }
  function snapshot(incomplete, reason, prices, coverage, synchronizedCatalog) {
    const days = new Map(), seen = new Set();
    const rootOf = id => {
      const visited = new Set();
      while (state.parents[id] && !visited.has(id)) { visited.add(id); id = state.parents[id]; }
      return id;
    };
    for (const event of Object.values(state.events)) {
      if (!event || !Array.isArray(event.u) || !event.u.every(number) || !modelName(event.m) || !/^\d{4}-\d{2}-\d{2}$/.test(event.d)) { incomplete = true; continue; }
      const key = rootOf(event.s) + event.x;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!days.has(event.d)) days.set(event.d, new Map());
      const models = days.get(event.d);
      const usage = models.get(event.m) || [0, 0, 0, 0];
      models.set(event.m, usage.map((value, i) => Math.min(Number.MAX_SAFE_INTEGER, value + event.u[i])));
    }
    const packedDays = [...days].sort(([a],[b]) => a.localeCompare(b)).map(([date, models]) => ({ date,
      models: [...models].map(([model, usage]) => {
        const price = resolveReferencePrice(model, prices, synchronizedCatalog?.models);
        const costUsd = price ? ((usage[0] - usage[1]) * price.input + usage[1] * price.cache_read + usage[2] * price.output) / 1e6 : null;
        return { model, inputTokens: usage[0], cachedInputTokens: usage[1], outputTokens: usage[2], totalTokens: usage[0] + usage[2], reasoningTokens: usage[3], costUsd,
          priceBasis: price?.basis || 'unavailable', priceVerifiedAt: price?.verifiedAt || null,
          priceSourceUrl: price?.sourceUrl || null, requests: null };
      }) }));
    return { schemaVersion: 1, status: 'ready', source: 'Prism native logs', collectedBy: 'prism-native',
      scannedAt: state.scannedAt, fetchedAt: now().toISOString(), timezone, incomplete, reason,
      days: packedDays, coverage, officialPricing: { ...(priceSync?.metadata() || {}),
        verifiedAt: OFFICIAL_PRICE_DATE, sourceUrl: OFFICIAL_PRICE_SOURCE, bundledAt: OFFICIAL_PRICE_DATE },
      capabilities: { requests: false, ttft: false, speed: false, quota: false } };
  }
  async function scan({ signal } = {}) {
    await load(); signal?.throwIfAborted();
    const started = Date.now(); let bytes = 0, incomplete = false;
    const inventory = await listLogs(home);
    incomplete ||= inventory.limited;
    const inventoryIds = new Set(inventory.files.map(item => hash(path.relative(home, item.file))));
    function forget(id) {
      for (const [key, event] of Object.entries(state.events)) {
        event.owners = (event.owners || []).filter(owner => owner !== id);
        if (!event.owners.length) { delete state.events[key]; eventCount--; }
      }
      delete state.files[id];
    }
    if (!inventory.limited) for (const id of Object.keys(state.files)) if (!inventoryIds.has(id)) forget(id);
    for (const item of inventory.files) {
      signal?.throwIfAborted();
      const id = hash(path.relative(home, item.file));
      let fileState = state.files[id];
      if (!fileState || fileState.offset > item.size || fileState.identity !== item.identity ||
        (fileState.size === item.size && fileState.mtime !== item.mtime)) {
        if (fileState) forget(id);
        fileState = state.files[id] = { id, offset: 0, identity: item.identity, model: 'unknown', previous: null, session: id, skip: false };
      }
      if (fileState.offset === item.size) { incomplete ||= Boolean(fileState.invalid || fileState.uncertain); continue; }
      if (Date.now() - started > budgetMs || bytes >= budgetBytes) { incomplete = true; continue; }
      let file;
      try {
        await safeFile(home, item.file);
        file = await open(item.file, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
        const checked = await file.stat();
        if (!checked.isFile() || `${checked.dev}:${checked.ino}` !== item.identity) throw new Error('changed-file');
        let carry = Buffer.alloc(0), position = fileState.offset;
        const block = Buffer.alloc(128 * 1024);
        while (position < item.size && Date.now() - started <= budgetMs && bytes < budgetBytes) {
          signal?.throwIfAborted();
          const { bytesRead } = await file.read(block, 0, Math.min(block.length, item.size - position), position);
          if (!bytesRead) break;
          bytes += bytesRead; position += bytesRead;
          const content = Buffer.concat([carry, block.subarray(0, bytesRead)]);
          let cursor = 0, end;
          while ((end = content.indexOf(10, cursor)) !== -1) {
            if (!fileState.skip && end - cursor <= MAX_LINE) line(content.subarray(cursor, end).toString('utf8'), fileState);
            else if (!fileState.skip && /"type"\s*:\s*"(?:session_meta|turn_context|event_msg)"/.test(content.subarray(cursor, cursor + 256).toString('utf8'))) fileState.invalid = true;
            fileState.skip = false; cursor = end + 1;
          }
          carry = content.subarray(cursor);
          fileState.offset = position - carry.length;
          if (carry.length > MAX_LINE || fileState.skip) {
            if (!fileState.skip && /"type"\s*:\s*"(?:session_meta|turn_context|event_msg)"/.test(carry.subarray(0, 256).toString('utf8'))) fileState.invalid = true;
            carry = Buffer.alloc(0); fileState.offset = position; fileState.skip = true;
          }
        }
        fileState.size = item.size; fileState.mtime = item.mtime;
        // A trailing unfinished JSONL row is retried on the next scan.
        incomplete ||= fileState.offset < item.size || Boolean(fileState.invalid || fileState.uncertain);
      } catch (error) { signal?.throwIfAborted(); incomplete = true; }
      finally { await file?.close(); }
    }
    let prices = null;
    try { const file = path.join(dataDir, 'pricing.json'); await safeFile(dataDir, file); if ((await lstat(file)).size < 1024 * 1024) prices = JSON.parse(await readFile(file, 'utf8')); } catch {}
    state.scannedAt = now().toISOString();
    await save();
    const files = Object.values(state.files);
    const coverage = { pendingFiles: files.filter(file => file.offset < (file.size ?? 0)).length,
      invalidFiles: files.filter(file => file.invalid).length, missingBaselines: files.filter(file => file.uncertain).length };
    const notes = [];
    if (coverage.pendingFiles) notes.push('本地日志正在增量扫描，后台会继续补齐。');
    if (coverage.missingBaselines) notes.push('部分旧日志缺少起始累计基线，仅计入可核对的用量。');
    if (coverage.invalidFiles || inventory.limited) notes.push('部分日志格式或访问权限异常，统计可能不完整。');
    const synchronizedCatalog = await priceSync?.getCatalog();
    return snapshot(incomplete, notes.join(' '), prices, coverage, synchronizedCatalog);
  }
  return { loadSnapshot(options) {
    if (!inFlight) inFlight = scan(options).finally(() => { inFlight = null; });
    return inFlight;
  } };
}
