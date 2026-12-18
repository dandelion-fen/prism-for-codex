import { randomBytes } from 'node:crypto';
import { CDP } from './cdp.js';
import { fetchRandomWallpaper } from '../src/random-wallpaper.js';

export function allowedTarget(target, testOrigin = '') {
  if (target?.type !== 'page') return false;
  try {
    const url = new URL(target.url);
    if (testOrigin) return url.origin === testOrigin && url.pathname === '/preview/index.html';
    return url.protocol === 'app:' && url.hostname === '-' && url.pathname === '/index.html' &&
      url.searchParams.get('initialRoute') !== '/avatar-overlay';
  } catch { return false; }
}

export async function attachRenderer({ target, endpoint, javascript, css, usage, quotas, onManageQuotas = () => {}, onMarkQuota = () => {}, testOrigin = '', onClosed = () => {} }) {
  if (!allowedTarget(target, testOrigin)) throw new Error('Unsupported Codex page.');
  const socketUrl = new URL(target.webSocketDebuggerUrl);
  if (socketUrl.port !== new URL(endpoint).port) throw new Error('Unexpected DevTools port.');
  const cdp = new CDP(socketUrl.href);
  const suffix = randomBytes(12).toString('hex');
  const binding = '__prismNative_' + suffix, callback = '__prismReply_' + suffix;
  const contexts = new Set(), downloads = new Map();
  let closed = false, scriptId, frame;
  cdp.on('closed', () => { for (const controller of downloads.values()) controller.abort(); contexts.clear(); closed = true; onClosed(); });
  const expectedLocation = testOrigin ? `u.origin===${JSON.stringify(testOrigin)}&&u.pathname==='/preview/index.html'`
    : "u.protocol==='app:'&&u.hostname==='-'&&u.pathname==='/index.html'";
  const expression = `(()=>{if(window.top!==window.self)return;const u=new URL(location.href);if(!(${expectedLocation})||u.searchParams.get('initialRoute')==='/avatar-overlay')return;const start=async()=>{try{await globalThis.__prismStandalone?.dispose?.();const old=globalThis[Symbol.for('codex-tweaks.prism-local.runtime')];if(typeof old==='function')await old();if(document.querySelector('[data-codex-tweaks-prism-root]'))return;const s=document.createElement('style');s.id='prism-standalone-style';s.textContent=${JSON.stringify(css)};document.head.append(s);globalThis.__prismStandaloneConfig=${JSON.stringify({binding,callback})};${javascript}\n}catch(error){globalThis.__prismStandaloneBootError=String(error?.message||'startup-error');document.getElementById('prism-standalone-style')?.remove();}};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else return start();})()`;
  cdp.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.auxData?.isDefault && context.auxData.frameId === frame &&
      (context.origin === (testOrigin || 'app://-'))) contexts.add(context.id);
  });
  cdp.on('Runtime.executionContextDestroyed', ({ executionContextId }) => contexts.delete(executionContextId));
  cdp.on('Runtime.executionContextsCleared', () => contexts.clear());
  cdp.on('Runtime.bindingCalled', async event => {
    if (event.name !== binding || !contexts.has(event.executionContextId) || typeof event.payload !== 'string' || event.payload.length > 1024) return;
    let request;
    try { request = JSON.parse(event.payload); } catch { return; }
    if (!Number.isSafeInteger(request.id) || request.id < 1) return;
    const response = { id: request.id };
    try {
      if (request.method === 'usage.snapshot') response.result = await usage.loadSnapshot();
      else if (request.method === 'quota.snapshot') response.result = quotas?.snapshot() || { version: 1, accounts: [], activeId: '' };
      else if (request.method === 'quota.refresh') {
        // Large account lists report progress without exceeding the renderer RPC deadline.
        void quotas?.refresh({ force: true, id: request.params?.id }).catch(() => {});
        response.result = { requested: true };
      }
      else if (request.method === 'quota.manage') { onManageQuotas(); response.result = { opened: true }; }
      else if (request.method === 'quota.mark') {
        const id = request.params?.id;
        if (typeof id !== 'string' || (id && !quotas?.snapshot().accounts.some(row => row.id === id))) throw Error('account');
        onMarkQuota(id); response.result = { requested: true };
      }
      else if (request.method === 'wallpaper.random') {
        const { category, requestId } = request.params || {};
        if (!/^[a-f0-9-]{36}$/.test(requestId || '') || downloads.has(requestId) || downloads.size >= 2) throw new Error('Invalid request.');
        const controller = new AbortController(); downloads.set(requestId, controller);
        try { response.result = await fetchRandomWallpaper({ category, signal: controller.signal }); }
        finally { downloads.delete(requestId); }
      } else if (request.method === 'wallpaper.cancel') {
        const controller = downloads.get(request.params?.requestId); controller?.abort();
        response.result = { cancelled: Boolean(controller) };
      } else throw new Error('Unsupported operation.');
    } catch { response.error = '操作未完成，请检查 Prism 连接后重试；现有数据和壁纸已保留。'; }
    if (!closed && contexts.has(event.executionContextId)) await cdp.send('Runtime.evaluate', {
      expression: `globalThis[${JSON.stringify(callback)}]?.(${JSON.stringify(response)})`, contextId: event.executionContextId,
    });
  });
  try {
    await cdp.send('Page.enable');
    const tree = await cdp.send('Page.getFrameTree'); frame = tree.frameTree.frame.id;
    await cdp.send('Runtime.enable');
    await cdp.send('Runtime.addBinding', { name: binding });
    const registered = await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: expression }); scriptId = registered.identifier;
    const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error('Prism injection failed.');
    const check = await cdp.send('Runtime.evaluate', { expression: 'Boolean(globalThis.__prismStandalone)', returnByValue: true });
    if (!check.result?.value) throw new Error('Prism is already active in another host, or the page is still loading.');
    return {
      cdp,
      async diagnostics(){
        const result=await cdp.send('Runtime.evaluate',{returnByValue:true,expression:`(()=>{let s={};try{s=JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')||'{}')}catch{};return {version:globalThis.__prismStandalone?.version||null,roots:document.querySelectorAll('[data-codex-tweaks-prism-root]').length,styles:document.querySelectorAll('#prism-standalone-style').length,visibility:document.visibilityState,bootErrorPresent:!!globalThis.__prismStandaloneBootError,settings:Object.fromEntries(['paused','motion','motionLevel','optics','continuousAmbient','glassBlur','blur','mascots','composerBeam','sidebarBeam'].filter(k=>['boolean','number'].includes(typeof s[k])||(k==='motionLevel'&&['subtle','standard','ultra'].includes(s[k]))).map(k=>[k,s[k]]))}})()`});
        if(result.exceptionDetails)throw Error('diagnostics');return result.result?.value;
      },
      async isBusy() {
        if (closed) throw new Error('Codex 连接已断开，请重新连接后更新。');
        const response = await cdp.send('Runtime.evaluate', { returnByValue: true, expression:
          "(()=>{const visible=n=>!!n.getClientRects().length&&!n.closest('[hidden],[aria-hidden=\"true\"]')&&getComputedStyle(n).visibility!=='hidden';return [...document.querySelectorAll('[data-sidebar-indicator=\"working\"],[data-sidebar-indicator=\"approval\"],[data-sidebar-indicator=\"input\"],button[aria-label=\"Stop\"],button[aria-label=\"Stop generating\"],button[aria-label=\"停止\"],button[aria-label=\"停止生成\"]')].some(visible)})()" });
        if (response.exceptionDetails || typeof response.result?.value !== 'boolean') throw new Error('Codex 任务状态检查失败，请稍后重试更新。');
        return response.result.value;
      },
      async notifyUsage() { if (!closed) await cdp.send('Runtime.evaluate', { expression: "document.dispatchEvent(new Event('prism:usage-updated'))" }); },
      async notifyQuotas() { if (!closed) await cdp.send('Runtime.evaluate', { expression: "document.dispatchEvent(new Event('prism:quotas-updated'))" }); },
      async dispose() {
        if (closed) return;
        for (const controller of downloads.values()) controller.abort();
        try {
          if (scriptId) await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: scriptId });
          await cdp.send('Runtime.evaluate', { expression: 'globalThis.__prismStandalone?.dispose?.()', awaitPromise: true });
          await cdp.send('Runtime.removeBinding', { name: binding });
        } finally { cdp.close(); }
      },
    };
  } catch (error) {
    if (scriptId) await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: scriptId }).catch(() => {});
    cdp.close(); throw error;
  }
}
