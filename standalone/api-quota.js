/* sub2api protocol adapted from nesszer/Win-CodexBar (MIT).
 * See LICENSE-WIN-CODEXBAR and docs/wiki/API-Quotas.md. */
const MAX_BODY = 256 * 1024;
const number = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const text = (value, max = 80) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '';

export function quotaUrl(raw) {
  if (typeof raw !== 'string' || raw.length > 2048 || /[%\\\s]/.test(raw)) throw Error('url');
  const url = new URL(raw);
  const loopback = url.hostname === 'localhost' || url.hostname === '[::1]' || /^127\.(\d{1,3}\.){2}\d{1,3}$/.test(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password || url.search || url.hash) throw Error('url');
  let base = url.pathname.replace(/\/+$/, '');
  if (!base.endsWith('/v1/usage')) base += base.endsWith('/v1') ? '/usage' : '/v1/usage';
  url.pathname = base; return url;
}
function window(label, row, unit) {
  if (!row || typeof row !== 'object') return null;
  const used = number(row.used), limit = number(row.limit), remaining = number(row.remaining);
  if (used === null && limit === null && remaining === null) return null;
  return { label, used, limit, remaining, unit, resetAt: date(row.reset_at),
    percent: used !== null && limit > 0 ? Math.min(100, used / limit * 100) : null };
}
function totals(row) {
  if (!row || typeof row !== 'object') return null;
  const result = { requests: number(row.requests), tokens: number(row.total_tokens), cost: number(row.actual_cost) };
  return Object.values(result).some(value => value !== null) ? result : null;
}
export function parseSub2Api(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('format');
  if (value.isValid === false) throw Error('auth');
  const unit = /^[A-Za-z0-9 _-]{1,16}$/.test(value.unit || value.quota?.unit || '') ? (value.unit || value.quota.unit) : 'USD';
  const windows = [];
  const quota = window('总额度', value.quota, unit); if (quota) windows.push(quota);
  if (value.subscription && typeof value.subscription === 'object') {
    for (const [prefix, label] of [['daily', '每日套餐'], ['weekly', '每周套餐'], ['monthly', '每月套餐']]) {
      const item = window(label, { used: value.subscription[prefix + '_usage_usd'], limit: value.subscription[prefix + '_limit_usd'] }, 'USD');
      if (item) windows.push(item);
    }
  }
  for (const row of (Array.isArray(value.rate_limits) ? value.rate_limits.slice(0, 12) : [])) {
    const item = window(text(row?.window, 24) || '周期额度', row, unit); if (item) windows.push(item);
  }
  const balance = number(value.balance) ?? (!quota && !value.subscription ? number(value.remaining) : null);
  const today = totals(value.usage?.today), total = totals(value.usage?.total);
  if (!windows.length && balance === null && !today && !total) throw Error('unsupported');
  return { unit, mode: text(value.mode), plan: text(value.planName), windows, balance, today, total,
    expiresAt: date(value.subscription?.expires_at) || date(value.expires_at) };
}
async function json(response) {
  if (Number(response.headers.get('content-length')) > MAX_BODY) throw Error('format');
  if (!response.body) throw Error('format');
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try { for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength;
    if (size > MAX_BODY) throw Error('format'); chunks.push(value); }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally { await reader.cancel().catch(() => {}); }
}
const errors = { auth: '密钥被拒绝，请在 Prism 中检查或更新。', unsupported: '服务未返回受支持的 sub2api 额度数据。',
  format: '额度响应格式不正确或超出大小限制。', rate: '请求过于频繁，请稍后刷新。', missing: '此地址未提供 /v1/usage，请确认服务类型和地址。' };

