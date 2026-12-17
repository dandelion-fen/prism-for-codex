import { activate } from '../src/index.js';
import { createHostNativeAppearance } from './native-appearance.js';

const config = globalThis.__prismStandaloneConfig;
if (!config || !/^[a-zA-Z0-9_]+$/.test(config.binding) || !/^[a-zA-Z0-9_]+$/.test(config.callback)) throw new Error('Missing Prism bridge.');
globalThis.__prismStandalone?.dispose?.();
if (document.querySelector('[data-codex-tweaks-prism-root]')) throw new Error('Prism is already loaded by another host.');
let sequence = 0, cleanup, stopped = false;
const pending = new Map();
const callback = response => {
  const request = pending.get(response.id);
  if (!request) return;
  pending.delete(response.id); clearTimeout(request.timer);
  response.error ? request.reject(new Error(response.error)) : request.resolve(response.result);
};
Object.defineProperty(globalThis, config.callback, { configurable: true, value: callback });
const invoke = (method, params) => new Promise((resolve, reject) => {
  if (stopped) { reject(new Error('Prism 已断开。')); return; }
  const id = ++sequence;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error('Prism 后台响应超时。')); }, 35000);
  pending.set(id, { resolve, reject, timer });
  try { globalThis[config.binding](JSON.stringify({ id, method, params })); }
  catch { pending.delete(id); clearTimeout(timer); reject(new Error('Prism 后台未连接。')); }
});
const nativeAppearance = createHostNativeAppearance();
cleanup = activate({ node: { invoke }, usageSource: { loadSnapshot: () => invoke('usage.snapshot') }, nativeAppearance });
globalThis.__prismStandalone = {
  version: '0.9.0-alpha.16',
  get nativeCaptionStatus() { return nativeAppearance.status; },
  dispose() {
    if (stopped) return;
    stopped = true; const restored = cleanup?.();
    for (const request of pending.values()) { clearTimeout(request.timer); request.reject(new Error('Prism 已停止。')); }
    pending.clear(); delete globalThis[config.callback];
    document.getElementById('prism-standalone-style')?.remove();
    delete globalThis.__prismStandalone;
    return restored;
  },
};
