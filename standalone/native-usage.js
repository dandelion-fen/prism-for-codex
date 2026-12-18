// Prism-owned local scanner. Only numeric usage, model names and hashed IDs persist.
import { constants } from 'node:fs';
import { lstat, open, realpath, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { resolveReferencePrice, OFFICIAL_PRICE_DATE, OFFICIAL_PRICE_SOURCE } from './official-prices.js';
import { createUsageStore, numericKey, MAX_EVENTS, MAX_FILES } from './usage-store.js';
import { planLegacyRecovery, readLegacyUsage } from './usage-recovery.js';
import { createBackupManager } from './backup-manager.js';

const MAX_LINE = 2 * 1024 * 1024;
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
  let state, inFlight, recoveryFlight, eventCount = 0;
  const store = createUsageStore({ dataDir, timezone, now });
  const recoveredKeys = new Map();
  const recoveredSlots = new Map();
  const slots = new Map();
  function indexRecovery() {
    recoveredKeys.clear(); recoveredSlots.clear(); slots.clear();
    for (const [key,e] of Object.entries(state.events)) {
      if (e.r && e.n) { recoveredKeys.set(e.n, key); recoveredSlots.set(hash(JSON.stringify([e.t,e.m])), key); }
      if (e.t && !e.r) slots.set(hash(JSON.stringify([e.s,e.t,e.m])), key);
    }
  }
  const dateKey = value => {
    const parts = dateFormatter.formatToParts(new Date(value));
    const part = name => parts.find(item => item.type === name)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  async function load() {
    if (state) return;
    state = await store.load();
    eventCount = Object.keys(state.events).length;
    indexRecovery();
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
      if (fileState.session && typeof payload.forked_from_id === 'string' && payload.forked_from_id !== id && payload.forked_from_id.length < 160)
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
    const numeric = numericKey(row.timestamp, fileState.model || 'unknown', usage), owner = fileState.g || fileState.id;
    const slot = hash(JSON.stringify([session,row.timestamp,fileState.model || 'unknown']));
    const existing = slots.get(slot);
    if (existing && existing !== key) {
      const e = state.events[existing];
      if (e.n !== numeric) { state.conflicts[hash(slot + numeric)] = true; return; }
      if (!e.owners.includes(owner)) e.owners.push(owner);
      return;
    }
    const recovered = recoveredKeys.get(numeric);
    const conflictingRecovery = recoveredSlots.get(hash(JSON.stringify([row.timestamp,fileState.model || 'unknown'])));
    if (conflictingRecovery && !recovered) {
      state.conflicts[hash(slot + numeric)] = true; return;
    }
    if (recovered && recovered !== key) {
      const e = state.events[recovered];
      if (!e.owners.includes(owner)) e.owners.push(owner);
      return;
    }
    if (!Object.hasOwn(state.events, key)) {
      if (eventCount >= MAX_EVENTS) { fileState.invalid = true; return; }
      state.events[key] = { s: session, x: fingerprint, d: dateKey(row.timestamp), m: fileState.model || 'unknown', u: usage,
        t: row.timestamp, n: numeric, owners: [owner] };
      slots.set(slot, key);
      eventCount++;
    }
    else {
      const e = state.events[key];
      if (!e.owners.includes(owner)) e.owners.push(owner);
      // A rewritten file can change its preceding baseline. Keep the confirmed
      // value and disclose disagreement rather than silently lowering history.
      if (JSON.stringify(e.u) !== JSON.stringify(usage)) state.conflicts[key] = true;
      else { e.t = row.timestamp; e.n = numeric; slots.set(slot, key); }
    }
  }
  function snapshot(incomplete, reason, prices, coverage, synchronizedCatalog) {
    const days = new Map();
    const availableOwners = new Set(Object.values(state.files).filter(f=>!f.missing).map(f=>f.g || f.id));
    const nativeSignatures = new Set(Object.values(state.events).filter(e=>!e.r && e.n).map(e=>e.n));
    coverage.retainedEvents = 0; coverage.retainedTokens = 0; coverage.recoveredEvents = 0;
    const rootOf = id => {
      const visited = new Set();
      while (state.parents[id] && !visited.has(id)) { visited.add(id); id = state.parents[id]; }
      return id;
    };
    // Both the original v1 fingerprint and the enriched numeric identity remain
    // aliases. This bridges missing v1 parents with reread fork copies.
    const events = [], links = [], aliases = new Map();
    const find = id => { while (links[id] !== id) { links[id] = links[links[id]]; id = links[id]; } return id; };
    for (const event of Object.values(state.events)) {
      if (!event || !Array.isArray(event.u) || !event.u.every(number) || !modelName(event.m) || !/^\d{4}-\d{2}-\d{2}$/.test(event.d)) { incomplete = true; continue; }
      if (event.r && nativeSignatures.has(event.n)) continue;
      const id = events.length, root = rootOf(event.s);
      events.push(event); links.push(id);
      for (const key of [root + ':x:' + event.x, ...(event.n ? [root + ':n:' + event.n] : [])]) {
        if (aliases.has(key)) links[find(id)] = find(aliases.get(key));
        else aliases.set(key, id);
      }
    }
    const groups = new Map();
    events.forEach((event,id)=>{
      const key = find(id), group = groups.get(key);
      if (!group) groups.set(key, { event, owners:new Set(event.owners) });
      else for (const owner of event.owners) group.owners.add(owner);
    });
    for (const {event,owners} of groups.values()) {
      if (!days.has(event.d)) days.set(event.d, new Map());
      const models = days.get(event.d);
      const retained = ![...owners].some(id=>availableOwners.has(id)), tokens = event.u[0]+event.u[2];
      if (retained) { coverage.retainedEvents++; coverage.retainedTokens += tokens; }
      if (event.r) coverage.recoveredEvents++;
      const amounts = [...event.u,retained?tokens:0,event.r?tokens:0];
      const usage = models.get(event.m) || [0, 0, 0, 0, 0, 0];
      models.set(event.m, usage.map((value, i) => Math.min(Number.MAX_SAFE_INTEGER, value + amounts[i])));
    }
    const packedDays = [...days].sort(([a],[b]) => a.localeCompare(b)).map(([date, models]) => ({ date,
      models: [...models].map(([model, usage]) => {
        const price = resolveReferencePrice(model, prices, synchronizedCatalog?.models);
        const costUsd = price ? ((usage[0] - usage[1]) * price.input + usage[1] * price.cache_read + usage[2] * price.output) / 1e6 : null;
        return { model, inputTokens: usage[0], cachedInputTokens: usage[1], outputTokens: usage[2], totalTokens: usage[0] + usage[2], reasoningTokens: usage[3], costUsd,
          retainedTokens: usage[4], recoveredTokens: usage[5],
          priceBasis: price?.basis || 'unavailable', priceVerifiedAt: price?.verifiedAt || null,
          priceSourceUrl: price?.sourceUrl || null, requests: null };
      }) }));
    return { schemaVersion: 1, status: 'ready', source: 'Prism native logs', collectedBy: 'prism-native',
      scannedAt: state.scannedAt, fetchedAt: now().toISOString(), timezone, incomplete, reason,
      days: packedDays, coverage, history: { ...store.health, retainedEvents: coverage.retainedEvents,
        retainedTokens: coverage.retainedTokens, missingSources: coverage.missingSources, recoveredEvents: coverage.recoveredEvents,
        conflicts: coverage.conflicts }, officialPricing: { ...(priceSync?.metadata() || {}),
        verifiedAt: OFFICIAL_PRICE_DATE, sourceUrl: OFFICIAL_PRICE_SOURCE, bundledAt: OFFICIAL_PRICE_DATE },
      capabilities: { requests: false, ttft: false, speed: false, quota: false } };
  }
  async function scan({ signal } = {}) {
    await load(); signal?.throwIfAborted();
    const started = Date.now(); let bytes = 0, incomplete = false;
    const inventory = await listLogs(home);
    incomplete ||= inventory.limited;
    const inventoryIds = new Set(inventory.files.map(item => hash(path.relative(home, item.file))));
    // Keep the previous missing flag until the returned file is reconciled. A
    // recreated file can reuse an inode and grow past the old offset, so identity
    // and size alone do not prove that appending from that offset is valid.
    if (!inventory.limited) for (const [id,f] of Object.entries(state.files)) if(!inventoryIds.has(id))f.missing=true;
    for (const item of inventory.files) {
      signal?.throwIfAborted();
      const id = hash(path.relative(home, item.file));
      let fileState = state.files[id];
      if (!fileState || fileState.missing || fileState.offset > item.size || fileState.identity !== item.identity ||
        (fileState.size === item.size && fileState.mtime !== item.mtime)) {
        if (!fileState && Object.keys(state.files).length >= MAX_FILES) { incomplete = true; continue; }
        const generation = fileState ? hash(id + ':' + item.identity + ':' + item.size + ':' + item.mtime) : id;
        fileState = state.files[id] = { id, g: generation, offset: 0, identity: item.identity, model: 'unknown', previous: null, session: id, skip: false };
      }
      fileState.missing = false;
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
    await store.save(state);
    const files = Object.values(state.files);
    const coverage = { pendingFiles: files.filter(file => !file.missing && file.offset < (file.size ?? 0)).length,
      invalidFiles: files.filter(file => file.invalid && !file.missing).length, missingBaselines: files.filter(file => file.uncertain && !file.missing).length,
      missingSources: files.filter(f=>f.missing).length, conflicts: Object.keys(state.conflicts).length };
    const notes = [];
    if (coverage.pendingFiles) notes.push('本地日志正在增量扫描，后台会继续补齐。');
    if (coverage.missingBaselines) notes.push('部分旧日志缺少起始累计基线，仅计入可核对的用量。');
    if (coverage.invalidFiles || inventory.limited) notes.push('部分日志格式或访问权限异常，统计可能不完整。');
    if (coverage.conflicts) { notes.push('重写日志与已确认历史不一致，已保留原统计供核查。'); incomplete = true; }
    const synchronizedCatalog = await priceSync?.getCatalog();
    return snapshot(incomplete, notes.join(' '), prices, coverage, synchronizedCatalog);
  }
  function loadSnapshot(options) {
    if (recoveryFlight) return recoveryFlight.then(()=>loadSnapshot(options));
    if (!inFlight) inFlight = scan(options).finally(() => { inFlight = null; });
    return inFlight;
  }
  let maintenanceFlight=null;
  const backups=createBackupManager({dataDir,timezone,now,getState:async()=>{await load();return state;},commit:async merged=>{
    await store.checkpoint(state);await store.save(merged);state=merged;eventCount=Object.keys(state.events).length;indexRecovery();
  }});
  const maintenance=async(method,value)=>{
    if(inFlight||recoveryFlight||maintenanceFlight)throw Error('正在扫描或恢复，请稍后重试。');
    maintenanceFlight=backups[method](value);try{return await maintenanceFlight;}finally{maintenanceFlight=null;}
  };
  const regularSnapshot=loadSnapshot;
  return { loadSnapshot(options){return maintenanceFlight?maintenanceFlight.then(()=>regularSnapshot(options)):regularSnapshot(options);},
    listBackups:()=>maintenance('list'),previewBackup:name=>maintenance('preview',name),restoreBackup:token=>maintenance('restore',token),
    recoverLegacy(filename, { preview = false } = {}) {
    if (inFlight || recoveryFlight || maintenanceFlight) return Promise.reject(Error('正在扫描或恢复，请稍后重试。'));
    recoveryFlight = (async () => {
      await scan();
      if (Object.values(state.files).some(f=>!f.missing && f.offset < (f.size??0))) throw Error('请先等待日志补扫完成再恢复。');
      const document = await readLegacyUsage(filename);
      const plan = planLegacyRecovery(document, state, { dateKey, now: now() });
      const { events, ...report } = plan;
      if (!preview && report.added) {
        await store.checkpoint(state);
        const merged = { ...state, events: { ...state.events, ...events } };
        await store.save(merged); state = merged; eventCount = Object.keys(state.events).length; indexRecovery();
      }
      if (!preview) await store.recoveryReport(report);
      return { ...report, preview };
    })().finally(()=>{recoveryFlight=null;});
    return recoveryFlight;
  } };
}
