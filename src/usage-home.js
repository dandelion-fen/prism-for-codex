/* Compact, non-modal usage overview for the new-chat surface.
 * Modified 2026-12-06: Today filter and explicit cache recovery guidance. */
import "./usage-home.css";
import { createElement, BarChart3, RefreshCw, Maximize2 } from "lucide";
import { normalizeSnapshot, todayInZone, shiftDay, summarize, selectUsageDays, describeUsageCache, describeUsageHistory } from "./usage-summary.js";

const integers = new Intl.NumberFormat("zh-CN");
const compact = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 2 });
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const COST_NOTE = "标准上下文参考估算，非账单；历史或长上下文价格可能不同。";

export function createHomeUsage({ loadSnapshot, onOpenDetails, document: doc = globalThis.document } = {}) {
  let disposed = false, loading = false, epoch = 0, request = null;
  let snapshot = null, range = "7", model = "", view = "overview";
  const events = new AbortController();

  function node(tag, className, text) {
    const result = doc.createElement(tag);
    if (className) result.className = className;
    if (text !== undefined) result.textContent = text;
    return result;
  }
  function listen(target, name, handler) {
    target.addEventListener(name, handler, { signal: events.signal });
  }
  function iconButton(icon, label, handler) {
    const button = node("button", "pl-home-usage-icon");
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(createElement(icon, { width: 15, height: 15, "aria-hidden": "true" }));
    listen(button, "click", handler);
    return button;
  }
  function segmented(label, choices, current, change) {
    const group = node("div", "pl-home-usage-segmented");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label);
    const buttons = new Map();
    for (const [value, title] of choices) {
      const button = node("button", "", title);
      button.type = "button";
      button.dataset.value = value;
      button.setAttribute("aria-pressed", String(value === current));
      listen(button, "click", () => {
        for (const [choice, item] of buttons) item.setAttribute("aria-pressed", String(choice === value));
        change(value);
      });
      buttons.set(value, button);
      group.append(button);
    }
    return group;
  }

  const element = node("section", "pl-home-usage");
  element.setAttribute("data-prism-home-usage", "");
  element.setAttribute("aria-label", "Prism 首页用量统计");
  const header = node("header", "pl-home-usage-header");
  const title = node("div", "pl-home-usage-title");
  title.append(createElement(BarChart3, { width: 17, height: 17, "aria-hidden": "true" }),
    node("h2", "", "用量概览"), node("span", "pl-home-usage-brand", "PRISM"));
  const actions = node("div", "pl-home-usage-actions");
  const refreshButton = iconButton(RefreshCw, "刷新首页用量", () => void refresh());
  refreshButton.title = "重新读取 Prism 本地缓存，不会启动用量扫描";
  actions.append(refreshButton);
  if (typeof onOpenDetails === "function") {
    actions.append(iconButton(Maximize2, "打开详细用量统计", () => onOpenDetails()));
  }
  header.append(title, actions);

  const filters = node("div", "pl-home-usage-filters");
  const views = segmented("用量视图", [["overview", "概览"], ["models", "模型"]], view, value => { view = value; render(); });
  const modelSelect = node("select", "pl-home-usage-model-select");
  modelSelect.setAttribute("aria-label", "首页用量模型");
  listen(modelSelect, "change", () => { model = modelSelect.value; render(); });
  const dates = segmented("首页用量日期范围", [["all", "全部"], ["30", "30 天"], ["7", "7 天"], ["today", "今天"]], range,
    value => { range = value; render(); });
  filters.append(views, modelSelect, dates);
  const message = node("p", "pl-home-usage-status");
  message.setAttribute("role", "status");
  const body = node("div", "pl-home-usage-body");
  const cacheHelp = node("p", "pl-home-usage-note pl-home-usage-cache-help",
    "请检查 Prism 的本地统计数据后再刷新此面板。面板刷新只读取缓存，不会启动扫描。");
  cacheHelp.hidden = true;
  element.append(header, filters, message, cacheHelp, body);

  function updateModels() {
    const names = [...new Set((snapshot?.days || []).flatMap(day => day.models.map(row => row.model)))].sort().slice(0, 128);
    if (!names.includes(model)) model = "";
    modelSelect.replaceChildren();
    for (const value of ["", ...names]) {
      const option = node("option", "", value || "全部模型");
      option.value = value;
      modelSelect.append(option);
    }
    modelSelect.value = model;
  }
  function metric(label, value, detail, modifier = "") {
    const tile = node("article", `pl-home-usage-metric ${modifier}`.trim());
    tile.append(node("span", "pl-home-usage-metric-label", label),
      node("strong", "pl-home-usage-metric-value", value),
      node("span", "pl-home-usage-metric-detail", detail));
    return tile;
  }
  function renderOverview(summary) {
    const metrics = node("div", "pl-home-usage-metrics");
    const cache = summary.inputTokens ? `${(summary.cachedInputTokens / summary.inputTokens * 100).toFixed(1)}%` : "--";
    const activeDays = summary.days.filter(day => day.totalTokens > 0).length;
    const top = summary.models.find(row => row.totalTokens > 0);
    const cost = !summary.pricedRows ? "--"
      : summary.costUsd > 0 && summary.costUsd < 0.01 ? "<$0.01" : money.format(summary.costUsd);
    const partialCost = summary.pricedRows > 0 && summary.missingCost;
    const costTile = metric(partialCost ? "已知参考费用 · USD" : "参考费用 · USD", cost,
      partialCost ? "已知部分 · 缺价用量未计入" : summary.missingCost ? "所选模型缺少价格" : "参考估算 · 非账单");
    costTile.title = COST_NOTE + (snapshot.officialPriceDate ? ` 官方 Standard 参考价核对于 ${snapshot.officialPriceDate}，详情见用量统计。` : '');
    const uncollectedToday = range === "today" && !summary.rows;
    const tokens = metric(range === "today" ? "今日 Token" : "Token 总量", uncollectedToday ? "--" : compact.format(summary.totalTokens),
      uncollectedToday ? "今日尚无已收集记录" : "本地缓存");
    if (!uncollectedToday) tokens.title = `${integers.format(summary.totalTokens)} Token`;
    const topModel = metric("最常用模型", top?.model || "--", "按 Token 总量", "pl-home-usage-metric-model");
    if (top) topModel.querySelector("strong").title = top.model;
    metrics.append(tokens,
      metric("输入 / 输出", uncollectedToday ? "-- / --" : `${compact.format(summary.inputTokens)} / ${compact.format(summary.outputTokens)}`, "Token · 输入含缓存", "pl-home-usage-metric-pair"),
      metric("活跃天数", uncollectedToday ? "--" : integers.format(activeDays), "按有 Token 用量的日期"),
      metric("缓存输入占比", cache, uncollectedToday ? "今日缓存输入尚未收集" : `缓存 ${compact.format(summary.cachedInputTokens)} Token`),
      topModel, costTile);
    return metrics;
  }
  function renderModels(summary) {
    const section = node("div", "pl-home-usage-models");
    if (!summary.models.length) {
      section.append(node("p", "pl-home-usage-empty", "所选范围没有模型用量记录。"));
      return section;
    }
    const maximum = Math.max(1, ...summary.models.map(row => row.totalTokens));
    const table = node("table", "pl-home-usage-model-table");
    const head = node("thead"), headings = node("tr");
    for (const text of ["模型", "Token", "占比"]) {
      const cell = node("th", "", text); cell.scope = "col"; headings.append(cell);
    }
    head.append(headings);
    const rows = node("tbody");
    for (const value of summary.models.slice(0, 8)) {
      const row = node("tr"), name = node("th", "pl-home-usage-model-name", value.model);
      name.scope = "row";
      const quantity = node("td", "pl-home-usage-model-quantity", compact.format(value.totalTokens));
      quantity.title = `${integers.format(value.totalTokens)} Token`;
      const share = summary.totalTokens ? value.totalTokens / summary.totalTokens * 100 : 0;
      const portion = node("td", "pl-home-usage-model-share", `${share.toFixed(1)}%`);
      const bar = node("span", "pl-home-usage-model-bar");
      bar.style.setProperty("--pl-home-share", `${value.totalTokens / maximum * 100}%`);
      bar.setAttribute("aria-hidden", "true");
      name.append(bar); row.append(name, quantity, portion); rows.append(row);
    }
    table.append(head, rows); section.append(table);
    if (summary.models.length > 8) section.append(node("p", "pl-home-usage-note", `显示用量最多的 8 个模型，共 ${summary.models.length} 个。`));
    return section;
  }
  function renderHeatmap() {
    const end = todayInZone(snapshot.timezone), start = shiftDay(end, -363);
    const values = new Map(summarize(selectUsageDays(snapshot, "all"), model).days.map(day => [day.date, day.totalTokens]));
    const days = [];
    for (let date = start; date <= end; date = shiftDay(date, 1)) days.push({ date, total: values.get(date) || 0 });
    const maximum = Math.max(1, ...days.map(day => day.total));
    const section = node("div", "pl-home-usage-heat-section");
    const scroll = node("div", "pl-home-usage-heat-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "最近 364 天每日 Token 热力图");
    const grid = node("div", "pl-home-usage-heatmap");
    grid.setAttribute("role", "img");
    grid.setAttribute("aria-label", `最近 364 天每日 Token 用量；${days.filter(day => day.total > 0).length} 个活跃日`);
    for (const day of days) {
      const cell = node("span", "pl-home-usage-heat-cell");
      cell.dataset.level = String(day.total ? Math.max(1, Math.ceil(day.total / maximum * 4)) : 0);
      cell.title = `${day.date} · ${integers.format(day.total)} Token`;
      grid.append(cell);
    }
    scroll.append(grid);
    const legend = node("div", "pl-home-usage-heat-legend");
    legend.append(node("span", "", "最近一年"));
    const scale = node("span", "pl-home-usage-heat-scale", "少");
    scale.setAttribute("aria-hidden", "true");
    for (let level = 0; level <= 4; level++) {
      const cell = node("span", "pl-home-usage-heat-cell"); cell.dataset.level = String(level); scale.append(cell);
    }
    scale.append(doc.createTextNode("多")); legend.append(scale); section.append(scroll, legend);
    return section;
  }
  function reportStatus() {
    const status = describeUsageCache(snapshot);
    message.dataset.state = status.state;
    message.textContent = loading ? "正在读取本地缓存…" : !snapshot ? "等待本地统计数据" : status.message;
    cacheHelp.hidden = loading || snapshot?.status !== "ready" || status.state !== "warning";
    if (snapshot?.scannedAt && Number.isFinite(Date.parse(snapshot.scannedAt))) {
      try {
        message.title = `缓存更新：${new Intl.DateTimeFormat("zh-CN", { timeZone: snapshot.timezone || undefined,
          dateStyle: "medium", timeStyle: "short" }).format(new Date(snapshot.scannedAt))}`;
        if (!loading && snapshot.status === "ready") message.append(doc.createTextNode(` · ${message.title}`));
      } catch { message.removeAttribute("title"); }
    } else message.removeAttribute("title");
  }
  function render() {
    const native = snapshot?.collectedBy === "prism-native";
    refreshButton.title = native ? "立即扫描本机 Codex 日志并更新统计" : "重新读取 Prism 本地缓存，不会启动用量扫描";
    cacheHelp.textContent = native ? "Prism 会自动继续扫描本地用量；点击刷新可立即重试，无需启动其他统计软件。"
      : "请检查 Prism 的本地统计数据后再刷新此面板。面板刷新只读取缓存，不会启动扫描。";
    if (disposed) return;
    element.setAttribute("aria-busy", String(loading));
    refreshButton.disabled = loading;
    reportStatus(); body.replaceChildren();
    if (!snapshot || snapshot.status !== "ready") {
      body.append(node("p", "pl-home-usage-empty", loading ? "正在读取用量" : snapshot?.status === "error" ? "统计暂时无法读取" : "尚无可用的用量记录"));
      return;
    }
    const summary = summarize(selectUsageDays(snapshot, range), model);
    body.append(view === "models" ? renderModels(summary) : renderOverview(summary));
    if (snapshot.history) body.append(node("p", "pl-home-usage-note pl-home-usage-history", describeUsageHistory(snapshot, summary)));
    if (!summary.rows) body.append(node("p", "pl-home-usage-note", range === "today"
      ? "今日所选模型没有已收集的记录，不能据此判断今天用量为零。"
      : "所选日期和模型没有已收集的用量记录。"));
    body.append(renderHeatmap());
  }
  async function refresh() {
    if (disposed) return;
    const current = ++epoch;
    request?.cancel();
    const controller = new AbortController();
    let timeout, onAbort;
    const cleanup = () => {
      clearTimeout(timeout);
      if (onAbort) controller.signal.removeEventListener("abort", onAbort);
    };
    request = { cancel() { controller.abort(); cleanup(); } };
    loading = true; render();
    try {
      const aborted = new Promise((_, reject) => {
        onAbort = () => reject(new Error("aborted"));
        controller.signal.addEventListener("abort", onAbort, { once: true });
      });
      const expired = new Promise((_, reject) => {
        timeout = setTimeout(() => { reject(new Error("timeout")); controller.abort(); }, 15000);
      });
      const input = await Promise.race([
        Promise.resolve().then(() => typeof loadSnapshot === "function" ? loadSnapshot({ signal: controller.signal })
          : { schemaVersion: 1, status: "unavailable", days: [], reason: "当前环境尚未提供本地统计读取接口。" }),
        expired, aborted,
      ]);
      if (disposed || current !== epoch) return;
      snapshot = normalizeSnapshot(input); updateModels();
    } catch {
      if (disposed || current !== epoch) return;
      snapshot = { status: "error", days: [], incomplete: false, reason: "读取本地统计失败或超时，请重试。" };
      updateModels();
    } finally {
      cleanup();
      if (current === epoch) { request = null; loading = false; render(); }
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true; ++epoch;
    request?.cancel(); request = null;
    events.abort(); element.remove(); snapshot = null;
  }

  listen(doc, "prism:usage-updated", () => { if (!loading) void refresh(); });
  updateModels(); render();
  return { element, refresh, dispose };
}
