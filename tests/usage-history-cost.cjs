const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { build } = require('esbuild');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const artifacts = path.join(__dirname, 'artifacts', 'usage-history-cost');
const row = (model, costUsd) => ({ model, inputTokens: 100, cachedInputTokens: 40, outputTokens: 20, costUsd });
const snapshot = {
  schemaVersion: 1, status: 'ready', collectedBy: 'prism-native', timezone: 'Asia/Shanghai',
  scannedAt: '2026-12-08T04:00:00Z', incomplete: false,
  officialPricing: { verifiedAt: '2026-12-08' },
  days: [
    { date: '2026-12-03', models: [row('free-model', 0)] },
    { date: '2026-12-04', models: [row('priced-model', 1.25), row('unpriced-model', null)] },
    { date: '2026-12-05', models: [row('unpriced-model', null)] },
    { date: '2026-12-08', models: [row('priced-model', 2)] },
  ],
};

async function main() {
  const bundle = await build({ stdin: { contents: 'import {createHomeUsage} from "./src/usage-home.js"; import {createUsageDashboard} from "./src/usage-dashboard.js"; Object.assign(window,{createHomeUsage,createUsageDashboard});',
    resolveDir: root, sourcefile: 'history-cost-test.js' }, bundle: true, write: false, outfile: 'history-cost.js', format: 'iife', platform: 'browser' });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  try {
    await fs.mkdir(artifacts, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => { requests.push(route.request().url()); return route.abort(); });
    await page.setContent('<!doctype html><html><body style="margin:0;background:#111;color:#eee"><main id="mount" style="max-width:700px;margin:20px auto"></main></body></html>');
    await page.evaluate(() => {
      const NativeDate = Date, frozen = NativeDate.parse('2026-12-08T04:00:00Z');
      window.Date = class extends NativeDate { constructor(...args) { super(...(args.length ? args : [frozen])); } static now() { return frozen; } };
    });
    await page.addStyleTag({ content: bundle.outputFiles.find(file => file.path.endsWith('.css')).text });
    await page.addScriptTag({ content: bundle.outputFiles.find(file => file.path.endsWith('.js')).text });
    await page.evaluate(async data => {
      window.data = data; window.reads = 0;
      const loadSnapshot = async () => { window.reads++; return structuredClone(window.data); };
      window.detail = window.createUsageDashboard({ loadSnapshot });
      window.home = window.createHomeUsage({ loadSnapshot, onOpenDetails: () => window.detail.open() });
      document.querySelector('#mount').append(window.home.element); await window.home.refresh();
    }, snapshot);
    const homeCost = page.locator('.pl-home-usage-metric-value').nth(5);
    assert.equal(await homeCost.innerText(), '$3.25');
    assert.equal(await page.locator('.pl-home-usage-metric-label').nth(5).innerText(), '已知参考费用 · USD');
    assert.match(await page.locator('.pl-home-usage-metric-detail').nth(5).innerText(), /缺价用量未计入/);
    const dates = page.getByRole('group', { name: '首页用量日期范围', exact: true });
    await dates.getByRole('button', { name: '今天', exact: true }).click(); assert.equal(await homeCost.innerText(), '$2.00');
    for (const name of ['7 天', '30 天', '全部']) {
      await dates.getByRole('button', { name, exact: true }).click(); assert.equal(await homeCost.innerText(), '$3.25');
    }
    assert.equal(await page.evaluate(() => window.reads), 1);
    await page.getByRole('button', { name: '打开详细用量统计', exact: true }).click();
    await page.waitForSelector('.pl-usage-daily tbody tr');
    const detailCost = page.locator('.pl-usage-metric-value').nth(2);
    assert.equal(await detailCost.innerText(), '$3.25');
    assert.match(await page.locator('.pl-usage-metric-label').nth(2).innerText(), /已知参考费用/);
    assert.match(await page.locator('.pl-usage-pricing').innerText(), /2026-12-08/);
    assert.match(await page.locator('.pl-usage-pricing').innerText(), /未计价模型：unpriced-model/);
    assert.equal(await page.locator('.pl-usage-pricing a').getAttribute('href'), 'https://developers.openai.com/api/docs/pricing');
    for (const [status, message] of [['ready', '已同步价格表'], ['partial', '价格表暂不可达'], ['offline', '保留上次有效价']]) {
      await page.evaluate(status => { window.data.officialPricing = { verifiedAt: '2026-12-14', bundledAt: '2026-12-14', automatic: true,
        checkedAt: '2026-12-14T06:00:00Z', status, modelCount: 7 }; }, status);
      await page.getByRole('button', { name: '刷新用量统计', exact: true }).click();
      await page.waitForFunction(message => document.querySelector('.pl-usage-pricing')?.textContent.includes(message), message);
      assert.match(await page.locator('.pl-usage-pricing').innerText(), /2026-12-14.*7 个在线条目/);
      assert.equal(await detailCost.innerText(), '$3.25');
    }
    assert.deepEqual(await page.locator('.pl-usage-daily tbody th').allTextContents(), ['2026-12-08', '2026-12-05', '2026-12-04', '2026-12-03']);
    assert.equal(await page.locator('[data-usage-date="2026-12-04"] td').last().innerText(), '$1.25（已知部分）');
    assert.equal(await page.locator('[data-usage-date="2026-12-05"] td').last().innerText(), '--');
    assert.equal(await page.locator('[data-usage-date="2026-12-03"] td').last().innerText(), '$0.00');
    await page.screenshot({ path: path.join(artifacts, 'history-desktop.png') });
    await page.getByLabel('日期范围', { exact: true }).selectOption('today');
    assert.equal(await page.locator('.pl-usage-daily tbody tr').count(), 1); assert.equal(await detailCost.innerText(), '$2.00');
    await page.getByLabel('日期范围', { exact: true }).selectOption('all');
    await page.getByLabel('模型', { exact: true }).selectOption('unpriced-model');
    assert.equal(await detailCost.innerText(), '--'); assert.equal(await page.locator('.pl-usage-daily tbody tr').count(), 2);
    await page.getByLabel('模型', { exact: true }).selectOption('priced-model');
    assert.equal(await detailCost.innerText(), '$3.25');
    assert(!((await page.locator('.pl-usage-daily').innerText()).includes('（已知部分）')));
    await page.getByLabel('模型', { exact: true }).selectOption('free-model'); assert.equal(await detailCost.innerText(), '$0.00');
    await page.getByLabel('模型', { exact: true }).selectOption('');
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.locator('.pl-usage-panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert(await page.locator('.pl-usage-content').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    assert(await page.locator('.pl-usage-daily .pl-usage-table-scroll').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await page.screenshot({ path: path.join(artifacts, 'history-mobile.png') });
    await page.getByRole('button', { name: '关闭用量统计', exact: true }).click();
    await page.getByLabel('首页用量模型', { exact: true }).selectOption('unpriced-model'); assert.equal(await homeCost.innerText(), '--');
    await page.getByLabel('首页用量模型', { exact: true }).selectOption('free-model'); assert.equal(await homeCost.innerText(), '$0.00');
    console.log('PASS historical known subtotals, partial/unknown/zero distinction, daily costs, range/model filters, mobile bounds.');

    await page.evaluate(() => {
      window.data.days = Array.from({ length: 35 }, (_, i) => ({ date: new Date(Date.parse('2026-11-04T00:00:00Z') + i * 86400000).toISOString().slice(0, 10),
        models: [{ model: 'priced-model', inputTokens: 100, cachedInputTokens: 0, outputTokens: 20, costUsd: 1 }] }));
      window.detail.open();
    });
    await page.waitForFunction(() => document.querySelectorAll('.pl-usage-daily tbody tr').length === 30);
    assert.equal(await detailCost.innerText(), '$35.00');
    await page.getByRole('button', { name: '较早记录', exact: true }).click();
    assert.equal(await page.locator('.pl-usage-daily tbody tr').count(), 5);
    assert.equal(await page.locator('.pl-usage-daily tbody th').last().innerText(), '2026-11-04');
    await page.getByLabel('日期范围', { exact: true }).selectOption('7');
    assert.equal(await page.locator('.pl-usage-daily tbody tr').count(), 7);
    assert.equal(await detailCost.innerText(), '$7.00');
    await page.evaluate(()=>{
      window.data.history={enabled:true,lastBackupAt:'2026-12-08T00:00:00Z',recoveredFromBackup:true};
      window.data.days.at(-2).models[0].retainedTokens=120;window.data.days.at(-2).models[0].recoveredTokens=120;
    });
    await page.getByRole('button',{name:'刷新用量统计',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-usage-history-note')?.textContent.includes('120 Token'));
    assert.match(await page.locator('.pl-usage-history-note').innerText(),/持久保留.*120 Token.*旧数字明细恢复.*120 Token.*有效备份.*自动备份/);
    assert.equal(await detailCost.innerText(),'$7.00');
    await page.getByLabel('日期范围',{exact:true}).selectOption('today');
    assert.doesNotMatch(await page.locator('.pl-usage-history-note').innerText(),/120 Token/);
    await page.getByRole('button',{name:'关闭用量统计',exact:true}).click();
    await page.getByRole('button',{name:'刷新首页用量',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-home-usage-history')?.textContent.includes('持久保留'));
    assert.match(await page.locator('.pl-home-usage-history').innerText(),/120 Token/);
    await page.evaluate(() => { window.home.dispose(); window.detail.dispose(); });
    assert.deepEqual(errors, []); assert.deepEqual(requests, []);
    console.log('PASS bounded history pagination, filter reset and clean disposal; no network or page errors.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
