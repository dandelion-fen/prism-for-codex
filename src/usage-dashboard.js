/* Prism usage overview for sanitized local aggregates.
 * Modified 2026-12-06: Today filter and honest stale/incomplete-cache guidance. */
import "./usage-dashboard.css";
import { createElement, BarChart3, Layers, Database, DollarSign, RefreshCw, Upload, X } from "lucide";
import { MAX_DAYS, MAX_MODELS, normalizeSnapshot, todayInZone, shiftDay, selectUsageDays, summarize, describeUsageCache, describeUsageHistory } from "./usage-summary.js";

const MAX_VALUE = Number.MAX_SAFE_INTEGER;
const SERIES_COLORS = ["#669df6", "#4ec9a5", "#dba65b", "#bf87da", "#e17c8e", "#60bac9"];
const COST_NOTE = "标准上下文参考估算，非账单；历史或长上下文价格可能不同。";
const add = (a, b) => Math.min(MAX_VALUE, a + b);
const integerFormat = new Intl.NumberFormat("zh-CN");
const compactFormat = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });
const moneyFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 4 });

export function createUsageDashboard({ root, loadSnapshot, importSnapshot, onClose } = {}) {
  const doc = root?.ownerDocument || document;
  const mount = root || doc.body;
  let overlay = null, panel = null, body = null, message = null, refreshed = null, refreshButton = null;
  let rangeSelect = null, modelSelect = null, priorFocus = null, importButton = null, fileInput = null;
  let snapshot = null, range = "30", model = "", loading = false, disposed = false, epoch = 0;
  let historyPage = 0;
  let requestController = null;

  function element(tag, className, value) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }
  function iconButton(icon, label, handler) {
    const button = element("button", "pl-usage-icon");
    button.type = "button"; button.title = label; button.setAttribute("aria-label", label);
    button.append(createElement(icon, { width: 18, height: 18, "aria-hidden": "true" }));
    button.addEventListener("click", handler);
    return button;
  }
  function section(title, className = "") {
    const node = element("section", `pl-usage-section ${className}`);
    const heading = element("h3", "", title);
    node.append(heading);
    return node;
  }
  function metric(label, value, detail, icon) {
    const tile = element("article", "pl-usage-metric");
    const top = element("div", "pl-usage-metric-label", label);
    top.append(createElement(icon, { width: 18, height: 18, "aria-hidden": "true" }));
    tile.append(top, element("strong", "pl-usage-metric-value", value), element("p", "pl-usage-metric-detail", detail));
    return tile;
  }
  function select(label, options, change) {
    const wrapper = element("label", "pl-usage-select");
    wrapper.append(element("span", "", label));
    const control = element("select"); control.setAttribute("aria-label", label);
    for (const [value, title] of options) { const option = element("option", "", title); option.value = value; control.append(option); }
    control.addEventListener("change", () => change(control.value)); wrapper.append(control);
    return { wrapper, control };
  }
  function formatTime(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return "未知";
    try { return new Intl.DateTimeFormat("zh-CN", { timeZone: snapshot?.timezone || undefined,
      month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value)); }
    catch { return new Date(value).toLocaleString("zh-CN"); }
  }
  function reportStatus() {
    if (!message || !snapshot) return;
    const status = describeUsageCache(snapshot);
    message.dataset.state = status.state;
    message.textContent = loading ? "正在读取本地缓存…" : status.message;
    refreshed.textContent = snapshot.status === "ready" ? `缓存更新 ${formatTime(snapshot.scannedAt)}${snapshot.timezone ? ` · ${snapshot.timezone}` : ""}` : "";
  }
  function updateModelOptions() {
    const names = [...new Set((snapshot?.days || []).flatMap(day => day.models.map(row => row.model)))].sort().slice(0, MAX_MODELS);
    if (model && !names.includes(model)) model = "";
    modelSelect.replaceChildren();
    for (const name of ["", ...names]) { const option = element("option", "", name || "全部模型"); option.value = name; modelSelect.append(option); }
    modelSelect.value = model;
  }
  function renderHistogram(summary) {
    const node = section("每日 Token", "pl-usage-history");
    const daily = summary.days;
    const maximum = Math.max(1, ...daily.map(day => day.totalTokens));
    const chart = element("div", "pl-usage-histogram");
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", `每日 Token 趋势，共 ${daily.length} 天，总计 ${integerFormat.format(summary.totalTokens)} Token`);
    const bucketSize = Math.max(1, Math.ceil(daily.length / 180));
    const bucketed = [];
    for (let index = 0; index < daily.length; index += bucketSize) {
      const bucket = daily.slice(index, index + bucketSize);
      bucketed.push({ start: bucket[0].date, end: bucket.at(-1).date, total: bucket.reduce((sum, item) => add(sum, item.totalTokens), 0) });
    }
    const peak = bucketSize > 1 ? Math.max(1, ...bucketed.map(bucket => bucket.total)) : maximum;
    chart.style.setProperty("--usage-columns", String(Math.max(1, bucketed.length)));
    for (const bucket of bucketed) {
      const bar = element("span", "pl-usage-bar");
      bar.style.setProperty("--usage-height", `${Math.max(0, bucket.total / peak * 100)}%`);
      bar.title = `${bucket.start}${bucket.end !== bucket.start ? ` 至 ${bucket.end}` : ""}：${integerFormat.format(bucket.total)} Token`;
      chart.append(bar);
    }
    const axis = element("div", "pl-usage-axis");
    axis.append(element("span", "", daily[0]?.date || ""), element("span", "", bucketSize > 1 ? `每柱 ${bucketSize} 天` : "按日汇总"), element("span", "", daily.at(-1)?.date || ""));
    node.append(chart, axis);
    return node;
  }
  function renderHeatmap(summary) {
    const node = section("用量热力图", "pl-usage-heatmap-section");
    const days = summary.days.slice(-364);
    const maximum = Math.max(1, ...days.map(day => day.totalTokens));
    const scroll = element("div", "pl-usage-heatmap-scroll");
    const grid = element("div", "pl-usage-heatmap");
    grid.setAttribute("role", "img"); grid.setAttribute("aria-label", `最近 ${days.length} 天的每日 Token 热力图`);
    for (const day of days) {
      const dot = element("span", "pl-usage-heat-cell");
      const level = day.totalTokens === 0 ? 0 : Math.max(1, Math.ceil(day.totalTokens / maximum * 4));
      dot.dataset.level = String(level); dot.title = `${day.date}：${integerFormat.format(day.totalTokens)} Token`;
      grid.append(dot);
    }
    scroll.append(grid);
    const axis = element("div", "pl-usage-axis");
    axis.append(element("span", "", days[0]?.date || ""), element("span", "", `每日聚合${summary.days.length > 364 ? " · 仅显示最近 364 天" : ""}`), element("span", "", days.at(-1)?.date || ""));
    node.append(scroll, axis);
    return node;
  }
  function renderModels(summary) {
    const node = section("模型用量", "pl-usage-models");
    const scroll = element("div", "pl-usage-table-scroll");
    scroll.tabIndex = 0; scroll.setAttribute("role", "region"); scroll.setAttribute("aria-label", "模型用量表格");
    const table = element("table", "pl-usage-table");
    const head = element("thead"), header = element("tr");
    for (const label of ["模型", "Token", "输入", "缓存输入", "输出", "缓存占比", "参考费用 (USD)"]) {
      const cell = element("th", "", label); cell.scope = "col"; header.append(cell);
    }
    head.append(header); table.append(head);
    const bodyNode = element("tbody");
    for (const [index, row] of summary.models.entries()) {
      const line = element("tr");
      const title = element("th", "pl-usage-model-name"); title.scope = "row";
      const dot = element("span", "pl-usage-model-dot"); dot.style.backgroundColor = SERIES_COLORS[index % SERIES_COLORS.length];
      title.append(dot, doc.createTextNode(row.model)); line.append(title);
      const rate = row.inputTokens ? `${(row.cachedInputTokens / row.inputTokens * 100).toFixed(1)}%` : "--";
      for (const value of [row.totalTokens, row.inputTokens, row.cachedInputTokens, row.outputTokens]) line.append(element("td", "", integerFormat.format(value)));
      line.append(element("td", "", rate), element("td", "", formatCost(row)));
      bodyNode.append(line);
    }
    table.append(bodyNode); scroll.append(table); node.append(scroll, element("p", "pl-usage-note", COST_NOTE));
    return node;
  }
  function formatCost(value) {
    return !value.pricedRows ? "--" : moneyFormat.format(value.costUsd) + (value.missingCost ? "（已知部分）" : "");
  }
  function renderDailyCosts(summary) {
    const node = section("每日用量与参考费用", "pl-usage-daily");
    const days = summary.days.filter(day => day.rows > 0).slice().reverse();
    const pageSize = 30, pages = Math.max(1, Math.ceil(days.length / pageSize));
    historyPage = Math.min(historyPage, pages - 1);
    if (!days.length) { node.append(element("p", "pl-usage-note", "所选范围暂无已收集的每日记录。")); return node; }
    const scroll = element("div", "pl-usage-table-scroll");
    scroll.tabIndex = 0; scroll.setAttribute("role", "region"); scroll.setAttribute("aria-label", "每日参考费用表格");
    const table = element("table", "pl-usage-table");
    const head = element("thead"), header = element("tr");
    for (const label of ["日期", "Token", "输入", "输出", "参考费用 (USD)"]) {
      const cell = element("th", "", label); cell.scope = "col"; header.append(cell);
    }
    head.append(header); table.append(head);
    const rows = element("tbody");
    for (const day of days.slice(historyPage * pageSize, (historyPage + 1) * pageSize)) {
      const row = element("tr"); row.dataset.usageDate = day.date;
      const date = element("th", "", day.date); date.scope = "row"; row.append(date);
      for (const count of [day.totalTokens, day.inputTokens, day.outputTokens]) row.append(element("td", "", integerFormat.format(count)));
      const cost = element("td", "", formatCost(day));
      cost.title = !day.pricedRows ? "缺少参考价，费用未知" : day.missingCost ? "仅含已知费用；缺价用量未计入" : COST_NOTE;
      row.append(cost); rows.append(row);
    }
    table.append(rows); scroll.append(table); node.append(scroll);
    if (pages > 1) {
      const controls = element("div", "pl-usage-history-pages");
      for (const [label, delta, disabled] of [["较新记录", -1, historyPage === 0], ["较早记录", 1, historyPage === pages - 1]]) {
        const button = element("button", "", label); button.type = "button"; button.disabled = disabled;
        button.addEventListener("click", () => { historyPage += delta; render(); body.querySelector(".pl-usage-daily")?.scrollIntoView({ block: "nearest" }); });
        controls.append(button);
      }
      controls.append(element("span", "", `第 ${historyPage + 1} / ${pages} 页 · 共 ${days.length} 个有记录的日期`)); node.append(controls);
    }
    node.append(element("p", "pl-usage-note", "按所选日期范围和模型汇总，最近日期在前。已知部分不含缺价用量；-- 表示费用未知。"));
    return node;
  }
  function renderPricing(summary) {
    const node = element('p', 'pl-usage-note pl-usage-pricing');
    node.append(doc.createTextNode(`官方 Standard 标准上下文参考价 · 内置快照 ${snapshot.officialPriceDate}（各模型核对日期不同）。`));
    const link = element('a', '', '查看官方价格');
    link.href = 'https://developers.openai.com/api/docs/pricing'; link.target = '_blank'; link.rel = 'noopener noreferrer';
    node.append(link);
    if (summary.models.some(row => row.missingCost)) node.append(doc.createTextNode(' 未计价模型：' + summary.models.filter(row => row.missingCost).map(row => row.model).join('、') + '。'));
    if (snapshot.priceSync) {
      const state = snapshot.priceSync.status;
      node.append(doc.createTextNode(` 自动检查：${state === 'ready' ? '已同步价格表' : state === 'partial' ? '已同步官方发布，价格表暂不可达' : state === 'offline' ? '连接或解析未完成，保留上次有效价' : '等待首次检查'}。`));
      if (snapshot.priceSync.checkedAt) node.append(doc.createTextNode(` 上次成功检查 ${snapshot.priceSync.checkedAt.slice(0, 10)} · ${snapshot.priceSync.modelCount} 个在线条目。`));
    }
    node.append(doc.createTextNode(' 价格优先级：已同步官方价 → 内置价 → 本地补充价；历史用量按当前参考价估算，非账单。'));
    return node;
  }
  function render() {
    if (!overlay) return;
    reportStatus();
    refreshButton.disabled = loading; refreshButton.dataset.loading = String(loading);
    if (importButton) importButton.disabled = loading;
    if (fileInput) fileInput.disabled = loading;
    body.replaceChildren();
    if (!snapshot || snapshot.status !== "ready") {
      const empty = element("div", "pl-usage-empty");
      empty.append(createElement(Database, { width: 28, height: 28, "aria-hidden": "true" }),
        element("h3", "", loading ? "正在读取用量" : snapshot?.status === "error" ? "无法读取统计" : "尚未接入统计数据"),
        element("p", "", loading ? "" : snapshot?.reason || "本页未收到可用的本地统计数据。"));
      body.append(empty); return;
    }
    const end = todayInZone(snapshot.timezone);
    const allStart = snapshot.days.find(day => day.date <= end)?.date || end;
    const earliest = shiftDay(end, -(MAX_DAYS - 1));
    const summary = summarize(selectUsageDays(snapshot, range), model);
    const uncollectedToday = range === "today" && !summary.rows;
    const rate = summary.inputTokens ? `${(summary.cachedInputTokens / summary.inputTokens * 100).toFixed(1)}%` : "--";
    const metrics = element("div", "pl-usage-metrics");
    metrics.append(metric(range === "today" ? "今日 Token" : "所选范围 Token", uncollectedToday ? "--" : compactFormat.format(summary.totalTokens),
      uncollectedToday ? "今日所选模型尚无已收集记录" : `输入 ${compactFormat.format(summary.inputTokens)} / 输出 ${compactFormat.format(summary.outputTokens)}`, Layers),
      metric("缓存输入占比", rate, uncollectedToday ? "今日缓存输入尚未收集" : `缓存输入 ${compactFormat.format(summary.cachedInputTokens)} · 已包含在输入中`, Database),
      metric(summary.pricedRows && summary.missingCost ? "已知参考费用 · USD" : "参考费用 · USD", !summary.pricedRows ? "--" : moneyFormat.format(summary.costUsd),
        `${summary.missingCost ? summary.pricedRows ? "仅含已知部分，缺价用量未计入。" : "所选用量缺少参考价格。" : ""}${COST_NOTE}`, DollarSign));
    body.append(metrics);
    if (snapshot.history) body.append(element("p", "pl-usage-history-note pl-usage-range-empty", describeUsageHistory(snapshot, summary)));
    if (snapshot.officialPriceDate) body.append(renderPricing(summary));
    refreshButton.title = snapshot.collectedBy === "prism-native" ? "立即扫描本机 Codex 日志并更新统计" : "重新读取 Prism 本地缓存，不会启动用量扫描";
    if (describeUsageCache(snapshot).state === "warning") body.append(element("p", "pl-usage-range-empty pl-usage-cache-help",
      snapshot.collectedBy === "prism-native" ? "Prism 会自动继续扫描本地用量；刷新可立即重试，无需启动其他统计软件。"
        : "请检查 Prism 的本地统计数据后再刷新此面板。面板刷新仅重新读取缓存，不会启动扫描。"));
    if (range === "all" && allStart < earliest) body.append(element("p", "pl-usage-range-empty", `历史跨度较长，仅展示最近 ${MAX_DAYS} 天。`));
    if (!summary.rows) {
      const empty = element("p", "pl-usage-range-empty", uncollectedToday
        ? "今日所选模型没有已收集的记录，不能据此判断今天用量为零。"
        : "所选日期和模型没有已收集的用量记录。"); body.append(empty);
    }
    if (!uncollectedToday) body.append(renderDailyCosts(summary), renderHistogram(summary), renderHeatmap(summary), renderModels(summary));
    const unavailable = section("未提供的指标", "pl-usage-unavailable");
    const values = element("dl");
    for (const label of ["请求次数", "首字时间 TTFT", "输出速度", "账户额度"]) {
      const group = element("div"); group.append(element("dt", "", label), element("dd", "", "--")); values.append(group);
    }
    unavailable.append(values, element("p", "", "当前缓存不含这些数据。")); body.append(unavailable);
  }
  async function refresh(file = null) {
    if (!overlay || disposed) return;
    const current = ++epoch;
    requestController?.abort();
    const controller = new AbortController(); requestController = controller;
    let timeout = null, onAbort = null;
    loading = true;
    if (!snapshot) snapshot = { status: "unavailable", days: [], incomplete: false };
    render();
    try {
      const pending = file && typeof importSnapshot === "function" ? importSnapshot(file, { signal: controller.signal })
        : typeof loadSnapshot === "function" ? loadSnapshot({ signal: controller.signal })
        : Promise.resolve({ schemaVersion: 1, status: "unavailable", reason: "当前环境尚未提供本地统计读取接口。", days: [] });
      const expiry = new Promise((_, reject) => { timeout = setTimeout(() => { reject(new Error("timeout")); controller.abort(); }, 15000); });
      const aborted = new Promise((_, reject) => {
        onAbort = () => reject(new Error("aborted"));
        controller.signal.addEventListener("abort", onAbort, { once: true });
      });
      const input = await Promise.race([pending, expiry, aborted]);
      if (disposed || !overlay || current !== epoch) return;
      snapshot = normalizeSnapshot(input); updateModelOptions();
    } catch {
      if (disposed || !overlay || current !== epoch) return;
      snapshot = { status: "error", reason: file ? "导入统计缓存失败或超时，请检查文件后重试。" : "读取本地统计失败或超时，请重试。", days: [], incomplete: false };
    } finally {
      if (timeout !== null) clearTimeout(timeout);
      if (onAbort) controller.signal.removeEventListener("abort", onAbort);
      if (current === epoch) {
        requestController = null; loading = false; render();
      }
    }
  }
  function open() {
    if (disposed || overlay) return;
    priorFocus = doc.activeElement;
    overlay = element("div", "pl-usage-overlay"); overlay.setAttribute("data-prism-usage-dashboard", "");
    panel = element("section", "pl-usage-panel"); panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-label", "Prism 用量统计");
    const header = element("header", "pl-usage-header");
    const title = element("div", "pl-usage-title");
    title.append(createElement(BarChart3, { width: 22, height: 22, "aria-hidden": "true" }), element("h2", "", "用量统计"), element("span", "pl-usage-brand", "PRISM"));
    if (globalThis.__prismStandalone?.version) title.append(element('span', 'pl-usage-build', globalThis.__prismStandalone.version));
    const actions = element("div", "pl-usage-actions");
    if (typeof importSnapshot === "function") {
      fileInput = element("input"); fileInput.type = "file"; fileInput.accept = ".json,application/json";
      fileInput.hidden = true; fileInput.setAttribute("aria-label", "统计缓存 JSON");
      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0]; fileInput.value = "";
        if (file) void refresh(file);
      });
      importButton = iconButton(Upload, "选择统计缓存", () => fileInput.click());
      actions.append(importButton, fileInput);
    }
    refreshButton = iconButton(RefreshCw, "刷新用量统计", () => void refresh());
    refreshButton.title = "重新读取 Prism 本地缓存，不会启动用量扫描";
    const closeButton = iconButton(X, "关闭用量统计", close);
    actions.append(refreshButton, closeButton); header.append(title, actions);
    const filters = element("div", "pl-usage-filters");
    const rangeControl = select("日期范围", [["today", "今天"], ["7", "最近 7 天"], ["30", "最近 30 天"], ["90", "最近 90 天"], ["all", "全部记录"]], value => { range = value; historyPage = 0; render(); });
    const modelControl = select("模型", [["", "全部模型"]], value => { model = value; historyPage = 0; render(); });
    rangeSelect = rangeControl.control; rangeSelect.value = range; modelSelect = modelControl.control;
    filters.append(rangeControl.wrapper, modelControl.wrapper);
    const status = element("div", "pl-usage-status");
    message = element("p", "pl-usage-message"); message.setAttribute("role", "status");
    refreshed = element("span", "pl-usage-updated"); status.append(message, refreshed);
    body = element("div", "pl-usage-body");
    const content = element("div", "pl-usage-content"); content.append(filters, status, body);
    panel.append(header, content); overlay.append(panel); mount.append(overlay);
    overlay.addEventListener("pointerdown", event => { if (event.target === overlay) close(); });
    overlay.addEventListener("keydown", event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
      if (event.key !== "Tab") return;
      const focusables = [...panel.querySelectorAll('button:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')]
        .filter(node => node.getClientRects().length && node.tabIndex >= 0);
      const first = focusables[0], last = focusables.at(-1);
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first?.focus(); }
    });
    if (snapshot) updateModelOptions();
    closeButton.focus(); void refresh();
  }
  function close() {
    if (!overlay) return;
    ++epoch; requestController?.abort(); requestController = null;
    overlay.remove(); overlay = panel = body = message = refreshed = refreshButton = rangeSelect = modelSelect = importButton = fileInput = null;
    loading = false;
    const focus = priorFocus; priorFocus = null;
    if (focus?.isConnected && (!disposed || !mount.contains(focus))) focus.focus();
    onClose?.();
  }
  const updated = () => { if (overlay && !loading) void refresh(); };
  doc.addEventListener("prism:usage-updated", updated);
  function dispose() { if (disposed) return; disposed = true; doc.removeEventListener("prism:usage-updated", updated); close(); snapshot = null; }
  return { open, close, dispose };
}
