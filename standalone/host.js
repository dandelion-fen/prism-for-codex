import path from 'node:path';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createNativeUsage, defaultDataDir } from './native-usage.js';
import { allowedTarget, attachRenderer } from './injector.js';
import { importExistingPrices } from './pricing.js';
import { OFFICIAL_PRICE_DATE } from './official-prices.js';
import { createOfficialPriceSync } from './price-sync.js';
import { createUpdater, acknowledgeUpdate } from './updates.js';
import { createApiQuotas } from './api-quota.js';
import { diagnosticStatus } from './diagnostics.js';

const root = path.dirname(process.argv[1]);
const sessions = new Map();
let endpoint = '', enabled = true, scanning = false, exiting = false, polling = false, connecting = false;
const lifecycle = new AbortController();
const priceSync = createOfficialPriceSync({ dataDir: defaultDataDir(), signal: lifecycle.signal });
const usage = createNativeUsage({ priceSync });
const status = (kind, message, details = {}) => console.log(JSON.stringify({ kind, message, ...details }));
const quotas = createApiQuotas({ signal: lifecycle.signal, onChange: value => {
  status('quotas', 'API 额度状态已更新。', { snapshot: value });
  for (const session of sessions.values()) void session.notifyQuotas().catch(() => {});
} });
const option = name => { const index = process.argv.indexOf(name); return index >= 0 ? process.argv[index + 1] : ''; };
let updater, updating = false;
let buildVersion='',lastScan={lastDurationMs:null,lastFinishedAt:null,failed:false};

async function syncPrices(force = false) {
  try {
    const result = await priceSync.check({ force });
    await scan();
    const message = result.status === 'ready' ? `官方参考价已同步（${result.modelCount} 个在线条目），已触发历史费用重算。`
      : result.status === 'partial' ? `已核实 ${result.modelCount} 个官方发布价格；价格表暂不可达，其余模型沿用已有参考价。`
      : '官方价格同步暂不可用，继续使用上次有效数据和内置参考价。';
    status('prices', message);
  } catch { if (!exiting) status('prices', '官方价格同步未完成，已保留现有参考价。'); }
}

