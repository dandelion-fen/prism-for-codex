import { lstat, readFile, mkdir, open, rename, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

export const MAX_EVENTS = 200000, MAX_FILES = 20000;
export const digest = value => createHash('sha256').update(value).digest('hex');
export const validCount = n => Number.isSafeInteger(n) && n >= 0;
export const validHash = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
export const validModel = s => typeof s === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/+@-]{0,119}$/.test(s);
export const validDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
export const validUsage = u => Array.isArray(u) && u.length === 4 && u.every(validCount) && u[1] <= u[0] && u[3] <= u[2] && validCount(u[0] + u[2]);
export const numericKey = (timestamp, model, usage) => digest(JSON.stringify([timestamp, model, usage]));
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const MAX_BYTES = 64 * 1024 * 1024;

export async function safeLocalPath(filename) {
  if (!path.isAbsolute(filename) || /^\\\\/.test(filename)) throw Error('usage-path');
  const resolved = path.resolve(filename), root = path.parse(resolved).root;
  let current = root;
  for (const part of resolved.slice(root.length).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    if ((await lstat(current)).isSymbolicLink()) throw Error('usage-path-link');
  }
  return resolved;
}

export function validateUsageState(value, timezone) {
  if (![1, 2].includes(value?.version) || value.timezone !== timezone ||
      !object(value.events) || !object(value.files) || !object(value.parents) ||
      Object.keys(value.events).length > MAX_EVENTS || Object.keys(value.files).length > MAX_FILES ||
      Object.keys(value.parents).length > MAX_FILES) throw Error('usage-state');
  const state = { version: 2, timezone, files: {}, events: {}, parents: {}, conflicts: {}, scannedAt: value.scannedAt || null };
  if (state.scannedAt !== null && (typeof state.scannedAt !== 'string' || !Number.isFinite(Date.parse(state.scannedAt)))) throw Error('usage-scan-date');
  for (const [id, f] of Object.entries(value.files)) {
    if (!validHash(id) || !object(f) || !validCount(f.offset) || !validHash(f.session) || !validModel(f.model) ||
        (f.previous !== null && !validUsage(f.previous)) || typeof f.identity !== 'string' || f.identity.length > 100 ||
        (f.g !== undefined && !validHash(f.g))) throw Error('usage-file');
    state.files[id] = { id, g: f.g || id, offset: f.offset, identity: f.identity, model: f.model, previous: f.previous, session: f.session,
      skip: f.skip === true, invalid: f.invalid === true, uncertain: f.uncertain === true, missing: f.missing === true,
      ...(validCount(f.size) ? { size: f.size } : {}), ...(Number.isFinite(f.mtime) ? { mtime: f.mtime } : {}) };
  }
  for (const [id, e] of Object.entries(value.events)) {
    if (!validHash(id) || !object(e) || !validHash(e.s) || !validHash(e.x) || !validUsage(e.u) || !validDate(e.d) || !validModel(e.m) ||
        !Array.isArray(e.owners) || e.owners.length > MAX_FILES || !e.owners.every(validHash) ||
        (e.t !== undefined && (typeof e.t !== 'string' || e.t.length > 40 || !Number.isFinite(Date.parse(e.t)))) ||
        (e.n !== undefined && !validHash(e.n))) throw Error('usage-event');
    state.events[id] = { s: e.s, x: e.x, d: e.d, m: e.m, u: [...e.u], owners: [...new Set(e.owners)],
      ...(e.t ? { t: e.t, n: numericKey(e.t, e.m, e.u) } : {}), ...(e.r === true ? { r: true } : {}) };
  }
  for (const [child, parent] of Object.entries(value.parents)) {
    if (!validHash(child) || !validHash(parent) || child === parent) throw Error('usage-parent');
    state.parents[child] = parent;
  }
  const resolved = new Set();
  for (const start of Object.keys(state.parents)) {
    const visited = new Set(); let current = start;
    while (state.parents[current] && !resolved.has(current)) {
      if (visited.has(current)) throw Error('usage-parent-cycle');
      visited.add(current); current = state.parents[current];
    }
    for (const id of visited) resolved.add(id);
  }
  if (object(value.conflicts)) for (const id of Object.keys(value.conflicts).slice(0, MAX_EVENTS)) {
    if (!validHash(id)) throw Error('usage-conflict'); state.conflicts[id] = true;
  }
  return state;
}

