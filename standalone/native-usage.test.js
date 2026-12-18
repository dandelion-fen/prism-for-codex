import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, appendFile, readFile, rm, symlink, rename, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createNativeUsage } from './native-usage.js';
import { createOfficialPriceSync } from './price-sync.js';
import { OFFICIAL_PRICE_SOURCE } from './official-prices.js';

const meta = (id, parent) => ({ type: 'session_meta', payload: { id, ...(parent ? { forked_from_id: parent } : {}) } });
const context = model => ({ type: 'turn_context', payload: { model, cwd: 'PRIVATE-DIRECTORY', base_instructions: 'PRIVATE-INSTRUCTIONS' } });
const usage = (input, cached, output) => ({ input_tokens: input, cached_input_tokens: cached, output_tokens: output, reasoning_output_tokens: 0 });
const event = (date, total, last = total) => ({ timestamp: date, type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: total, last_token_usage: last } } });
const lines = rows => rows.map(row => JSON.stringify(row)).join('\n') + '\n';
const tokens = snapshot => snapshot.days.flatMap(day => day.models).reduce((sum, row) => sum + row.totalTokens, 0);
async function fixture(t, options = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'prism-native-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const home = path.join(root, 'codex'), folder = path.join(home, 'sessions'), dataDir = path.join(root, 'data');
  await mkdir(folder, { recursive: true });
  const config = { home, dataDir, timezone: 'Asia/Shanghai', now: () => new Date('2026-12-09T12:00:00Z'), budgetMs: 20000, ...options };
  return { root, home, folder, dataDir, config, scanner: createNativeUsage(config) };
}
test('cumulative snapshots, repeated totals, day boundary and model switch stay correct after restart', async t => {
  const f = await fixture(t), file = path.join(f.folder, 'a.jsonl');
  await writeFile(file, lines([meta('session-a'), context('model-a'),
    event('2026-12-07T15:59:00Z', usage(100, 50, 20)),
    event('2026-12-07T15:59:01Z', usage(100, 50, 20)),
    context('model-b'), event('2026-12-07T16:01:00Z', usage(150, 70, 30), usage(50, 20, 10))]));
  const first = await f.scanner.loadSnapshot();
  assert.equal(first.incomplete, false); assert.equal(tokens(first), 180);
  assert.deepEqual(first.days.map(day => day.date), ['2026-12-07','2026-12-08']);
  assert.equal(first.days[1].models[0].model, 'model-b');
  assert.equal(tokens(await createNativeUsage(f.config).loadSnapshot()), 180);
  await appendFile(file, lines([event('2026-12-08T02:00:00Z', usage(190, 90, 40), usage(40, 20, 10))]));
  assert.equal(tokens(await createNativeUsage(f.config).loadSnapshot()), 230);
});

test('newly discovered official model prices revalue retained historical tokens without changing the user price table', async t => {
  const f = await fixture(t, { now: () => new Date('2026-12-14T06:00:00Z') });
  await writeFile(path.join(f.folder, 'future-model.jsonl'), lines([meta('prices'), context('gpt-6.4-astra'),
    event('2026-12-11T00:00:00Z', usage(1000000, 500000, 100000))]));
  const priceSync = createOfficialPriceSync({ dataDir: f.dataDir, now: f.config.now, fetchImpl: async url => new Response(url === OFFICIAL_PRICE_SOURCE
    ? '# Text tokens\n## Standard\nPrices in USD per 1M text tokens.\n\n| Model | Input | Cached input | Output |\n| --- | --- | --- | --- |\n| gpt-6.4-astra | $4 | $0.20 | $20 |\n'
    : '', { status: url === OFFICIAL_PRICE_SOURCE ? 200 : 403 }) });
  const scanner = createNativeUsage({ ...f.config, priceSync });
  let snapshot = await scanner.loadSnapshot(); assert.equal(snapshot.days[0].models[0].costUsd, null);
  const local = '{"version":1,"models":{}}'; await writeFile(path.join(f.dataDir, 'pricing.json'), local);
  await priceSync.check(); snapshot = await scanner.loadSnapshot();
  const row = snapshot.days[0].models[0];
  assert.equal(row.costUsd, 4.1); assert.equal(row.priceBasis, 'official-standard');
  assert.equal(row.priceVerifiedAt, '2026-12-14'); assert.equal(row.priceSourceUrl, OFFICIAL_PRICE_SOURCE);
  assert.equal(snapshot.officialPricing.status, 'ready');
  assert.equal(await readFile(path.join(f.dataDir, 'pricing.json'), 'utf8'), local);
});

