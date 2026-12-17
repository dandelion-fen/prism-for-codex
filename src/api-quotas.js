import './api-quotas.css';

const count = value => value == null ? '—' : new Intl.NumberFormat('zh-CN').format(value);
const money = (value, unit = 'USD') => value == null ? '—' : unit === 'USD' ? '$' + value.toFixed(2) : value.toFixed(2) + ' ' + unit;
const time = value => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('zh-CN') : '尚未成功查询';

export function createApiQuotaPanel({ root, invoke, document: doc = globalThis.document } = {}) {
  let overlay, body, returnFocus, disposed = false, epoch = 0;
  const events = new AbortController();
  function node(tag, className, value) { const n = doc.createElement(tag); n.className = className; if (value !== undefined) n.textContent = value; return n; }
  function button(label, handler) { const n = node('button', 'pl-quota-button', label); n.type = 'button'; n.addEventListener('click', handler); return n; }
  async function action(method, params) {
    try { await invoke(method, params); await load(); }
    catch { if (body && !disposed) body.prepend(node('p', 'pl-quota-error', '操作未完成，请检查 Prism 后台连接后重试。')); }
  }
  function render(value) {
    if (!body) return; const hadFocus = body.contains(doc.activeElement); body.replaceChildren();
    const accounts = Array.isArray(value?.accounts) ? value.accounts.slice(0, 50) : [];
    if (!accounts.length) body.append(node('p', 'pl-quota-empty', '还没有添加 API。点击「管理 API」在 Prism 窗口填写名称、服务地址和密钥。支持提供 sub2api /v1/usage 的服务。'));
    for (const row of accounts) {
      const card = node('article', 'pl-quota-card'); card.dataset.active = String(row.active === true);
      const head = node('div', 'pl-quota-card-head'); head.append(node('h3', '', row.name));
      if (row.active) head.append(node('span', 'pl-quota-current', '● 当前使用 · 手动标记'));
      card.append(head, node('p', 'pl-quota-address', row.baseUrl));
      const data = row.data;
      card.append(node('p', row.status === 'error' ? 'pl-quota-error' : 'pl-quota-state',
        (row.status === 'error' ? '查询失败 · ' : '') + (row.message || '等待查询') + (row.status === 'error' && data ? ' · 以下为上次成功数据' : '')
        + ' · 最近成功：' + time(row.refreshedAt)));
      if (data) {
        if (data.plan || data.mode) card.append(node('p', 'pl-quota-plan', [data.plan, data.mode].filter(Boolean).join(' · ')));
        for (const w of data.windows || []) {
          const item = node('div', 'pl-quota-window');
          item.append(node('div', 'pl-quota-window-title', w.label), node('strong', '', money(w.used, w.unit) + ' / ' + money(w.limit, w.unit)));
          const detail = node('span', 'pl-quota-window-detail', '剩余 ' + money(w.remaining, w.unit) + (w.percent != null ? ' · ' + w.percent.toFixed(1) + '% 已用' : ' · 上限或已用量未提供'));
          item.append(detail);
          if (w.percent != null) { const progress = node('progress', 'pl-quota-progress'); progress.max = 100; progress.value = w.percent; progress.setAttribute('aria-label', w.label + ' 已用百分比'); item.append(progress); }
          if (w.resetAt) item.append(node('span', 'pl-quota-window-detail', '重置：' + time(w.resetAt)));
          card.append(item);
        }
        if (data.balance != null) card.append(node('p', 'pl-quota-balance', '余额 ' + money(data.balance, data.unit)));
        const totals = node('div', 'pl-quota-totals');
        for (const [field, label] of [['today', '今日'], ['total', '累计']]) {
          const t = data[field], item = node('div', ''); item.append(node('strong', '', label),
            node('p', '', t ? count(t.requests) + ' 次请求 · ' + count(t.tokens) + ' Token · ' + money(t.cost, data.unit) : '服务未提供'));
          totals.append(item);
        }
        card.append(totals);
        if (data.expiresAt) card.append(node('p', 'pl-quota-state', '到期：' + time(data.expiresAt)));
      }
      const actions = node('div', 'pl-quota-actions');
      const refresh = button('刷新此 API', () => void action('quota.refresh', { id: row.id })); refresh.disabled = row.status === 'loading'; actions.append(refresh);
      const mark = button(row.active ? '已标记使用' : '标记当前使用', () => void action('quota.mark', { id: row.id })); mark.disabled = row.active; actions.append(mark);
      card.append(actions); body.append(card);
    }
    if (hadFocus) body.parentElement.focus();
  }
  async function load() { const current = ++epoch; try { const result = await invoke('quota.snapshot'); if (current === epoch && body && !disposed) render(result); }
    catch { if (current === epoch && body) body.replaceChildren(node('p', 'pl-quota-error', 'API 额度后台暂未连接，请检查 Prism 是否运行。')); } }
  function close() { ++epoch; overlay?.remove(); overlay = body = null; returnFocus?.focus?.(); }
  function open() {
    if (disposed || overlay) return; returnFocus = doc.activeElement;
    overlay = node('div', 'pl-overlay pl-quota-overlay'); const panel = node('section', 'pl-quota-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Prism API 额度'); panel.tabIndex = -1;
    const header = node('header', 'pl-quota-header'); header.append(node('h2', '', 'API 额度'), button('关闭 API 额度', close));
    const actions = node('div', 'pl-quota-actions'); actions.append(button('管理 API', () => void action('quota.manage')), button('刷新全部', () => void action('quota.refresh')),
      button('清除当前标记', () => void action('quota.mark', { id: '' })));
    body = node('div', 'pl-quota-body'); body.append(node('p', 'pl-quota-empty', '正在读取 API 额度…'));
    panel.append(header, node('p', 'pl-quota-note', '服务商返回的真实额度与用量 · 每 5 分钟更新。当前使用为手动标记，不会切换 Codex 配置。密钥只在 Prism 原生窗口输入。'), actions, body,
      node('p', 'pl-quota-note', '这里的服务商额度与本机 Token / 官方参考费用分别统计。未提供的数据以 — 显示，无法据此认定为零或无限额度。'));
    overlay.append(panel); root.append(overlay); panel.focus();
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'Tab') { const items = [...panel.querySelectorAll('button:not(:disabled)')]; const first = items[0], last = items.at(-1);
        if (event.shiftKey && (doc.activeElement === first || doc.activeElement === panel)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first?.focus(); } }
    }); void load();
  }
  doc.addEventListener('prism:quotas-updated', () => { if (overlay) void load(); }, { signal: events.signal });
  return { open, close, dispose() { disposed = true; events.abort(); close(); } };
}
