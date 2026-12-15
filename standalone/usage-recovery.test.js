import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { planLegacyRecovery } from './usage-recovery.js';
import { digest } from './usage-store.js';
import { createNativeUsage } from './native-usage.js';

const timestamp = '2026-12-08T01:00:00Z';
const row = (options = {}) => ({ timestamp, day_key:'2026-12-08', model:'model-a', input:100,cached:50,output:20,reasoning:0,source_end_offset:100,...options });
const dateKey = t => t.slice(0,10);
const empty = () => ({events:{},parents:{}});
const legacy = (rows = [row()], options = {}) => ({ codex_cache_schema_version:6,
  files:{'PRIVATE-SOURCE-PATH':{codex_session_id:'PRIVATE-SESSION',codex_fork_timestamp:'2026-12-07T00:00:00Z',
    days:{'2026-12-08':{'model-a':[100,50,20,0]}},...options}},
  codex_source_rows:{'PRIVATE-SOURCE-PATH':{rows}}, PRIVATE_CHAT:'PRIVATE-NOISE-NEVER-PERSIST' });
const total = snapshot=>snapshot.days.flatMap(d=>d.models).reduce((s,r)=>s+r.totalTokens,0);

test('legacy recovery requires consistent per-source numeric rows and never trusts headline aggregates',()=>{
  const c=legacy();c.days={'2026-12-08':{'model-a':[9999999,0,999,0]}};
  const result=planLegacyRecovery(c,empty(),{dateKey});
  assert.equal(result.added,1);assert.equal(result.tokens,120);
  const inconsistent=planLegacyRecovery(legacy([row()],{days:{'2026-12-08':{'model-a':[101,50,20,0]}}}),empty(),{dateKey});
  assert.equal(inconsistent.added,0);assert.equal(inconsistent.heldSources,1);
  assert.equal(planLegacyRecovery({...c,codex_source_rows:{}},empty(),{dateKey}).added,0);
});

test('malformed dates, counters, inherited fork rows and unknown v1 baseline evidence are held',()=>{
  for(const candidate of [row({cached:101}),row({input:-1}),row({output:Infinity}),row({day_key:'2026-12-07'}),
    row({timestamp:'2027-01-01T00:00:00Z'}),row({source_end_offset:-1}),row({timestamp:'2026-12-06T00:00:00Z'})]) {
    const result=planLegacyRecovery(legacy([candidate]),empty(),{dateKey,now:new Date('2026-12-09')});
    assert.equal(result.added,0);assert.equal(result.heldSources,1);
  }
  const state={events:{old:{s:digest('PRIVATE-SESSION'),u:[100,50,20,0]}},parents:{}};
  assert.equal(planLegacyRecovery(legacy(),state,{dateKey}).added,0);
});

test('repeated recovery deduplicates events, conflicts are held and private metadata never persists',()=>{
  const first=planLegacyRecovery(legacy(),empty(),{dateKey}),state={events:first.events,parents:{}};
  const again=planLegacyRecovery(legacy(),state,{dateKey});
  assert.equal(again.added,0);assert.equal(again.duplicate,1);
  const conflict=planLegacyRecovery(legacy([row({input:110})],{days:{'2026-12-08':{'model-a':[110,50,20,0]}}}),state,{dateKey});
  assert.equal(conflict.added,0);assert.equal(conflict.heldSources,1);
  const text=JSON.stringify(first.events);
  for(const secret of ['PRIVATE-SOURCE-PATH','PRIVATE-SESSION','PRIVATE-NOISE','PRIVATE_CHAT'])assert.equal(text.includes(secret),false);
});

test('preview, repeated imports, source return and its copied fork do not inflate history across restarts',async t=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-recovery-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const home=path.join(root,'codex'),dataDir=path.join(root,'data'),folder=path.join(home,'sessions');await mkdir(folder,{recursive:true});
  const config={home,dataDir,timezone:'UTC',now:()=>new Date('2026-12-09'),budgetMs:20000};
  const scanner=createNativeUsage(config),source=path.join(root,'legacy.json');await writeFile(source,JSON.stringify(legacy()));
  let report=await scanner.recoverLegacy(source,{preview:true});assert.equal(report.tokens,120);assert.equal(total(await scanner.loadSnapshot()),0);
  report=await scanner.recoverLegacy(source);assert.equal(report.tokens,120);assert.equal(total(await scanner.loadSnapshot()),120);
  assert.equal((await scanner.recoverLegacy(source)).duplicate,1);assert.equal(total(await createNativeUsage(config).loadSnapshot()),120);
  const lines=parent=>[
    {type:'session_meta',payload:{id:parent?'fork':'PRIVATE-SESSION',...(parent?{forked_from_id:'PRIVATE-SESSION'}:{})}},
    {type:'turn_context',payload:{model:'model-a'}},
    {timestamp,type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:0},last_token_usage:{input_tokens:100,cached_input_tokens:50,output_tokens:20,reasoning_output_tokens:0}}}},
  ].map(x=>JSON.stringify(x)).join('\n')+'\n';
  await writeFile(path.join(folder,'returned.jsonl'),lines(false));await writeFile(path.join(folder,'fork.jsonl'),lines(true));
  let snapshot=await scanner.loadSnapshot();assert.equal(total(snapshot),120);assert.equal(snapshot.history.retainedTokens,0);
  await rm(path.join(folder,'returned.jsonl'));await rm(path.join(folder,'fork.jsonl'));
  snapshot=await createNativeUsage(config).loadSnapshot();assert.equal(total(snapshot),120);assert.equal(snapshot.history.retainedTokens,120);
  const conflicting=lines(false).replaceAll('"input_tokens":100','"input_tokens":150');
  await writeFile(path.join(folder,'conflicting-return.jsonl'),conflicting);
  snapshot=await createNativeUsage(config).loadSnapshot();assert.equal(total(snapshot),120);assert.equal(snapshot.history.conflicts,1);
  const state=await readFile(path.join(dataDir,'usage-v2.json'),'utf8');assert.equal(state.includes('PRIVATE'),false);
});