export function createUsageStore({ dataDir, timezone, now }) {
  const filename = path.join(dataDir, 'usage-v2.json'), backups = path.join(dataDir, 'usage-backups');
  let previous = null;
  const health = { enabled: true, recoveredFromBackup: false, lastBackupAt: null, error: false };
  async function folder() { await mkdir(dataDir, { recursive: true }); await safeLocalPath(dataDir); await mkdir(backups, { recursive: true }); await safeLocalPath(backups); }
  async function read(file) {
    await safeLocalPath(file); const stat = await lstat(file);
    if (!stat.isFile() || stat.size > MAX_BYTES) throw Error('usage-size');
    const text = await readFile(file, 'utf8');
    const parsed = JSON.parse(text), state = validateUsageState(parsed, timezone);
    if (parsed.version === 1) for (const f of Object.values(state.files)) { f.offset = 0; f.previous = null; f.skip = false; }
    return { text, state };
  }
  async function atomic(file, text, exclusive = false) {
    try { await safeLocalPath(file); if (exclusive) return; } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const temporary = path.join(path.dirname(file), 'usage-' + randomUUID() + '.tmp');
    let handle;
    try {
      handle = await open(temporary, 'wx', 0o600); await handle.writeFile(text); await handle.sync(); await handle.close(); handle = null;
      await rename(temporary, file);
    } finally { await handle?.close(); await rm(temporary, { force: true }).catch(() => {}); }
  }
  async function preserve(text, label) {
    await folder();
    const file = path.join(backups, `usage-${label}-${digest(text)}.json`);
    await atomic(file, text, true); health.lastBackupAt = now().toISOString();
  }
  return {
    health,
    async load() {
      await folder(); let failure;
      try { const found = await read(filename); previous = found.text; return found.state; }
      catch (e) { failure = e; }
      const candidates = (await readdir(backups)).filter(n => /^usage-(?:v2-previous|v2-\d{4}-\d{2}-\d{2}|before-(?:migration|recovery)-[a-f0-9]{64})\.json$/.test(n));
      const valid = [];
      for (const name of candidates) try { const found = await read(path.join(backups, name)); valid.push(found); } catch {}
      valid.sort((a,b) => Date.parse(b.state.scannedAt || 0) - Date.parse(a.state.scannedAt || 0) || Object.keys(b.state.events).length - Object.keys(a.state.events).length);
      if (valid.length) {
        if (failure.code !== 'ENOENT') {
          await safeLocalPath(filename);
          if ((await lstat(filename)).size > MAX_BYTES) throw Error('usage-size');
          const bad = await readFile(filename, 'utf8'); await preserve(bad, 'invalid');
        }
        health.recoveredFromBackup = true; previous = valid[0].text; return valid[0].state;
      }
      if (failure.code !== 'ENOENT') throw Error('历史账本损坏且无可用备份，原文件已保留。');
      if (candidates.length) throw Error('历史账本缺失且备份无效，未创建空白账本。');
      try {
        const found = await read(path.join(dataDir, 'usage-v1.json'));
        await preserve(found.text, 'before-migration');
        return found.state;
      } catch (e) { if (e.code !== 'ENOENT') throw e; }
      return { version: 2, timezone, files: {}, events: {}, parents: {}, conflicts: {}, scannedAt: null };
    },
    async checkpoint(state) { await preserve(JSON.stringify(validateUsageState(state, timezone)), 'before-recovery'); },
    async recoveryReport(report) {
      await folder();
      const { added, tokens, duplicate, heldSources, heldTokens, sourceHash } = report;
      if (!validHash(sourceHash) || ![added,tokens,duplicate,heldSources,heldTokens].every(validCount)) throw Error('usage-recovery-report');
      await atomic(path.join(dataDir, 'usage-recovery-last.json'), JSON.stringify({ version:1, createdAt:now().toISOString(),
        added,tokens,duplicate,heldSources,heldTokens,sourceHash },null,2));
    },
    async save(state) {
      await folder();
      const text = JSON.stringify(validateUsageState(state, timezone));
      if (Buffer.byteLength(text) > MAX_BYTES) throw Error('usage-state-size');
      try {
        if (previous) await atomic(path.join(backups, 'usage-v2-previous.json'), previous);
        const day = new Intl.DateTimeFormat('sv-SE', { timeZone: timezone }).format(now());
        await atomic(path.join(backups, `usage-v2-${day}.json`), previous || text, true);
        health.lastBackupAt = now().toISOString(); health.error = false;
      } catch { health.error = true; throw Error('历史备份写入失败，未替换已有账本。'); }
      await atomic(filename, text); previous = text;
      const daily = (await readdir(backups)).filter(n => /^usage-v2-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().reverse();
      for (const name of daily.slice(14)) { const file = path.join(backups, name); await safeLocalPath(file); await rm(file); }
    },
  };
}
