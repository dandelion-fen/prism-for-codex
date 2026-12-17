const finite = value => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Use the tightest known window. Wallets without a limit cannot imply a percentage. */
export function quotaGauge(account, now = Date.now()) {
  if (!account) return null;
  const windows = account.data?.windows || [];
  const bounded = windows.flatMap(window => {
    if (!finite(window.limit) || window.limit <= 0) return [];
    const remaining = finite(window.remaining) ? window.remaining : finite(window.used) ? Math.max(0, window.limit - window.used) : null;
    if (remaining === null) return [];
    return [{ label: window.label || '额度', remaining, limit: window.limit, unit: window.unit || 'USD', fraction: Math.min(1, remaining / window.limit) }];
  }).sort((a, b) => a.fraction - b.fraction);
  const selected = bounded[0];
  const refreshed = Date.parse(account.refreshedAt || '');
  const stale = account.status === 'error' || !Number.isFinite(refreshed) || now - refreshed > 10 * 60 * 1000;
  if (!selected) return { state: 'unknown', percent: null, display: '—', stale, label: '额度未知', remaining: null, limit: null,
    balance: finite(account.data?.balance) ? account.data.balance : null, unit: account.data?.unit || 'USD' };
  const percent = selected.fraction * 100;
  return { ...selected, state: percent <= 0 ? 'empty' : percent <= 20 ? 'low' : 'healthy', percent,
    display: percent > 0 && percent < 1 ? '<1' : percent > 0 && percent < 100 ? String(Math.min(99, Math.max(1, Math.round(percent)))) : String(Math.round(percent)), stale };
}

export function activeQuota(snapshot) {
  if (!snapshot?.activeId || !Array.isArray(snapshot.accounts)) return null;
  return snapshot.accounts.find(account => account.id === snapshot.activeId) || null;
}