export function createApiQuotas({ fetchImpl = globalThis.fetch, now = () => Date.now(), signal, onChange = () => {} } = {}) {
  let profiles = [], activeId = '', generation = 0, pending;
  const attempts = new Map();
  const results = new Map();
  function snapshot() {
    return { version: 1, activeId, accounts: profiles.map(({ id, name, baseUrl }) => ({ id, name, baseUrl,
      active: id === activeId, ...(results.get(id) || { status: 'pending', message: '等待查询', data: null, refreshedAt: null }) })) };
  }
  function configure(value) {
    if (!Array.isArray(value?.profiles) || value.profiles.length > 50) throw Error('profiles');
    const ids = new Set();
    const next = value.profiles.map(row => {
      if (!/^[a-f0-9-]{36}$/.test(row.id || '') || ids.has(row.id) || typeof row.key !== 'string' || !row.key.trim() || row.key.length > 4096 || /[\s\x00-\x1f\x7f]/.test(row.key)) throw Error('profile');
      ids.add(row.id); const url = quotaUrl(row.baseUrl);
      if (row.key.length >= 6 && (String(row.name).includes(row.key) || url.href.includes(row.key))) throw Error('profile');
      return { id: row.id, name: text(row.name).trim() || 'API', baseUrl: url.href, key: row.key };
    });
    for (const old of profiles) if (!next.some(row => row.id === old.id && row.key === old.key && row.baseUrl === old.baseUrl)) results.delete(old.id);
    const changed = next.some(row => !profiles.some(old => old.id === row.id && old.key === row.key && old.baseUrl === row.baseUrl)) || next.length !== profiles.length;
    profiles = next; activeId = ids.has(value.activeId) ? value.activeId : ''; if (changed) { generation++; attempts.clear(); }
    onChange(snapshot());
  }
  function mark(id) {
    if (id !== '' && !profiles.some(row => row.id === id)) throw Error('account');
    activeId = id; onChange(snapshot()); return snapshot();
  }
  async function refresh({ force = false, id } = {}) {
    if (pending) { await pending; return refresh({ force, id }); }
    const epoch = generation;
    const queue = profiles.filter(row => (!id || row.id === id) && (!attempts.has(row.id) || now() - attempts.get(row.id) >= (force ? 10000 : 300000)));
    for (const row of queue) attempts.set(row.id, now());
    pending = (async () => {
      async function worker() {
        for (let profile; (profile = queue.shift());) {
          const previous = results.get(profile.id);
          if (epoch !== generation) return;
          results.set(profile.id, { ...previous, status: 'loading', message: '正在刷新', data: previous?.data || null }); onChange(snapshot());
          let result;
          try {
            const url = quotaUrl(profile.baseUrl); url.searchParams.set('days', '30'); url.searchParams.set('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
            const timeout = AbortSignal.timeout(15000);
            const response = await fetchImpl(url, { method: 'GET', headers: { Authorization: 'Bearer ' + profile.key, Accept: 'application/json' },
              redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
            if (!response.ok) {
              await response.body?.cancel().catch(() => {});
              if ([401, 403].includes(response.status)) throw Error('auth');
              if (response.status === 429) throw Error('rate');
              if (response.status === 404) throw Error('missing');
              throw Error('network');
            }
            let payload; try { payload = await json(response); } catch { throw Error('format'); }
            const data = parseSub2Api(payload);
            // Never forward strings containing the credential, even if a hostile server echoes it.
            if (JSON.stringify(data).includes(profile.key)) throw Error('format');
            result = { status: 'ready', message: '服务商返回的额度与用量', data, refreshedAt: new Date(now()).toISOString() };
          } catch (error) {
            result = { status: 'error', message: errors[error.message] || '额度查询未完成，请检查网络和地址后重试。',
              data: previous?.data || null, refreshedAt: previous?.refreshedAt || null };
          }
          if (epoch === generation) { results.set(profile.id, result); onChange(snapshot()); }
        }
      }
      await Promise.all([worker(), worker(), worker()]); return snapshot();
    })().finally(() => { pending = null; });
    return pending;
  }
  return { configure, mark, snapshot, refresh };
}