async function scan() {
  if (scanning) return;
  scanning = true;
  const started=performance.now();
  try {
    const value = await usage.loadSnapshot();
    lastScan={lastDurationMs:Math.round(performance.now()-started),lastFinishedAt:new Date().toISOString(),failed:false};
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: value.timezone }).format(new Date());
    const models = value.days.find(day => day.date === today)?.models || [];
    const total = models.reduce((sum, row) => sum + row.totalTokens, 0);
    status('usage', `今日已收集 ${total.toLocaleString('zh-CN')} Token${value.coverage?.pendingFiles ? '，历史仍在补扫' : value.incomplete ? '，部分旧日志不完整' : ''}。`, {
      todayTokens: models.length ? total : null, inputTokens: models.length ? models.reduce((sum,row) => sum + row.inputTokens,0) : null,
      outputTokens: models.length ? models.reduce((sum,row) => sum + row.outputTokens,0) : null,
      incomplete: value.incomplete, scannedAt: value.scannedAt, date: today,
    });
    for (const session of sessions.values()) await session.notifyUsage().catch(() => {});
    return value;
  } catch { lastScan={lastDurationMs:Math.round(performance.now()-started),lastFinishedAt:new Date().toISOString(),failed:true};status('usage-warning', '本机用量扫描或历史备份未完成，原账本已保留；请检查数据目录、备份及权限后重试。'); }
  finally { scanning = false; }
}
async function prepareConnection() {
  if (process.platform !== 'win32') throw new Error('当前独立加载器仅支持 Windows。');
  const result = await new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(root, 'connect-windows.ps1')],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], signal: lifecycle.signal });
    let output = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error('Codex 启动连接超时。')); }, 40000);
    child.stdout.on('data', chunk => { if (output.length < 32768) output += chunk.toString('utf8'); });
    child.stderr.on('data', () => {});
    child.on('error', () => { clearTimeout(timer); reject(new Error('无法启动 Windows 连接器。')); });
    child.on('exit', () => {
      clearTimeout(timer);
      try { resolve(JSON.parse(output.trim().replace(/^\uFEFF/, ''))); }
      catch { reject(new Error('Windows 连接器未返回有效状态。')); }
    });
  });
  if (!result.ok) throw new Error(result.message || '连接未完成，请检查 Prism 与 Codex 的运行状态。');
  const url = new URL(result.endpoint);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !['9335', '9346'].includes(url.port)) throw new Error('连接器返回了无效端口。');
  endpoint = url.origin;
}
let assets;
async function poll() {
  if (!enabled || !endpoint || polling || exiting) return;
  polling = true;
  try {
    const response = await fetch(endpoint + '/json/list', { signal: AbortSignal.timeout(2000), redirect: 'error' });
    const targets = await response.json();
    if (!Array.isArray(targets) || targets.length > 100) throw new Error('invalid-targets');
    const ids = new Set(targets.map(target => target.id));
    for (const [id, session] of sessions) if (!ids.has(id)) { sessions.delete(id); await session.dispose().catch(() => {}); }
    for (const target of targets) {
      if (!allowedTarget(target) || sessions.has(target.id)) continue;
      const session = await attachRenderer({ target, endpoint, ...assets, usage, quotas,
        onManageQuotas: () => status('quota-manage', '请在 Prism 原生窗口管理 API。'),
        onMarkQuota: id => status('quota-mark', '当前 API 标记待保存。', { activeId: id }), onClosed: () => {
        sessions.delete(target.id);
        if (!sessions.size && enabled && !exiting) status('waiting', 'Codex 连接已断开，正在等待重新连接。');
      } });
      sessions.set(target.id, session);
      status('connected', 'Prism 已连接 Codex：主题、壁纸、会话工具与内置统计可用。');
      await acknowledgeUpdate(option('--update-ack'), path.dirname(root));
    }
  } catch { if (!sessions.size) status('waiting', '等待 Codex 连接；请确认本机连接可用后点击重新连接。'); }
  finally { polling = false; }
}
async function disconnect() {
  for (const session of sessions.values()) await session.dispose().catch(() => {});
  sessions.clear();
}
async function connect() {
  if (connecting || exiting) return;
  connecting = true;
  status('connecting', '正在连接 Codex，请稍候。');
  try { await prepareConnection(); enabled = true; await poll();
    if (sessions.size) status('connected', 'Prism 已连接 Codex：主题、壁纸、会话工具与内置统计可用。');
    else status('waiting', '本地连接就绪，正在等待 Codex 页面。');
  }
  catch (error) { status('waiting', error.message); }
  finally { connecting = false; }
}
async function main() {
  await mkdir(defaultDataDir(), { recursive: true });
  const pricing = path.join(defaultDataDir(), 'pricing.json');
  try { await readFile(pricing); }
  catch { await writeFile(pricing, JSON.stringify({ version: 1, models: {} }, null, 2), { flag: 'wx', mode: 0o600 }).catch(() => {}); }
  try {
    if (await importExistingPrices({dataDir:defaultDataDir(),onlyIfEmpty:true})) status('prices','已迁移已有本地参考价，后续由 Prism 自己保存。');
  } catch { /* Optional migration never blocks token collection. */ }
  if (process.argv.includes('--scan')) { await scan(); return; }
  if (process.argv.includes('--sync-prices')) { await syncPrices(true); return; }
  if (process.argv.includes('--recover-usage')) {
    const report = await usage.recoverLegacy(option('--recover-usage'), { preview: process.argv.includes('--preview-recovery') });
    console.log(JSON.stringify({ kind: 'usage-recovery', ...report })); return;
  }
  await priceSync.getCatalog();
  status('prices', `内置参考价已更新至 ${OFFICIAL_PRICE_DATE}（含 GPT-6.3 Astra）；后台每天检查官方更新。`);
  assets = { javascript: await readFile(path.join(root, 'renderer.js'), 'utf8'), css: await readFile(path.join(root, 'renderer.css'), 'utf8') };
  status('starting', 'Prism 已启动，正在准备本地采集与连接。');
  const pollTimer = setInterval(() => void poll(), 2500);
  const scanTimer = setInterval(() => void scan(), 30000);
  const priceTimer = setInterval(() => void syncPrices(), 60 * 60 * 1000);
  const quotaTimer = setInterval(() => void quotas.refresh(), 60 * 1000);
  const build = JSON.parse(await readFile(path.join(path.dirname(root), 'BUILD-INFO.json'), 'utf8'));
  buildVersion=build.version;
  updater = createUpdater({ root: path.dirname(root), dataDir: defaultDataDir(), version: build.version,
    uiPid: Number(option('--ui-pid')), status, signal: lifecycle.signal });
  let updateTimer;
  // Do not start consuming stdin until every synchronous handler can be attached.
  // The native UI may send its saved accounts immediately after process start.
  const input = createInterface({ input: process.stdin });
  input.on('line', async line => {
    if (line.length > 384 * 1024) return;
    let value; try { value = JSON.parse(line); } catch { return; }
    if (updating && value.action !== 'exit') return;
    if(['maintenance-status','backup-list','backup-preview','backup-restore'].includes(value.action)){
      try{
        if(value.action==='maintenance-status'){
          const report=diagnosticStatus({version:buildVersion,enabled,sessions,scanning,scanMetrics:lastScan,quotas:quotas.snapshot(),pricing:priceSync.metadata()});
          const renderers=[];for(const session of sessions.values())try{renderers.push(await session.diagnostics());}catch{renderers.push({available:false});}
          status('maintenance-status','诊断状态已更新。',{report:{...report,renderers}});
        }else if(value.action==='backup-list')status('backup-list','备份列表已更新。',{report:await usage.listBackups()});
        else if(value.action==='backup-preview'){
          if(typeof value.requestId!=='string'||!/^[a-f0-9]{32}$/.test(value.requestId))throw Error('请选择备份并重新预览。');
          status('backup-preview','恢复预览已生成，尚未修改账本。',{report:await usage.previewBackup(value.name),requestId:value.requestId});
        }
        else {const report=await usage.restoreBackup(value.token);status('backup-restored','已合并缺失记录，原有较新用量保留。',{report});await scan();}
      }catch(error){status('maintenance-error',/^(正在|预览|账本|备份|请选择|合并|用量)/.test(error.message||'')?error.message:'维护操作未完成，请刷新列表后重试；现有数据保留。');}
      return;
    }
    if (value.action === 'quota-config') {
      try { quotas.configure(value.config); await quotas.refresh({ force: true }); }
      catch { status('quota-warning', 'API 配置未加载，请检查本机额度配置；原密钥文件已保留。'); }
    }
    else if (value.action === 'quota-refresh') await quotas.refresh({ force: true, id: value.id });
    else if (value.action === 'check-update') await updater.check();
    else if (value.action === 'install-update') {
      updating = true;
      try {
        const plan = await updater.prepare();
        if (!plan) return;
        // Check all attached pages just before restart, without transferring any chat text.
        if (!sessions.size) throw new Error('请先连接 Codex，再安装更新，以便确认任务状态。');
        for (const session of sessions.values()) {
          if (await session.isBusy()) throw new Error('Codex 仍有任务执行或等待确认，请完成任务后再次点击更新。');
        }
        await updater.launch(plan);
        status('update-restarting', '更新已校验，正在退出并重启 Prism 与 Codex。');
      } catch (error) {
        status('update-error', /^(请先|Codex|更新)/.test(error.message || '') ? error.message : '更新重启未完成，当前程序已保留。');
      } finally { updating = false; }
    }
    else if (value.action === 'scan') await scan();
    else if (value.action === 'recover-usage') {
      try {
        if (typeof value.file !== 'string' || value.file.length > 4096) throw Error('请选择本机数字缓存文件。');
        const result = await usage.recoverLegacy(value.file);
        status('usage-recovery', `历史恢复完成：新增 ${result.added} 条、${result.tokens.toLocaleString('zh-CN')} Token；重复 ${result.duplicate} 条，待核查 ${result.heldSources} 项。`);
        await scan();
      } catch { status('usage-recovery', '历史恢复未执行或未完成，已有用量和恢复前备份已保留；请等待补扫结束，并检查缓存格式与权限。'); }
    }
    else if (value.action === 'sync-prices') await syncPrices(true);
    else if (value.action === 'connect') await connect();
    else if (value.action === 'import-prices') {
      try { status('prices',await importExistingPrices({dataDir:defaultDataDir()}) ? '已有本地参考价已导入。' : '未找到可导入的参考价。'); await scan(); }
      catch { status('prices','参考价导入未完成；Token 统计仍可使用。'); }
    }
    else if (value.action === 'pause') { enabled = false; await disconnect(); status('paused', '视觉增强已停止，Codex 继续运行。'); }
    else if (value.action === 'exit') await quit();
  });
  async function quit() {
    if (exiting) return;
    exiting = true; lifecycle.abort(); clearInterval(pollTimer); clearInterval(scanTimer); clearInterval(priceTimer); clearInterval(quotaTimer); clearTimeout(updateTimer); clearTimeout(priceStartTimer); input.close(); await disconnect(); process.exit(0);
  }
  input.on('close', () => void quit());
  process.on('SIGINT', () => void quit()); process.on('SIGTERM', () => void quit());
  const priceStartTimer = setTimeout(() => void syncPrices(), 8000);
  status('quota-ready', 'API 账户后台已就绪。');
  await scan();
  if (!exiting) await connect();
  if (!exiting) updateTimer = setTimeout(() => void updater.check({automatic:true}), 5000);
}
main().catch(() => { status('error', 'Prism 启动失败，请确认便携文件夹完整且数据目录可写。'); process.exitCode = 1; });