test('GPT-6.3 Astra bundled price estimates exact-ID historical usage while unknown variants remain unpriced', async t => {
  const f = await fixture(t);
  await writeFile(path.join(f.folder, 'model63.jsonl'), lines([meta('model63'), context('gpt-6.3-astra'),
    event('2026-12-08T00:00:00Z', usage(1000000, 500000, 100000)), context('gpt-6.3'),
    event('2026-12-08T00:01:00Z', usage(1000010, 500000, 100005), usage(10, 0, 5))]));
  const snapshot = await f.scanner.loadSnapshot(), rows = snapshot.days[0].models;
  assert.equal(rows.find(x => x.model === 'gpt-6.3-astra').costUsd, 8.2);
  assert.equal(rows.find(x => x.model === 'gpt-6.3').costUsd, null);
});
test('forked copied history is deduplicated but two independent sessions remain distinct', async t => {
  const f = await fixture(t);
  const history = [context('model-a'), event('2026-12-08T00:00:00Z', usage(100, 50, 20))];
  await writeFile(path.join(f.folder, 'root.jsonl'), lines([meta('root'), ...history]));
  await writeFile(path.join(f.folder, 'child.jsonl'), lines([meta('child','root'), ...history,
    event('2026-12-08T00:01:00Z', usage(150,70,30), usage(50,20,10))]));
  await writeFile(path.join(f.folder, 'other.jsonl'), lines([meta('other'), ...history]));
  assert.equal(tokens(await f.scanner.loadSnapshot()), 300);
});
test('partial JSONL rows survive refresh and cumulative reset uses only the new last request', async t => {
  const f = await fixture(t), file = path.join(f.folder, 'a.jsonl');
  const complete = lines([event('2026-12-08T01:00:00Z', usage(30,10,5))]);
  await writeFile(file, lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]) + complete.slice(0,40));
  const partial = await f.scanner.loadSnapshot(); assert.equal(partial.incomplete,true); assert.equal(tokens(partial),120);
  await appendFile(file, complete.slice(40));
  const done = await f.scanner.loadSnapshot(); assert.equal(done.incomplete,false); assert.equal(tokens(done),155);
});
test('scans yield to a byte budget then resume, without persisting message contents or raw paths', async t => {
  const f = await fixture(t, { budgetBytes: 128 * 1024 });
  const file = path.join(f.folder,'a.jsonl');
  const noise = { type:'response_item', payload:{ text:'PRIVATE-CHAT-' + 'x'.repeat(100000) } };
  await writeFile(file, lines([meta('PRIVATE-SESSION-ID'),context('model-a'),noise,noise,noise,event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  assert.equal((await f.scanner.loadSnapshot()).incomplete,true);
  let result; for(let i=0;i<5;i++) { result=await f.scanner.loadSnapshot(); if(!result.incomplete)break; }
  assert.equal(tokens(result),120); assert.equal(result.incomplete,false);
  const cache=await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8');
  for(const secret of ['PRIVATE-CHAT','PRIVATE-INSTRUCTIONS','PRIVATE-DIRECTORY','PRIVATE-SESSION-ID',f.home]) assert.equal(cache.includes(secret),false);
});
test('rewritten conflicting evidence and source deletion preserve confirmed history across restarts', async t => {
  const f=await fixture(t), file=path.join(f.folder,'a.jsonl');
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  assert.equal(tokens(await f.scanner.loadSnapshot()),120);
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(20,0,3))]));
  let snapshot=await f.scanner.loadSnapshot();
  assert.equal(tokens(snapshot),120); assert.equal(snapshot.history.conflicts,1);
  assert.equal(snapshot.history.retainedTokens,120);
  // Move out and back to force identical file identity on every OS, including
  // the inode-reuse case that made delete/recreate nondeterministic on Linux.
  const parked=path.join(f.root,'parked.jsonl');
  await rename(file,parked); snapshot=await f.scanner.loadSnapshot();
  assert.equal(tokens(snapshot),120); assert.equal(snapshot.history.missingSources,1);
  assert.equal(tokens(await createNativeUsage(f.config).loadSnapshot()),120);
  await writeFile(parked,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  await rename(parked,file);
  snapshot=await f.scanner.loadSnapshot();
  assert.equal(tokens(snapshot),120); assert.equal(snapshot.history.retainedTokens,0);
});

