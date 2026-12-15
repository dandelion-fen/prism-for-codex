/* Shared validation and aggregation for local usage views.
 * Modified 2026-12-06: local-calendar Today range and explicit cache freshness. */
export const MAX_DAYS = 4000;
export const MAX_MODELS = 128;
const MAX_ROWS = 50000;
const MAX_VALUE = Number.MAX_SAFE_INTEGER;
const safeNumber = value => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= MAX_VALUE ? value : null;
const safeInteger = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const add = (a, b) => Math.min(MAX_VALUE, a + b);
const text = (value, limit = 180) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, limit) : "";
const isoDate = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

export function normalizeSnapshot(input) {
  if (!input || input.schemaVersion !== 1 || !["ready", "unavailable", "error"].includes(input.status)) {
    return { status: "error", reason: "统计数据格式不受支持。", days: [], incomplete: false };
  }
  let count = 0;
  let truncated = Array.isArray(input.days) && input.days.length > MAX_DAYS;
  const days = [];
  const knownDates = new Set();
  for (const day of (Array.isArray(input.days) ? input.days : []).slice(0, MAX_DAYS)) {
    if (!day || !isoDate(day.date) || knownDates.has(day.date) || !Array.isArray(day.models)) { truncated = true; continue; }
    knownDates.add(day.date);
    const models = [];
    const knownModels = new Set();
    if (day.models.length > MAX_MODELS) truncated = true;
    for (const row of day.models.slice(0, MAX_MODELS)) {
      if (count++ >= MAX_ROWS) { truncated = true; break; }
      if (!row) { truncated = true; continue; }
      const model = text(row.model, 120);
      const inputTokens = safeInteger(row.inputTokens);
      const cachedInputTokens = safeInteger(row.cachedInputTokens);
      const outputTokens = safeInteger(row.outputTokens);
      if (!model || knownModels.has(model) || inputTokens === null || cachedInputTokens === null ||
          outputTokens === null || cachedInputTokens > inputTokens || inputTokens > MAX_VALUE - outputTokens) { truncated = true; continue; }
      knownModels.add(model);
      models.push({ model, inputTokens, cachedInputTokens, outputTokens,
        totalTokens: inputTokens + outputTokens, costUsd: safeNumber(row.costUsd),
        retainedTokens: Math.min(inputTokens + outputTokens, safeInteger(row.retainedTokens) || 0),
        recoveredTokens: Math.min(inputTokens + outputTokens, safeInteger(row.recoveredTokens) || 0),
        priceVerifiedAt: isoDate(row.priceVerifiedAt) ? row.priceVerifiedAt : null,
        priceBasis: ['official-standard', 'local-reference'].includes(row.priceBasis) ? row.priceBasis : 'unavailable' });
    }
    days.push({ date: day.date, models });
    if (count >= MAX_ROWS) break;
  }
  return { status: input.status, reason: text(input.reason, 280), days: days.sort((a, b) => a.date.localeCompare(b.date)),
    collectedBy: input.collectedBy === "prism-native" ? "prism-native" : "codexbar",
    incomplete: input.incomplete === true || truncated, scannedAt: text(input.scannedAt, 40),
    fetchedAt: text(input.fetchedAt, 40), timezone: text(input.timezone, 80),
    officialPriceDate: input.collectedBy === 'prism-native' && isoDate(input.officialPricing?.bundledAt || input.officialPricing?.verifiedAt) ? (input.officialPricing.bundledAt || input.officialPricing.verifiedAt) : null,
    history: input.collectedBy === 'prism-native' && input.history?.enabled === true ? {
      enabled: true, recoveredFromBackup: input.history.recoveredFromBackup === true,
      lastBackupAt: text(input.history.lastBackupAt, 40), error: input.history.error === true,
      retainedEvents: safeInteger(input.history.retainedEvents) || 0,
      missingSources: safeInteger(input.history.missingSources) || 0,
      conflicts: safeInteger(input.history.conflicts) || 0,
    } : null,
    priceSync: input.collectedBy === 'prism-native' && input.officialPricing?.automatic === true ? {
      status: ['ready', 'partial', 'offline', 'bundled'].includes(input.officialPricing.status) ? input.officialPricing.status : 'offline',
      checkedAt: text(input.officialPricing.checkedAt, 40), modelCount: Math.min(256, safeInteger(input.officialPricing.modelCount) || 0),
    } : null };
}

export function todayInZone(zone, now = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone || undefined,
      year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const part = type => parts.find(item => item.type === type)?.value;
    return `${part("year")}-${part("month")}-${part("day")}`;
  } catch { return now.toISOString().slice(0, 10); }
}

