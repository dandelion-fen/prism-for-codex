// Development verification of Prism's own widget only. No chat text is read.
import assert from 'node:assert/strict';
import { CDP } from '../standalone/cdp.js';
import { allowedTarget } from '../standalone/injector.js';

const port = process.argv[2] || '9346';
if (!['9335', '9346'].includes(port)) throw new Error('Unsupported local Prism port.');
const endpoint = 'http://127.0.0.1:' + port;
const targets = await (await fetch(endpoint + '/json/list', { signal: AbortSignal.timeout(3000), redirect: 'error' })).json();
const target = targets.find(item => allowedTarget(item));
if (!target) throw new Error('No supported Codex page found.');
const cdp = new CDP(target.webSocketDebuggerUrl);
try {
  const evaluate = async expression => {
    const result = await cdp.send('Runtime.evaluate', { expression, returnByValue: true });
    if (result.exceptionDetails) throw new Error('Prism verification expression failed.');
    return result.result?.value;
  };
  const initial = await evaluate('({version:globalThis.__prismStandalone?.version,hasUsageButton:!!document.querySelector(".pl-usage-open")})');
  assert.equal(initial.version, '0.9.0-alpha.12'); assert.equal(initial.hasUsageButton, true);
  await evaluate('document.querySelector(".pl-usage-open").click()');
  let state;
  for (let attempt = 0; attempt < 40; attempt++) {
    state = await evaluate(`(()=>{const root=document.querySelector('[data-prism-usage-dashboard]');if(!root)return null;
      const metrics=[...root.querySelectorAll('.pl-usage-metric-value')];return {
        version:root.querySelector('.pl-usage-build')?.textContent,
        hasOfficialSource:!!root.querySelector('.pl-usage-pricing a'),
        hasVerifiedDate:root.querySelector('.pl-usage-pricing')?.textContent.includes('2026-12-14'),
        hasEstimatedCost:!!metrics[2]?.textContent && metrics[2].textContent!=='--',
        recordedDays:root.querySelectorAll('.pl-usage-daily tbody tr').length,
        hasHistoricalCost:[...root.querySelectorAll('.pl-usage-daily tbody tr')].some(row=>row.dataset.usageDate!=='2026-12-08'&&row.querySelector('td:last-child')?.textContent!=='--'),
        isLoading:root.querySelector('[aria-label="刷新用量统计"]')?.dataset.loading==='true'
      };})()`);
    if (state && !state.isLoading && state.recordedDays) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.equal(state?.hasOfficialSource, true); assert.equal(state?.hasVerifiedDate, true);
  assert.equal(state?.hasEstimatedCost, true); assert.equal(state?.hasHistoricalCost, true);
  console.log(JSON.stringify({ result: 'PASS live renderer, official pricing and actual historical cost rows', ...state }));
} finally { cdp.close(); }