test('source moves, copied forks and truncated histories retain earlier events without duplicates', async t=>{
  const f=await fixture(t), a=path.join(f.folder,'a.jsonl');
  const old=lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]);
  await writeFile(a,old); assert.equal(tokens(await f.scanner.loadSnapshot()),120);
  const archive=path.join(f.home,'archived_sessions');await mkdir(archive);
  await rename(a,path.join(archive,'moved.jsonl'));
  let snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),120);assert.equal(snapshot.history.retainedTokens,0);
  await writeFile(path.join(f.folder,'fork.jsonl'),lines([meta('fork','a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  assert.equal(tokens(await f.scanner.loadSnapshot()),120);
  await rm(archive,{recursive:true});assert.equal(tokens(await f.scanner.loadSnapshot()),120);
  await writeFile(path.join(f.folder,'fork.jsonl'),lines([meta('fork','a'),context('model-a'),event('2026-12-08T01:00:00Z',usage(150,70,30),usage(50,20,10))]));
  snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),180);assert.equal(snapshot.history.retainedTokens,120);
});

test('v1 migrates without changing the original and rescans to enrich numeric identities',async t=>{
  const f=await fixture(t),file=path.join(f.folder,'a.jsonl');
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  await f.scanner.loadSnapshot();const v=JSON.parse(await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8'));
  v.version=1;for(const e of Object.values(v.events)){delete e.t;delete e.n}
  const original=JSON.stringify(v);await writeFile(path.join(f.dataDir,'usage-v1.json'),original);
  await rm(path.join(f.dataDir,'usage-v2.json'));await rm(path.join(f.dataDir,'usage-backups'),{recursive:true});
  const migrated=await createNativeUsage(f.config).loadSnapshot();assert.equal(tokens(migrated),120);
  assert.equal(await readFile(path.join(f.dataDir,'usage-v1.json'),'utf8'),original);
  const next=JSON.parse(await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8'));
  assert.ok(Object.values(next.events).every(e=>e.t&&e.n));
  assert.ok((await readdir(path.join(f.dataDir,'usage-backups'))).some(n=>n.startsWith('usage-before-migration-')));
});

test('migration bridges retained v1 parent identities with enriched surviving fork events',async t=>{
  const f=await fixture(t),a=path.join(f.folder,'a.jsonl'),b=path.join(f.folder,'b.jsonl');
  const history=[context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))];
  await writeFile(a,lines([meta('a'),...history]));await writeFile(b,lines([meta('b','a'),...history]));
  await f.scanner.loadSnapshot();const v=JSON.parse(await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8'));
  v.version=1;for(const e of Object.values(v.events)){delete e.t;delete e.n}
  await writeFile(path.join(f.dataDir,'usage-v1.json'),JSON.stringify(v));
  await rm(path.join(f.dataDir,'usage-v2.json'));await rm(path.join(f.dataDir,'usage-backups'),{recursive:true});await rm(a);
  const result=await createNativeUsage(f.config).loadSnapshot();
  assert.equal(tokens(result),120);assert.equal(result.history.retainedTokens,0);
});

test('valid backups recover corrupt/missing current state; all-invalid evidence never becomes an empty success',async t=>{
  const f=await fixture(t),file=path.join(f.folder,'a.jsonl');
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  await f.scanner.loadSnapshot();await f.scanner.loadSnapshot();await rm(file);
  await writeFile(path.join(f.dataDir,'usage-v2.json'),'{broken');
  let snapshot=await createNativeUsage(f.config).loadSnapshot();assert.equal(tokens(snapshot),120);assert.equal(snapshot.history.recoveredFromBackup,true);
  assert.ok((await readdir(path.join(f.dataDir,'usage-backups'))).some(n=>n.startsWith('usage-invalid-')));
  await rm(path.join(f.dataDir,'usage-backups'),{recursive:true});
  await writeFile(path.join(f.dataDir,'usage-v2.json'),'{broken');
  await assert.rejects(createNativeUsage(f.config).loadSnapshot(),/损坏/);
  assert.equal(await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8'),'{broken');
});

test('daily backups retain fourteen dates and rolling/migration checkpoints; write failure preserves the previous ledger',async t=>{
  let date=new Date('2026-12-09T12:00:00Z');
  const f=await fixture(t,{now:()=>date});
  const file=path.join(f.folder,'a.jsonl');
  await writeFile(file,lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,50,20))]));
  await f.scanner.loadSnapshot();
  for(let i=0;i<17;i++){date=new Date(date.getTime()+86400000);await f.scanner.loadSnapshot()}
  const names=await readdir(path.join(f.dataDir,'usage-backups'));
  assert.equal(names.filter(n=>/^usage-v2-\d{4}-\d{2}-\d{2}\.json$/.test(n)).length,14);
  assert.ok(names.includes('usage-v2-previous.json'));
  const before=await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8');
  await rm(path.join(f.dataDir,'usage-backups','usage-v2-previous.json'));
  await mkdir(path.join(f.dataDir,'usage-backups','usage-v2-previous.json'));
  await assert.rejects(f.scanner.loadSnapshot(),/备份写入失败/);
  assert.equal(await readFile(path.join(f.dataDir,'usage-v2.json'),'utf8'),before);
});
test('local prices are optional; cached input is included once and costs use per-million units', async t => {
  const f=await fixture(t);
  await writeFile(path.join(f.folder,'a.jsonl'),lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(1000000,500000,100000))]));
  assert.equal((await f.scanner.loadSnapshot()).days[0].models[0].costUsd,null);
  await writeFile(path.join(f.dataDir,'pricing.json'),JSON.stringify({version:1,models:{'model-a':{input:2,cache_read:0.2,output:10}}}));
  assert.equal((await f.scanner.loadSnapshot()).days[0].models[0].costUsd,2.1);
});

