/* Modified 2026-12-06: Prism visual port for Codex; see NOTICE and PORTING.md.
 * Modified 2026-12-10: configurable bundled pixel companions and lifecycle. */
import "./style.css";
import { createElement, Palette, Image as ImageIcon, SlidersHorizontal, X, Upload,
  Pause, Play, Trash2, RotateCcw, Download, Check, Sparkles, BarChart3, Wallet, Shuffle, ChevronDown, History, GripVertical, Minus } from "lucide";
import { DEFAULT_CONFIG, THEMES, normalizeConfig, resolvePalette } from "./config.js";
import { readWallpaper, saveWallpaper, saveRandomWallpaper, readLocalWallpaper, removeWallpaper, prepareWallpaper,
  readRandomHistory, restoreRandomWallpaper } from "./storage.js";
import { createWallpaperHistory } from "./wallpaper-history.js";
import { createOptics } from "./optics.js";
import { createSurfaceEffects } from "./surface-effects.js";
import { createConversationTools } from "./conversation-tools.js";
import { animateEntrance, prefersReducedMotion } from "./motion.js";
import { createUsageDashboard } from "./usage-dashboard.js";
import { createHomeUsage } from "./usage-home.js";
import { createHomeUsageHost } from "./home-usage-host.js";
import { emptyUsageSnapshot } from "./usage-data.js";
import { requestRandomWallpaper } from "./random-wallpaper-client.js";
import { createDockControls } from "./dock.js";
import { createMascots } from "./mascots.js";
import { createApiQuotaPanel } from "./api-quotas.js";
import { activeQuota, quotaGauge } from "./quota-gauge.js";
import { PERFORMANCE_KEY, capturePerformance, applyPerformance, restorePerformance } from "./performance-presets.js";

const KEY = "codex-tweaks:prism-local:v1";
const RUNTIME = Symbol.for("codex-tweaks.prism-local.runtime");
const ACTIVE = "data-codex-tweaks-prism-active";
const MODE = "data-codex-tweaks-prism-mode";
const MOTION = "data-codex-tweaks-prism-motion";
const PALETTE = "data-codex-tweaks-prism-palette";
const FACETS = "data-codex-tweaks-prism-faceted";
const OPTICS = "data-codex-tweaks-prism-optics";
const HAS_IMAGE = "data-codex-tweaks-prism-has-image";
const OLD_PACKAGE = "[data-codex-tweaks-cbgp-random-button], [data-codex-tweaks-cbgp-wallpaper]";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function iconButton(icon, label, onClick, className = "") {
  const button = element("button", `pl-icon ${className}`);
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.dataset.tip = label;
  button.append(createElement(icon, {width: 18, height: 18, "aria-hidden": "true"}));
  button.addEventListener("click", onClick);
  return button;
}
function excludedRenderer() {
  if (window.top !== window.self) return true;
  const url = new URL(location.href);
  return url.searchParams.get("initialRoute") === "/avatar-overlay" ||
    url.pathname.endsWith("/avatar-overlay-composition-surface.html");
}

