import { lstat, readFile } from 'node:fs/promises';
import { digest, validUsage, validModel, validCount, numericKey, safeLocalPath, MAX_EVENTS } from './usage-store.js';

// Old aggregate totals are not importable evidence. Require source rows to agree
// with every day/model aggregate; copied history at/before fork time is excluded.
export function planLegacyRecovery(document, state, { dateKey, now = new Date() }) {
  if (document?.codex_cache_schema_version !== 6 || !document.files || !document.codex_source_rows ||
      typeof document.files !== 'object' || Array.isArray(document.files) || Object.keys(document.files).length > 20000) throw Error('不支持的旧版数字缓存。');
  const result = { added: 0, tokens: 0, duplicate: 0, heldSources: 0, heldTokens: 0, sourceHash: digest(JSON.stringify(document)), events: {} };
  const known = new Set(Object.values(state.events).map(e => e.n).filter(Boolean));
  const slots = new Set(Object.values(state.events).filter(e=>e.t).map(e=>digest(JSON.stringify([e.t,e.m]))));
  const rootOf = id => { const seen = new Set(); while (state.parents[id] && !seen.has(id)) { seen.add(id); id = state.parents[id]; } return id; };
  const unidentified = new Set(Object.values(state.events).filter(e=>!e.n).map(e=>rootOf(e.s)));
  const existingCount = Object.keys(state.events).length;
  for (const [source, metadata] of Object.entries(document.files)) {
    const rows = document.codex_source_rows[source]?.rows;
    if (!Array.isArray(rows) || !rows.length) continue;
    const session = metadata?.codex_session_id, start = Date.parse(metadata?.codex_fork_timestamp);
    const aggregates = new Map(), expected = new Map(); let invalid = rows.length > MAX_EVENTS || typeof session !== 'string' || !session.length || session.length > 160 || !Number.isFinite(start);
    if (typeof session === 'string' && unidentified.has(rootOf(digest(session)))) invalid = true;
    for (const [day, models] of Object.entries(metadata?.days || {})) for (const [model, usage] of Object.entries(models || {})) {
      const u = Array.isArray(usage) ? [usage[0],usage[1],usage[2],usage[3]??0] : null;
      if (!validUsage(u)) { invalid = true; continue; } expected.set(day + '/' + model, u);
    }
    const candidates = [];
    for (const row of rows) {
      const u = [row.input,row.cached,row.output,row.reasoning??0], time = Date.parse(row.timestamp);
      if (!validUsage(u) || !validModel(row.model) || typeof row.timestamp !== 'string' || row.timestamp.length > 40 ||
          !Number.isFinite(time) || time <= start || time > now.getTime() + 300000 || dateKey(row.timestamp) !== row.day_key || !validCount(row.source_end_offset)) { invalid = true; continue; }
      const key = row.day_key + '/' + row.model, prior = aggregates.get(key) || [0,0,0,0];
      aggregates.set(key, prior.map((v,i)=>v+u[i]));
      candidates.push({ s:digest(session), x:numericKey(row.timestamp,row.model,u), n:numericKey(row.timestamp,row.model,u),
        t:row.timestamp, d:row.day_key, m:row.model, u, owners:[], r:true });
    }
    if (expected.size !== aggregates.size || [...expected].some(([key,u])=>JSON.stringify(u)!==JSON.stringify(aggregates.get(key)))) invalid = true;
    if (invalid) { result.heldSources++; result.heldTokens += candidates.reduce((s,e)=>s+e.u[0]+e.u[2],0); continue; }
    for (const e of candidates) {
      const slot = digest(JSON.stringify([e.t,e.m]));
      if (known.has(e.n)) { result.duplicate++; continue; }
      // Same exact timestamp/model with different numeric evidence is ambiguous.
      if (slots.has(slot)) { result.heldSources++; result.heldTokens += e.u[0]+e.u[2]; continue; }
      const key = digest(e.s + 'recovered' + e.n);
      if (existingCount + result.added >= MAX_EVENTS) throw Error('历史事件达到上限，未执行导入。');
      result.events[key] = e; known.add(e.n); slots.add(slot); result.added++; result.tokens += e.u[0]+e.u[2];
    }
  }
  return result;
}

export async function readLegacyUsage(filename) {
  await safeLocalPath(filename);
  const stat = await lstat(filename);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw Error('旧版数字缓存文件过大或无效。');
  return JSON.parse((await readFile(filename, 'utf8')).replace(/^\uFEFF/, ''));
}