export function describeUsageCache(snapshot, now = new Date()) {
  if (!snapshot || snapshot.status !== "ready") return {
    state: snapshot?.status === "error" ? "error" : "normal",
    message: snapshot?.reason || "暂时没有可用的统计数据。",
  };
  const today = todayInZone(snapshot.timezone, now);
  const timestamp = Date.parse(snapshot.scannedAt);
  const knownTime = Number.isFinite(timestamp) && timestamp <= now.getTime();
  const expired = knownTime && now.getTime() - timestamp > 86400000;
  const scannedToday = knownTime && todayInZone(snapshot.timezone, new Date(timestamp)) === today;
  const hasToday = snapshot.days.some(day => day.date === today && day.models.length > 0);
  const notices = [];
  if (snapshot.incomplete) notices.push(snapshot.collectedBy === "prism-native"
    ? snapshot.reason || "Prism 本地日志仍在补扫或部分记录不完整，以下为已收集的用量。" : "缓存扫描尚未完成，以下为已收集的用量。");
  if (expired) notices.push("缓存超过 24 小时未更新，以下不是实时用量。");
  else if (!knownTime) notices.push("缓存更新时间未知。");
  else if (!scannedToday) notices.push("缓存尚未更新至今天。");
  if (!hasToday) notices.push("缓存尚无今日用量记录，不代表今天未使用。");
  return { state: notices.length ? "warning" : "normal", message: notices.join(" ") ||
    (snapshot.collectedBy === "prism-native" ? "Prism 内置采集 · 本机日志 · 自动更新" : "Prism 本地缓存 · 只读") };
}

export function describeUsageHistory(snapshot, summary) {
  if (!snapshot?.history) return '';
  const fmt = new Intl.NumberFormat('zh-CN');
  const notes = ['历史用量已持久保留'];
  if (summary?.retainedTokens) notes.push(`所选范围含源日志已缺失或重写的历史 ${fmt.format(summary.retainedTokens)} Token`);
  if (summary?.recoveredTokens) notes.push(`旧数字明细恢复 ${fmt.format(summary.recoveredTokens)} Token`);
  if (snapshot.history.conflicts) notes.push('日志计数冲突，保留原记录待核查');
  if (snapshot.history.recoveredFromBackup) notes.push('本次已从有效备份恢复账本');
  if (snapshot.history.lastBackupAt) notes.push('自动备份已启用');
  if (snapshot.history.error) notes.push('备份未完成，请查看 Prism 活动记录');
  return notes.join(' · ') + '。';
}

export function shiftDay(value, amount) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function selectUsageDays(snapshot, range, now = new Date()) {
  const selectedRange = ["today", "7", "30", "90", "all"].includes(range) ? range : "30";
  const end = todayInZone(snapshot?.timezone, now);
  const source = Array.isArray(snapshot?.days) ? snapshot.days : [];
  const allStart = source.find(day => day.date <= end)?.date || end;
  const earliest = shiftDay(end, -(MAX_DAYS - 1));
  const start = selectedRange === "today" ? end : selectedRange === "all" ? (allStart < earliest ? earliest : allStart) : shiftDay(end, -(Number(selectedRange) - 1));
  const byDate = new Map(source.filter(day => day.date >= start && day.date <= end).map(day => [day.date, day]));
  const days = [];
  for (let date = start; date <= end && days.length < MAX_DAYS; date = shiftDay(date, 1)) days.push(byDate.get(date) || { date, models: [] });
  return days;
}

export function summarize(days, chosenModel) {
  const models = new Map();
  const empty = () => ({ inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, totalTokens: 0, retainedTokens: 0, recoveredTokens: 0,
    costUsd: 0, missingCost: false, rows: 0, pricedRows: 0 });
  const result = empty();
  const totals = [];
  for (const day of days) {
    const daily = { date: day.date, ...empty() };
    for (const row of day.models) {
      if (chosenModel && row.model !== chosenModel) continue;
      const value = models.get(row.model) || { model: row.model, ...empty() };
      for (const target of [result, daily, value]) {
        for (const key of ["inputTokens", "cachedInputTokens", "outputTokens", "totalTokens", "retainedTokens", "recoveredTokens"]) target[key] = add(target[key], row[key] || 0);
        if (row.costUsd === null) target.missingCost = true;
        else { target.costUsd = add(target.costUsd, row.costUsd); target.pricedRows++; }
        target.rows++;
      }
      models.set(row.model, value);
    }
    totals.push(daily);
  }
  return { ...result, days: totals, models: [...models.values()].sort((a, b) => b.totalTokens - a.totalTokens) };
}