export function activate({ api, onCleanup, node, usageSource, wallpaperSource, nativeAppearance } = {}) {
  if (excludedRenderer()) return;
  globalThis[RUNTIME]?.();
  const html = document.documentElement;
  let state;
  try { state = normalizeConfig(JSON.parse(localStorage.getItem(KEY) || "null")); }
  catch { state = normalizeConfig(null); }
  let disposed = false, conflict = false, busy = false, imageEpoch = 0, frame = 0;
  let wallpaper = null, objectURL = null, dialog = null, returnFocus = null, activeTab = "appearance";
  let status = "", statusError = false, entrance = null, noticeTimer = null;
  const imageOperations = new AbortController();
  let randomRequest = null;
  const variables = new Map();
  const attrs = new Map([ACTIVE, MODE, MOTION, PALETTE, FACETS, OPTICS, HAS_IMAGE].map(key => [key, html.getAttribute(key)]));
  const root = element("div", "pl-runtime");
  root.setAttribute("data-codex-tweaks-prism-root", "");
  const layer = element("div", "pl-wallpaper");
  layer.setAttribute("data-codex-tweaks-prism-wallpaper", "");
  layer.setAttribute("aria-hidden", "true");
  const photo = element("div", "pl-photo");
  const shade = element("div", "pl-shade");
  const canvas = element("canvas", "pl-optics");
  layer.append(photo, shade, canvas);
  document.body.prepend(layer);
  const optics = createOptics(canvas);
  document.body.append(root);
  const surfaceEffects = createSurfaceEffects(root);
  const mascots = createMascots(root, { onLayout: patch => update(patch) });
  const conversationTools = createConversationTools({root: document, notify, closeDialog});
  const dock = element("div", "pl-dock");
  dock.setAttribute("role", "group"); dock.setAttribute("aria-label", "Prism 快捷栏");
  const dockHandle = iconButton(GripVertical, "拖动 Prism 快捷栏", () => {}, "pl-dock-handle");
  dockHandle.title = "拖动调整位置；方向键移动；Home 或双击恢复默认位置";
  const dockToggle = iconButton(Minus, "最小化 Prism 快捷栏", () => {}, "pl-dock-toggle");
  const openButton = iconButton(Palette, "Prism Local 外观", openDialog, "pl-open");
  const usageButton = iconButton(BarChart3, "Prism 用量统计", openUsage, "pl-usage-open");
  const showQuotas = () => { closeDialog(); usageDashboard.close(); quotaPanel.open(); };
  const quotaRing = element('button', 'pl-icon pl-quota-ring'); quotaRing.type = 'button'; quotaRing.hidden = true;
  quotaRing.addEventListener('click', showQuotas);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 36 36'); svg.setAttribute('aria-hidden', 'true');
  for (const name of ['track', 'value']) { const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [k,v] of Object.entries({cx:18,cy:18,r:14,pathLength:100,fill:'none','stroke-width':3})) circle.setAttribute(k,String(v));
    circle.setAttribute('class','pl-quota-ring-'+name); svg.append(circle); }
  const ringText = element('span', 'pl-quota-ring-text'); quotaRing.append(svg, ringText);
  const quotaPanel = createApiQuotaPanel({ root, invoke: (method, params) => node?.invoke ? node.invoke(method, params) : Promise.reject(Error('unavailable')),
    onSnapshot(value) {
      const account = activeQuota(value); quotaRing.hidden = !account;
      if (!account) return;
      const gauge = quotaGauge(account); quotaRing.dataset.state = gauge.state; quotaRing.dataset.stale = String(gauge.stale);
      quotaRing.style.setProperty('--quota-remaining', String(gauge.percent ?? 0)); ringText.textContent = gauge.display;
      const amount = gauge.remaining == null ? '额度未知' : `${gauge.label} 剩余 ${gauge.remaining.toFixed(2)} / ${gauge.limit.toFixed(2)} ${gauge.unit}`;
      const label = `${account.name} · ${gauge.percent == null ? '剩余比例未知' : '剩余 '+gauge.display+'%'}${gauge.stale ? ' · 上次数据，待刷新' : ''}`;
      quotaRing.setAttribute('aria-label','当前 API 额度：'+label); quotaRing.title = label+'\n'+amount+'\n点击查看 API 额度'; quotaRing.dataset.tip = label;
    } });
  const quotaButton = iconButton(Wallet, "Prism API 额度", showQuotas, "pl-quota-open");
  const pauseButton = iconButton(Pause, "暂停视觉效果", () => update({paused: !state.paused}));
  const randomButton = iconButton(Shuffle, "随机换一张背景", () => void loadRandomWallpaper(), "pl-random-open");
  const randomTools = element("div", "pl-random-tools");
  const historyToggle = iconButton(ChevronDown, "展开随机壁纸记录", () => {}, "pl-history-toggle");
  randomTools.append(randomButton, historyToggle);
  randomButton.dataset.imageOperation = "";
  const cancelRandomButton = iconButton(X, "取消当前随机换图", () => randomRequest?.abort());
  cancelRandomButton.dataset.randomCancel = ""; cancelRandomButton.hidden = true;
  const dockNotice = element("div", "pl-dock-notice");
  dockNotice.setAttribute("role", "status"); dockNotice.hidden = true;
  dock.append(dockHandle, openButton, usageButton, ...(node?.invoke ? [quotaButton, quotaRing] : []), randomTools, cancelRandomButton, pauseButton, dockToggle, dockNotice);
  root.append(dock);
  const wallpaperHistory = createWallpaperHistory({root, anchor: randomTools, trigger: randomButton, toggle: historyToggle,
    load: () => readRandomHistory({signal: imageOperations.signal}), apply: restoreHistoryWallpaper,
    currentId: () => wallpaper?.historyId, isBusy: () => busy});
  const dockControls = createDockControls({ dock, handle: dockHandle, toggle: dockToggle,
    restoreIcon: createElement(Palette, { "aria-hidden": "true" }), collapseIcon: createElement(Minus, { "aria-hidden": "true" }),
    onChange: update, onInteract: () => wallpaperHistory.close() });
  const loadUsageSnapshot = usageSource?.loadSnapshot || (() => node?.invoke
      ? node.invoke("usage.snapshot")
      : emptyUsageSnapshot("unavailable", "Prism 统计后台未连接，请检查程序连接状态后重试。"));
  const usageDashboard = createUsageDashboard({
    root,
    loadSnapshot: loadUsageSnapshot,
    importSnapshot: usageSource?.importSnapshot,
    onClose() {
      if (!disposed && (!document.activeElement || document.activeElement === document.body)) usageButton.focus();
    },
  });
  const homeUsage = createHomeUsageHost({
    document,
    createView() {
      const view = createHomeUsage({ loadSnapshot: loadUsageSnapshot, onOpenDetails: openUsage });
      const tools = element("div", "pl-runtime pl-home-usage-tools");
      const narrow = window.matchMedia("(max-width: 640px)");
      const placeDock = () => { (narrow.matches ? tools : root).prepend(dock); dockControls.refresh(); };
      view.element.append(tools);
      narrow.addEventListener("change", placeDock);
      placeDock();
      return {
        ...view,
        dispose() {
          narrow.removeEventListener("change", placeDock);
          root.prepend(dock);
          dockControls.refresh();
          view.dispose();
        },
      };
    },
  });
  let controls = new Map(), preview = null, fileName = null, statusNode = null, conflictNode = null;

  function setVariable(name, value) {
    if (!variables.has(name)) variables.set(name, [html.style.getPropertyValue(name), html.style.getPropertyPriority(name)]);
    html.style.setProperty(name, value);
  }
  function hostDark() {
    return html.dataset.theme ? html.dataset.theme === "dark" : !html.classList.contains("electron-light");
  }
  function sync() {
    if (disposed) return;
    conflict = Boolean(document.querySelector(OLD_PACKAGE));
    const theme = resolvePalette(state.theme, hostDark());
    const accent = state.accentMode === "theme" ? theme.accent : state.accent;
    html.setAttribute(MODE, theme.dark ? "dark" : "light");
    html.setAttribute(PALETTE, theme.id);
    const active = !state.paused && !conflict;
    void nativeAppearance?.update(active && state.nativeCaptionContrast && state.theme !== "system" ? (theme.dark ? "dark" : "light") : null);
    html.toggleAttribute(ACTIVE, active);
    const reduceMotion = prefersReducedMotion(document);
    html.toggleAttribute(MOTION, active && state.motion && !reduceMotion);
    if (reduceMotion) { entrance?.cancel(); entrance = null; }
    html.toggleAttribute(FACETS, active && state.facets);
    html.toggleAttribute(OPTICS, active && state.optics);
    html.toggleAttribute(HAS_IMAGE, active && Boolean(objectURL) && state.wallpaperEnabled);
    setVariable("--pl-base", theme.base);
    setVariable("--pl-text", theme.text);
    setVariable("--pl-muted", theme.muted);
    for (const token of ["sidebar", "card", "secondary", "border", "link", "popover", "specular", "sheen", "keycap", "shadow"]) {
      setVariable(`--pl-${token}`, theme[token]);
    }
    setVariable("--pl-accent", accent);
    setVariable("--pl-surface-alpha", String(state.surfaceOpacity / 100));
    setVariable("--pl-conversation-alpha", String(state.conversationOpacity / 100));
    setVariable("--pl-dim", String(state.dim / 100));
    setVariable("--pl-image-blur", `${state.blur}px`);
    setVariable("--pl-glass-blur", `${state.glassBlur}px`);
    setVariable("--pl-image-opacity", String(state.imageOpacity / 100));
    setVariable("--pl-ease", "cubic-bezier(.34,1.4,.64,1)");
    optics.update({enabled: active && state.optics, dark: theme.dark, accent, intensity: state.ambientIntensity / 100,
      hasImage: Boolean(objectURL) && state.wallpaperEnabled, motion: state.motion,
      pointerEffects: state.pointerEffects, pointerStrength: state.pointerStrength / 100,
      continuousAmbient: state.continuousAmbient});
    surfaceEffects.update({enabled: active, motion: state.motion, dark: theme.dark, accent,
      composerBeam: state.composerBeam, sidebarBeam: state.sidebarBeam, beamPalette: state.beamPalette,
      beamSpeed: state.beamSpeed / 100, sidebarStyle: state.sidebarStyle,
      rimLight: state.rimLight, rimStrength: state.rimStrength / 100});
    mascots.update({enabled: active && state.mascots, motion: state.motion,
      interactive: state.mascotInteractive, mode: state.mascotMode, size: state.mascotSize, position: state.mascotPosition,
      catPosition: state.mascotCatPosition, clawdPosition: state.mascotClawdPosition,
      stack: state.mascotStack, season: state.mascotSeason});
    layer.hidden = !active;
    dockControls.update({ dockCollapsed: state.dockCollapsed, dockX: state.dockX, dockY: state.dockY });
    photo.hidden = !objectURL || !state.wallpaperEnabled;
    photo.style.backgroundImage = objectURL ? `url("${objectURL}")` : "none";
    photo.style.backgroundSize = state.fit === "tile" ? "auto 50%" : state.fit;
    photo.style.backgroundRepeat = state.fit === "tile" ? "repeat" : "no-repeat";
    photo.style.backgroundPosition = `${state.positionX}% ${state.positionY}%`;
    photo.dataset.fit = state.fit;
    pauseButton.replaceChildren(createElement(state.paused ? Play : Pause, {width: 18, height: 18, "aria-hidden": "true"}));
    pauseButton.title = state.paused ? "恢复视觉效果" : "暂停视觉效果";
    pauseButton.setAttribute("aria-label", pauseButton.title);
    pauseButton.dataset.tip = pauseButton.title;
    pauseButton.setAttribute("aria-pressed", String(state.paused));
    openButton.dataset.conflict = String(conflict);
    if (preview) {
      preview.style.backgroundImage = objectURL ? `url("${objectURL}")` : "none";
      preview.style.backgroundSize = photo.style.backgroundSize;
      preview.style.backgroundRepeat = photo.style.backgroundRepeat;
      preview.style.backgroundPosition = photo.style.backgroundPosition;
    }
    if (fileName) fileName.textContent = wallpaper ? `${wallpaper.name} · ${wallpaper.width} × ${wallpaper.height}` : "未选择图片";
    if (conflictNode) conflictNode.hidden = !conflict;
    for (const [name, control] of controls) {
      if (control.type === "checkbox") control.checked = state[name];
      else if (control.tagName === "INPUT" || control.tagName === "SELECT") control.value = state[name];
      if (control.output) control.output.textContent = `${state[name]}${control.unit || ""}`;
    }
    root.querySelectorAll("[data-theme-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.themeChoice === state.theme));
    });
    root.querySelectorAll("[data-accent-choice]").forEach(button => {
      button.setAttribute("aria-pressed", String(state.accentMode === "custom" && button.dataset.accentChoice === state.accent));
    });
    root.querySelectorAll("[data-accent-mode]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.accentMode === state.accentMode));
    });
    root.querySelectorAll("[data-motion-level]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.motionLevel === state.motionLevel));
    });
    const sceneTitle = root.querySelector(".pl-scene-label");
    if (sceneTitle) sceneTitle.textContent = theme.name;
  }
  function notify(text, isError = false) {
    status = text;
    statusError = isError;
    if (statusNode) { statusNode.textContent = text; statusNode.dataset.error = String(isError); }
    clearTimeout(noticeTimer);
    dockNotice.textContent = text; dockNotice.dataset.error = String(isError);
    dockNotice.hidden = Boolean(dialog);
    if (!dialog && !randomRequest) noticeTimer = setTimeout(() => { dockNotice.hidden = true; }, 7000);
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { notify("设置无法保存：本地存储不可用。当前效果仅在本次会话中保留。", true); return false; }
  }
  function update(patch) {
    if (Object.hasOwn(patch, "mascotPosition")) patch = { mascotCatPosition: null, mascotClawdPosition: null, ...patch };
    state = normalizeConfig({...state, ...patch}); const saved = persist(); sync(); return saved;
  }
  function scheduleSync() {
    if (!disposed && !frame) frame = requestAnimationFrame(() => { frame = 0; sync(); });
  }
  function performancePreset(name) {
    const previous=state;
    try {
      let saved;
      const text=localStorage.getItem(PERFORMANCE_KEY);
      if(name==='restore') {
        saved=JSON.parse(text||'null');
        state=restorePerformance(state,saved);
      } else {
        if(!text)localStorage.setItem(PERFORMANCE_KEY,JSON.stringify(capturePerformance(state)));
        state=applyPerformance(state,name);
      }
      if(!persist()){state=previous;sync();return;}
      if(name==='restore')localStorage.removeItem(PERFORMANCE_KEY);
      sync();notify(name==='restore'?'已恢复切换预设前的视觉参数。':'性能预设已应用；主题、壁纸及伙伴位置保留。');
    }catch{notify('性能预设未完成：请检查本地存储，或先应用一个预设。',true);}
  }
  function replaceWallpaper(record) {
    const previous = objectURL;
    objectURL = record ? URL.createObjectURL(record.blob) : null;
    wallpaper = record;
    sync();
    if (previous) URL.revokeObjectURL(previous);
  }
  async function loadFile(file) {
    if (!file || busy || disposed) return;
    busy = true;
    const epoch = ++imageEpoch;
    setBusy(true);
    notify("正在处理本地图片…");
    try {
      const record = await prepareWallpaper(file);
      if (disposed || epoch !== imageEpoch) return;
      await saveWallpaper(record, {signal: imageOperations.signal});
      if (disposed || epoch !== imageEpoch) return;
      replaceWallpaper(record);
      if (update({wallpaperEnabled: true})) notify("图片已保存在本地。");
    } catch (error) {
      if (!disposed) notify(`图片未更换：${error.message}`, true);
    } finally {
      busy = false;
      if (!disposed) setBusy(false);
    }
  }
  function setBusy(value) {
    root.querySelectorAll("[data-image-operation]").forEach(node => { node.disabled = value; });
    root.querySelectorAll("[data-random-cancel]").forEach(node => { node.hidden = !randomRequest; });
    randomButton.disabled = value;
    cancelRandomButton.hidden = !randomRequest;
    randomButton.setAttribute("aria-busy", String(Boolean(randomRequest)));
    if (!randomRequest && !dockNotice.hidden) {
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { dockNotice.hidden = true; }, 7000);
    }
  }
  async function loadRandomWallpaper() {
    if (busy || disposed) return;
    wallpaperHistory.close();
    busy = true;
    const epoch = ++imageEpoch;
    const controller = new AbortController(); randomRequest = controller;
    setBusy(true); notify("正在下载栗次元背景…");
    try {
      await readRandomHistory({signal: controller.signal});
      const file = await requestRandomWallpaper({node, source: wallpaperSource, category: state.randomCategory, signal: controller.signal});
      controller.signal.throwIfAborted();
      const record = await prepareWallpaper(file);
      controller.signal.throwIfAborted();
      if (disposed || epoch !== imageEpoch) return;
      const saved = await saveRandomWallpaper(record, {signal: controller.signal, category: state.randomCategory});
      if (disposed || epoch !== imageEpoch) return;
      replaceWallpaper(saved);
      void wallpaperHistory.refresh();
      if (update({wallpaperEnabled: true})) notify("栗次元背景已更换，随机记录和本地图片已保留。");
    } catch (error) {
      if (!disposed) notify(error.name === "AbortError" ? "已取消换图，当前背景已保留。" : `图片未更换：${error.message}`, error.name !== "AbortError");
    } finally {
      if (randomRequest === controller) randomRequest = null;
      busy = false;
      if (!disposed) setBusy(false);
    }
  }
  async function restoreHistoryWallpaper(id) {
    if (busy || disposed) return false;
    busy = true; const epoch = ++imageEpoch; setBusy(true);
    try {
      const record = await restoreRandomWallpaper(id, {signal: imageOperations.signal});
      if (disposed || epoch !== imageEpoch) return false;
      replaceWallpaper(record);
      if (update({wallpaperEnabled: true})) notify("已切回这张随机壁纸。");
      return true;
    } catch (error) { if (!disposed) notify(`切换失败：${error.message}`, true); return false; }
    finally { busy = false; if (!disposed) setBusy(false); }
  }
  async function restoreLocalWallpaper() {
    if (busy || disposed) return;
    busy = true; const epoch = ++imageEpoch; setBusy(true);
    try {
      const record = await readLocalWallpaper();
      if (disposed || epoch !== imageEpoch) return;
      if (!record) { notify("还没有保留的本地图片，请先选择本地图片。", true); return; }
      await saveWallpaper(record, {signal: imageOperations.signal});
      if (disposed || epoch !== imageEpoch) return;
      replaceWallpaper(record);
      if (update({wallpaperEnabled: true})) notify("已恢复本地图片。");
    } catch (error) { if (!disposed) notify(`恢复失败：${error.message}`, true); }
    finally { busy = false; if (!disposed) setBusy(false); }
  }
  async function clearWallpaper() {
    if (busy) return;
    busy = true;
    ++imageEpoch;
    setBusy(true);
    try { await removeWallpaper({signal: imageOperations.signal}); if (!disposed) { replaceWallpaper(null); notify("本地背景图片已移除。"); } }
    catch (error) { if (!disposed) notify(`移除失败：${error.message}`, true); }
    finally { busy = false; if (!disposed) setBusy(false); }
  }

  function section(title) {
    const box = element("section", "pl-section");
    box.append(element("h3", "", title));
    return box;
  }
  function range(name, label, min, max, unit = "") {
    const row = element("label", "pl-field");
    const line = element("span", "pl-field-title");
    const output = element("output");
    line.append(element("span", "", label), output);
    const input = element("input");
    input.type = "range"; input.min = min; input.max = max; input.step = "1";
    input.setAttribute("aria-label", label); input.dataset.config = name;
    input.output = output; input.unit = unit;
    input.addEventListener("input", () => update({[name]: Number(input.value)}));
    controls.set(name, input);
    row.append(line, input);
    return row;
  }
  function toggle(name, label) {
    const row = element("label", "pl-toggle-row");
    const input = element("input", "pl-switch");
    input.type = "checkbox"; input.setAttribute("role", "switch"); input.setAttribute("aria-label", label);
    input.addEventListener("change", () => update({[name]: input.checked}));
    controls.set(name, input);
    row.append(element("span", "", label), input);
    return row;
  }
  function select(name, label, choices) {
    const row = element("label", "pl-select-row");
    const input = element("select"); input.setAttribute("aria-label", label);
    for (const [value, text] of choices) {
      const option = element("option", "", text); option.value = value; input.append(option);
    }
    input.addEventListener("change", () => update({[name]: input.value}));
    controls.set(name, input); row.append(element("span", "", label), input);
    return row;
  }
  function renderContent(content) {
    conversationTools.unmount();
    controls = new Map(); preview = fileName = null;
    content.replaceChildren();
    if (activeTab === "appearance") {
      const themes = section("界面配色");
      const choices = element("div", "pl-themes");
      Object.entries(THEMES).forEach(([key, theme]) => {
        const button = element("button", "pl-theme");
        button.type = "button"; button.dataset.themeChoice = key;
        button.setAttribute("aria-label", `${theme.label} ${theme.name}`);
        const swatch = element("span", "pl-theme-swatch");
        swatch.style.background = `rgb(${theme.base})`;
        swatch.append(createElement(key === "system" ? Sparkles : Check, {width: 14, height: 14}));
        const info = element("span", "pl-theme-info");
        info.append(element("span", "", theme.label), element("small", "", theme.name));
        const thumb = element("span", "pl-theme-preview");
        for (const color of [theme.sidebar, `rgb(${theme.base})`, theme.card]) {
          const strip = element("span"); strip.style.background = color; thumb.append(strip);
        }
        button.append(swatch, info, thumb);
        button.addEventListener("click", () => update({theme: key}));
        choices.append(button);
      });
      themes.append(choices);
      themes.append(toggle("nativeCaptionContrast", "窗口按钮随主题适配"),
        element("p", "pl-about", "让右上角最小化、最大化和关闭图标随深浅主题保持清晰。仅支持已验证的 Windows 客户端；启用时同步 Codex 外观设置（影响其他窗口），暂停、关闭此项或断开 Prism 后恢复。自动主题不接管。"));
      const accents = section("强调色");
      const accentModes = element("div", "pl-segmented");
      for (const [mode, label] of [["theme", "原版主题色"], ["custom", "自定义"]]) {
        const button = element("button", "", label); button.type = "button"; button.dataset.accentMode = mode;
        button.addEventListener("click", () => update({accentMode: mode})); accentModes.append(button);
      }
      const swatches = element("div", "pl-swatches");
      for (const color of ["#669df6", "#9b72cb", "#d97757", "#fbbc04", "#50a37b", "#c4c4ce"]) {
        const button = element("button", "pl-swatch");
        button.type = "button"; button.style.background = color; button.dataset.accentChoice = color;
        button.setAttribute("aria-label", `强调色 ${color}`); button.title = color;
        button.append(createElement(Check, {width: 16, height: 16, "aria-hidden": "true"}));
        button.addEventListener("click", () => update({accent: color, accentMode: "custom"})); swatches.append(button);
      }
      const custom = element("input", "pl-color"); custom.type = "color"; custom.setAttribute("aria-label", "自定义强调色");
      custom.addEventListener("input", () => update({accent: custom.value, accentMode: "custom"})); controls.set("accent", custom);
      swatches.append(custom); accents.append(accentModes, swatches);
      const material = section("Smoked Obsidian");
      material.append(toggle("facets", "切面玻璃"), range("surfaceOpacity", "面板不透明度", 0, 100, "%"),
        range("glassBlur", "玻璃模糊", 0, 40, " px"), range("conversationOpacity", "对话遮罩", 0, 100, "%"));
      const optical = section("光学与动态");
      optical.append(toggle("optics", "棱镜波场"), range("ambientIntensity", "光场强度", 0, 100, "%"),
        toggle("pointerEffects", "鼠标交互波纹"), range("pointerStrength", "交互强度", 0, 100, "%"),
        toggle("rimLight", "鼠标光谱边缘"), range("rimStrength", "边缘反光强度", 0, 100, "%"),
        toggle("continuousAmbient", "持续环境波场"),
        toggle("motion", "轻量动态效果"));
      const levels = element("div", "pl-segmented");
      for (const [level, label] of [["subtle", "轻柔"], ["standard", "标准"], ["ultra", "灵动"]]) {
        const button = element("button", "", label); button.type = "button"; button.dataset.motionLevel = level;
        button.addEventListener("click", () => update({motionLevel: level})); levels.append(button);
      }
      optical.append(levels);
      const companions = section("像素小伙伴");
      companions.append(toggle("mascots", "显示像素小伙伴"), toggle("mascotInteractive", "允许抚摸和拖动"),
        select("mascotMode", "伙伴组合", [["duo", "小喵 + 小蟹"], ["cat", "只显示小喵"], ["clawd", "只显示小蟹"]]),
        range("mascotSize", "伙伴像素大小", 2, 4, " px"),
        range("mascotPosition", "伙伴在输入框上沿的位置", 0, 100, "%"),
        select("mascotStack", "伙伴叠放", [["none", "并排"], ["cat-on-clawd", "小喵在小蟹头上"], ["clawd-on-cat", "小蟹在小喵头上"]]),
        select("mascotSeason", "季节装饰", [["auto", "跟随季节"], ["off", "关闭"], ["spring", "春 · 花与花瓣"], ["summer", "夏 · 绿芽与萤光"], ["autumn", "秋 · 落叶"], ["winter", "冬 · 飘雪与积雪"]]),
        element("p", "pl-about", "点击冒爱心；单独拖动伙伴，放到另一位头顶可叠放，拖动上层可拆开。方向键左右移动，上/下键叠放或拆开。跟随季节使用本机月份（12–2 月为冬季）。空闲休息；减少动态时保留静态装饰。"));
      content.append(themes, accents, companions, material, optical);
    } else if (activeTab === "background") {
      const source = section("背景图片");
      preview = element("div", "pl-preview");
      preview.setAttribute("role", "img"); preview.setAttribute("aria-label", "当前本地背景预览");
      fileName = element("div", "pl-filename");
      const actions = element("div", "pl-image-actions");
      const file = element("input"); file.type = "file"; file.accept = "image/png,image/jpeg,image/webp";
      file.hidden = true; file.dataset.imageOperation = ""; file.setAttribute("aria-label", "选择本地背景图片");
      file.addEventListener("change", () => { void loadFile(file.files?.[0]); file.value = ""; });
      const upload = iconButton(Upload, "选择本地图片", () => file.click(), "pl-primary");
      upload.append(element("span", "", "选择图片")); upload.dataset.imageOperation = "";
      const remove = iconButton(Trash2, "移除背景图片", () => void clearWallpaper()); remove.dataset.imageOperation = "";
      actions.append(upload, remove, file);
      source.append(preview, fileName, actions, toggle("wallpaperEnabled", "显示背景图片"));
      const random = section("栗次元随机背景");
      const randomCategory = element("label", "pl-select-row");
      randomCategory.append(element("span", "", "图片分类"));
      const category = element("select"); category.setAttribute("aria-label", "随机背景分类");
      category.dataset.imageOperation = "";
      for (const [value, text] of [["pc", "二次元横图"], ["fj", "风景"], ["moe", "二次元精选"],
        ["ys", "原神"], ["miku", "初音未来"], ["mp", "手机竖图"]]) {
        const option = element("option", "", text); option.value = value; category.append(option);
      }
      category.addEventListener("change", () => update({randomCategory: category.value}));
      controls.set("randomCategory", category); randomCategory.append(category);
      const randomActions = element("div", "pl-image-actions");
      const randomize = iconButton(Shuffle, "下载随机背景", () => void loadRandomWallpaper(), "pl-primary");
      randomize.append(element("span", "", "随机换一张")); randomize.dataset.imageOperation = "";
      const restore = iconButton(RotateCcw, "恢复本地图片", () => void restoreLocalWallpaper()); restore.dataset.imageOperation = "";
      const cancel = iconButton(X, "取消随机换图", () => randomRequest?.abort()); cancel.dataset.randomCancel = "";
      const history = iconButton(History, "查看随机壁纸记录", () => wallpaperHistory.open({focus: true, from: history}));
      history.append(element("span", "", "随机记录"));
      randomActions.append(randomize, history, restore, cancel);
      const credit = element("a", "pl-credit", "图片来源：栗次元 · t.alcy.cc");
      credit.href = "https://t.alcy.cc/"; credit.target = "_blank"; credit.rel = "noopener noreferrer";
      random.append(randomCategory, randomActions, credit);
      const layout = section("图片布局");
      const selectLabel = element("label", "pl-select-row"); selectLabel.append(element("span", "", "适配方式"));
      const select = element("select"); select.setAttribute("aria-label", "适配方式");
      for (const [value, text] of [["cover", "填满窗口"], ["contain", "完整显示"], ["tile", "平铺"]]) {
        const option = element("option", "", text); option.value = value; select.append(option);
      }
      select.addEventListener("change", () => update({fit: select.value})); controls.set("fit", select);
      selectLabel.append(select);
      layout.append(selectLabel, range("positionX", "水平位置", 0, 100, "%"), range("positionY", "垂直位置", 0, 100, "%"));
      const image = section("图片效果");
      image.append(range("dim", "底色遮罩", 0, 100, "%"), range("imageOpacity", "图片不透明度", 0, 100, "%"), range("blur", "图片模糊", 0, 40, " px"));
      content.append(source, random, layout, image);
    } else {
      const usage = section("用量统计");
      const statistics = iconButton(BarChart3, "打开用量统计", openUsage);
      statistics.append(element("span", "", "用量统计"));
      usage.append(statistics);
      const power = section("Powertools");
      const performance = section("性能预设");
      const presets=element('div','pl-action-row');
      for(const [name,label] of [['light','轻量'],['balanced','均衡'],['full','完整'],['restore','恢复原设置']]){
        const button=element('button','pl-icon',label);button.type='button';button.setAttribute('aria-label','性能预设：'+label);
        button.addEventListener('click',()=>performancePreset(name));presets.append(button);
      }
      performance.append(presets,element('p','pl-about','轻量保留静态主题、壁纸和伙伴；均衡使用默认动效；完整开启持续波场与灵动效果。首次切换前保存原视觉参数，可一键恢复。诊断与备份在 Prism 原生窗口「维护中心」。'));
      power.append(toggle("composerBeam", "输入框任务流光"), toggle("sidebarBeam", "侧栏任务流光"),
        select("beamPalette", "流光配色", [["gemini", "Gemini"], ["aurora", "Aurora"], ["colorful", "Colorful"], ["neon", "Neon"], ["accent", "主题强调色"]]),
        range("beamSpeed", "流光速度", 25, 200, "%"),
        select("sidebarStyle", "侧栏样式", [["sweep", "扫光"], ["pulse-inner", "内侧脉冲"], ["pulse-outside", "外侧脉冲"]]));
      const conversation = section("已加载消息");
      conversationTools.mount(conversation);
      const config = section("配置");
      const toolbar = section("快捷栏");
      const resetDock = iconButton(RotateCcw, "恢复快捷栏默认位置", () => dockControls.reset());
      resetDock.append(element("span", "", "恢复默认位置"));
      toolbar.append(toggle("dockCollapsed", "最小化快捷栏"), resetDock,
        element("p", "pl-about", "拖动快捷栏左侧手柄调整位置；点击右侧减号收起，点击 Prism 图标展开。收起入口也可拖动。方向键移动，Home 或双击手柄恢复默认位置，位置与收起状态自动保存。"));
      const row = element("div", "pl-action-row");
      const exportButton = iconButton(Download, "导出外观配置", exportConfig); exportButton.append(element("span", "", "导出"));
      const importFile = element("input"); importFile.type = "file"; importFile.accept = ".json,application/json"; importFile.hidden = true;
      importFile.setAttribute("aria-label", "导入外观配置");
      importFile.addEventListener("change", async () => {
        const file = importFile.files?.[0]; importFile.value = "";
        if (!file) return;
        try {
          if (file.size > 65536) throw new Error("配置文件过大");
          const input = JSON.parse(await file.text());
          if (!input || typeof input !== "object" || Array.isArray(input) || input.version !== 1) throw new Error("配置格式或版本不支持");
          if (disposed) return;
          state = normalizeConfig(input); const saved = persist(); sync(); if (saved) notify("外观配置已导入。");
        } catch (error) { if (!disposed) notify(`导入失败：${error.message}`, true); }
      });
      const importButton = iconButton(Upload, "导入外观配置", () => importFile.click()); importButton.append(element("span", "", "导入"));
      row.append(exportButton, importButton, importFile);
      const reset = iconButton(RotateCcw, "恢复默认外观，保留图片", () => { if (update(DEFAULT_CONFIG)) notify("已恢复默认外观，图片仍保留。"); });
      reset.append(element("span", "", "恢复默认外观"));
      config.append(row, reset);
      const pause = section("运行状态"); pause.append(toggle("paused", "暂停全部视觉效果"));
      const about = section("Prism for Codex 0.9.0-alpha.19");
      about.append(element("p", "pl-about", "Unofficial Codex port · GPL-3.0-only"));
      const credit = element("a", "pl-credit", "Obsidian Prism · RMvdesi");
      credit.href = "https://github.com/RMvdesi/obsidian-prism";
      credit.target = "_blank"; credit.rel = "noopener noreferrer";
      about.append(credit);
      const powerCredit = element("a", "pl-credit", "Agy Powertools · WhiteBr1ck · MIT");
      powerCredit.href = "https://github.com/WhiteBr1ck/agy-powertools";
      powerCredit.target = "_blank"; powerCredit.rel = "noopener noreferrer";
      about.append(powerCredit);
      content.append(usage, toolbar, performance, power, conversation, config, pause, about);
    }
    sync(); setBusy(busy);
  }
  function exportConfig() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], {type: "application/json"}));
    const link = element("a"); link.href = url; link.download = "prism-local-config.json"; link.click();
    URL.revokeObjectURL(url); notify("已导出外观配置，不包含图片。");
  }
  function openUsage() {
    if (disposed) return;
    quotaPanel.close();
    closeDialog();
    usageDashboard.open();
  }
  function openDialog() {
    wallpaperHistory.close();
    quotaPanel.close();
    if (dialog || disposed) return;
    dockNotice.hidden = true;
    usageDashboard.close();
    returnFocus = document.activeElement;
    dialog = element("div", "pl-overlay");
    const panel = element("section", "pl-panel");
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true"); panel.setAttribute("aria-label", "Prism Local 外观设置");
    const head = element("header", "pl-header");
    const title = element("div", "pl-title");
    const brandText = element("div", "pl-brand-text");
    brandText.append(element("span", "pl-kicker", "PRISM / CODEX"), element("h2", "", "外观控制中心"));
    title.append(createElement(Sparkles, {width: 22, height: 22}), brandText);
    const close = iconButton(X, "关闭外观设置", closeDialog);
    head.append(title, close);
    conflictNode = element("div", "pl-conflict", "检测到其他背景层。Prism 已暂停视觉效果，请关闭冲突背景层后恢复。现有配置已保留。");
    conflictNode.setAttribute("role", "status");
    const tabs = element("div", "pl-tabs"); tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "外观设置分类");
    const content = element("div", "pl-content"); content.id = "pl-settings-content"; content.setAttribute("role", "tabpanel");
    [["appearance", "外观", Palette], ["background", "背景", ImageIcon], ["more", "更多", SlidersHorizontal]].forEach(([key, text, icon]) => {
      const tab = element("button", "pl-tab"); tab.type = "button"; tab.setAttribute("role", "tab");
      tab.id = `pl-tab-${key}`; tab.setAttribute("aria-controls", content.id);
      tab.append(createElement(icon, {width: 16, height: 16, "aria-hidden": "true"}), element("span", "", text));
      const select = () => {
        activeTab = key;
        tabs.querySelectorAll("[role=tab]").forEach(node => {
          node.setAttribute("aria-selected", String(node === tab)); node.tabIndex = node === tab ? 0 : -1;
        });
        content.setAttribute("aria-labelledby", tab.id); renderContent(content);
      };
      tab.addEventListener("click", select);
      tab.addEventListener("keydown", event => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const buttons = [...tabs.children]; const index = buttons.indexOf(tab);
        const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
          (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].click(); buttons[next].focus();
      });
      tabs.append(tab);
      tab.setAttribute("aria-selected", String(key === activeTab)); tab.tabIndex = key === activeTab ? 0 : -1;
    });
    content.setAttribute("aria-labelledby", `pl-tab-${activeTab}`);
    const scene = element("aside", "pl-preview-pane");
    scene.setAttribute("aria-label", "主题预览");
    const sceneLabel = element("div", "pl-scene-label");
    const sample = element("div", "pl-scene");
    sample.setAttribute("aria-hidden", "true");
    const sceneSidebar = element("div", "pl-scene-sidebar");
    sceneSidebar.append(element("strong", "", "Codex"));
    for (const label of ["Workspace", "prism_codex", "Theme migration"]) sceneSidebar.append(element("span", "", label));
    const sceneMain = element("div", "pl-scene-main");
    sceneMain.append(element("div", "pl-scene-message", "Refine the workspace."),
      element("div", "pl-scene-code", "const prism = {\n  surface: 'obsidian',\n  light: 'refracted'\n};"),
      element("div", "pl-scene-composer", "Ask Codex…"));
    sample.append(sceneSidebar, sceneMain);
    scene.append(sceneLabel, sample);
    const body = element("div", "pl-body");
    body.append(tabs, content, scene);
    const footer = element("footer", "pl-footer");
    statusNode = element("p", "pl-status", status); statusNode.dataset.error = String(statusError); statusNode.setAttribute("role", "status");
    const credit = element("a", "pl-credit", "Based on Obsidian Prism · RMvdesi");
    credit.href = "https://github.com/RMvdesi/obsidian-prism"; credit.target = "_blank"; credit.rel = "noopener noreferrer";
    footer.append(statusNode, credit);
    panel.append(head, conflictNode, body, footer); dialog.append(panel); root.append(dialog);
    dialog.addEventListener("pointerdown", event => { if (event.target === dialog) closeDialog(); });
    dialog.addEventListener("keydown", event => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeDialog(); return; }
      if (event.key !== "Tab") return;
      const focusables = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')]
        .filter(node => node.getClientRects().length && node.tabIndex >= 0);
      const first = focusables[0], last = focusables.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    });
    renderContent(content); close.focus();
    entrance = animateEntrance(panel, {enabled: state.motion, level: state.motionLevel});
  }
  function closeDialog() {
    wallpaperHistory.close();
    const hadDialog = Boolean(dialog), previousFocus = returnFocus;
    entrance?.cancel(); entrance = null;
    conversationTools.unmount();
    dialog?.remove(); dialog = null; controls.clear(); preview = fileName = statusNode = conflictNode = null;
    returnFocus = null;
    if (hadDialog && previousFocus?.isConnected && (!disposed || !root.contains(previousFocus))) previousFocus.focus();
  }

  const observer = new MutationObserver(scheduleSync);
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionPreference.addEventListener("change", scheduleSync);
  observer.observe(html, {attributes: true, attributeFilter: ["data-theme", "class", "data-reduced-motion", "data-codex-tweaks-cbgp-theme"]});
  observer.observe(document.body, {childList: true});
  const initialEpoch = imageEpoch;
  void readWallpaper().then(record => {
    if (!disposed && imageEpoch === initialEpoch) replaceWallpaper(record);
  }).catch(error => { if (!disposed) notify(`本地图片读取失败：${error.message}`, true); });
  sync();

  function dispose() {
    if (disposed) return;
    disposed = true; ++imageEpoch;
    clearTimeout(noticeTimer);
    imageOperations.abort();
    randomRequest?.abort();
    wallpaperHistory.dispose();
    observer.disconnect(); motionPreference.removeEventListener("change", scheduleSync); if (frame) cancelAnimationFrame(frame);
    closeDialog(); quotaPanel.dispose(); homeUsage.dispose(); dockControls.dispose(); usageDashboard.dispose(); conversationTools.dispose(); mascots.dispose(); surfaceEffects.dispose(); optics.dispose(); root.remove(); layer.remove();
    if (objectURL) URL.revokeObjectURL(objectURL);
    for (const [key, value] of attrs) { if (value === null) html.removeAttribute(key); else html.setAttribute(key, value); }
    for (const [key, [value, priority]] of variables) {
      if (value) html.style.setProperty(key, value, priority); else html.style.removeProperty(key);
    }
    if (globalThis[RUNTIME] === dispose) delete globalThis[RUNTIME];
    return nativeAppearance?.dispose();
  }
  globalThis[RUNTIME] = dispose;
  if (onCleanup) onCleanup(dispose); else api?.registerCleanup?.(dispose);
  return dispose;
}