test('official prices estimate every historical day without a local catalog and keep unknown models separate', async t => {
  const f = await fixture(t);
  await writeFile(path.join(f.folder, 'official.jsonl'), lines([meta('official'), context('gpt-6.1-sol'),
    event('2026-12-04T00:00:00Z', usage(1000000, 500000, 100000)),
    event('2026-12-08T00:00:00Z', usage(2000000, 1000000, 200000), usage(1000000, 500000, 100000))]));
  await writeFile(path.join(f.folder, 'unknown.jsonl'), lines([meta('unknown'), context('codex-auto-review'),
    event('2026-12-04T00:00:00Z', usage(100, 0, 20))]));
  const value = await f.scanner.loadSnapshot();
  assert.equal(value.officialPricing.verifiedAt, '2026-12-14');
  assert.deepEqual(value.days.map(day => day.date), ['2026-12-04', '2026-12-08']);
  for (const day of value.days) {
    const priced = day.models.find(row => row.model === 'gpt-6.1-sol');
    assert.equal(priced.costUsd, 2.05); assert.equal(priced.priceBasis, 'official-standard');
  }
  assert.equal(value.days[0].models.find(row => row.model === 'codex-auto-review').costUsd, null);
  await writeFile(path.join(f.dataDir, 'pricing.json'), JSON.stringify({ version: 1, models: { 'gpt-6.1-sol': { input: 999, cache_read: 999, output: 999 } } }));
  assert.equal((await createNativeUsage(f.config).loadSnapshot()).days[1].models[0].costUsd, 2.05);
});
test('invalid count fields never become negative/false totals', async t => {
  const f=await fixture(t);
  await writeFile(path.join(f.folder,'a.jsonl'),lines([meta('a'),context('model-a'),event('2026-12-08T00:00:00Z',usage(10,20,2)),event('2026-12-08T00:00:01Z',usage(-1,0,2))]));
  const snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),0);assert.equal(snapshot.incomplete,true);
});
test('concurrent refreshes share one scan and cancellation does not fabricate an empty success', async t => {
  const f=await fixture(t);
  const a=f.scanner.loadSnapshot(), b=f.scanner.loadSnapshot();assert.equal(a,b);await a;
  const controller=new AbortController();controller.abort();
  await assert.rejects(f.scanner.loadSnapshot({signal:controller.signal}));
});
test('directory junctions cannot redirect collection outside the Codex home', async t => {
  const f=await fixture(t), outside=path.join(f.root,'outside');await mkdir(outside);
  await writeFile(path.join(outside,'secret.jsonl'),lines([meta('s'),context('model-a'),event('2026-12-08T00:00:00Z',usage(100,0,0))]));
  await symlink(outside,path.join(f.folder,'link'),process.platform==='win32'?'junction':'dir');
  const snapshot=await f.scanner.loadSnapshot();assert.equal(tokens(snapshot),0);assert.equal(snapshot.incomplete,true);
});
