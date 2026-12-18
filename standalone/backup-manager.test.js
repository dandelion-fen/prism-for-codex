import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,copyFile,readdir,symlink} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createBackupManager,planBackupMerge,summarizeLedger} from './backup-manager.js';
import {digest,numericKey,validateUsageState} from './usage-store.js';
import {createNativeUsage} from './native-usage.js';

const now=()=>new Date('2026-12-18T12:00:00Z');
function ledger(rows=[]){
  const state={version:2,timezone:'UTC',events:{},files:{},parents:{},conflicts:{},scannedAt:'2026-12-18T00:00:00Z'};
  for(const [id,session,time,input=100]of rows){const t='2026-12-17T'+time+'Z',u=[input,50,20,0];state.events[digest(id)]={s:digest(session),x:digest(id),t,n:numericKey(t,'model-a',u),d:'2026-12-17',m:'model-a',u,owners:[]};}
  return state;
}
test('merge preserves current/newer events, deduplicates replay and holds conflicting numeric evidence',()=>{
  const current=ledger([['new','root','02:00:00'],['same','root','01:00:00']]);
  const backup=ledger([['same','root','01:00:00'],['old','root','00:00:00'],['conflict','root','02:00:00',150]]);
  const currentBefore=JSON.stringify(current),candidateBefore=JSON.stringify(backup);
  const plan=planBackupMerge(current,backup,'UTC',now());
  assert.equal(plan.summary.added,1);assert.equal(plan.summary.duplicate,1);assert.equal(plan.summary.conflicts,1);
  assert.equal(plan.summary.addedTokens,120);assert.equal(plan.summary.after.tokens,360);
  assert.equal(JSON.stringify(current),currentBefore);assert.equal(JSON.stringify(backup),candidateBefore);
  assert.equal(planBackupMerge(plan.merged,backup,'UTC',now()).summary.added,0);
});
test('fork aliases deduplicate while independent sessions with equal numeric records remain distinct',()=>{
  const current=ledger([['original','root','00:00:00']]);
  const fork=ledger([['copy','child','00:00:00'],['independent','other','00:00:00']]);fork.parents[digest('child')]=digest('root');
  const plan=planBackupMerge(current,fork,'UTC',now());assert.equal(plan.summary.added,1);assert.equal(plan.summary.duplicate,1);assert.equal(plan.summary.after.tokens,240);
  const combined={...current,events:{...current.events,...fork.events},parents:fork.parents};assert.equal(summarizeLedger(combined).tokens,240);
});
test('invalid timezone, cycles and future evidence do not enter the ledger',()=>{
  const current=ledger(),candidate=ledger([['future','root','00:00:00']]);candidate.events[digest('future')].t='2027-01-01T00:00:00Z';candidate.events[digest('future')].d='2027-01-01';
  assert.equal(planBackupMerge(current,candidate,'UTC',now()).summary.conflicts,1);
  assert.throws(()=>planBackupMerge(current,{...candidate,timezone:'Asia/Shanghai'},'UTC',now()));
  candidate.parents[digest('a')]=digest('b');candidate.parents[digest('b')]=digest('a');assert.throws(()=>planBackupMerge(current,candidate,'UTC',now()));
});
test('candidate-only lineage cannot count current unresolved child evidence twice',()=>{
  const current=ledger([['current-copy','child','00:00:00']]);
  const backup=ledger([['original','root','00:00:00'],['missing','child','01:00:00']]);
  backup.parents[digest('child')]=digest('root');
  const plan=planBackupMerge(current,backup,'UTC',now());
  assert.equal(plan.summary.added,0);assert.equal(plan.summary.conflicts,2);
  assert.equal(plan.summary.after.tokens,120);
  assert.deepEqual(plan.merged.parents,current.parents);
});
test('manager preview is read only, requires matching revision/file/token, expires and commits once',async t=>{
  const dataDir=await mkdtemp(path.join(os.tmpdir(),'prism-backup-manager-'));t.after(()=>rm(dataDir,{recursive:true,force:true}));
  await mkdir(path.join(dataDir,'usage-backups'));const name='usage-v2-2026-12-17.json',file=path.join(dataDir,'usage-backups',name);
  const candidate=ledger([['old','root','00:00:00']]);await writeFile(file,JSON.stringify(candidate));
  let state=ledger(),commits=0,clock=now().getTime();
  const manager=createBackupManager({dataDir,timezone:'UTC',now:()=>new Date(clock),getState:async()=>state,commit:async merged=>{commits++;state=merged;}});
  assert.equal((await manager.list()).items[0].tokens,120);
  let preview=await manager.preview(name);assert.equal(commits,0);assert.equal(Object.keys(state.events).length,0);
  await assert.rejects(manager.restore('wrong'),/预览已失效/);assert.equal(commits,0);
  preview=await manager.preview(name);state=ledger([['new','root','01:00:00']]);await assert.rejects(manager.restore(preview.token),/已变化/);
  preview=await manager.preview(name);await writeFile(file,JSON.stringify({...candidate,scannedAt:'2026-12-18T01:00:00Z'}));await assert.rejects(manager.restore(preview.token),/已变化/);
  preview=await manager.preview(name);clock+=600001;await assert.rejects(manager.restore(preview.token),/预览已失效/);
  preview=await manager.preview(name);await manager.restore(preview.token);assert.equal(commits,1);assert.equal(summarizeLedger(state).tokens,240);
  await assert.rejects(manager.restore(preview.token),/预览已失效/);preview=await manager.preview(name);assert.equal(preview.added,0);await manager.restore(preview.token);assert.equal(commits,1);
  await assert.rejects(manager.preview('../usage-v2.json'));await assert.rejects(manager.preview('api-accounts-v1.dpapi'));
});
test('corrupt backups are listed as invalid and links cannot escape the backup directory',async t=>{
  const dataDir=await mkdtemp(path.join(os.tmpdir(),'prism-backup-files-'));t.after(()=>rm(dataDir,{recursive:true,force:true}));
  await mkdir(path.join(dataDir,'usage-backups'));await writeFile(path.join(dataDir,'usage-backups','usage-v2-2026-12-16.json'),'broken');
  const manager=createBackupManager({dataDir,timezone:'UTC',now,getState:async()=>ledger(),commit:async()=>{throw Error('must not commit');}});
  assert.equal((await manager.list()).items[0].valid,false);await assert.rejects(manager.preview('usage-v2-2026-12-16.json'));
  const external=path.join(dataDir,'outside.json');await writeFile(external,JSON.stringify(ledger()));
  try{await symlink(external,path.join(dataDir,'usage-backups','usage-v2-2026-12-15.json'));}catch(e){if(e.code==='EPERM')return;throw e;}
  await assert.rejects(manager.preview('usage-v2-2026-12-15.json'));
});
test('native restore keeps newer usage, checkpoints before commit and deduplicates source return/restart',async t=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-backup-integration-'));t.after(()=>rm(root,{recursive:true,force:true}));
  const home=path.join(root,'codex'),dataDir=path.join(root,'data');await mkdir(path.join(home,'sessions'),{recursive:true});
  const source=path.join(home,'sessions','a.jsonl');
  const rows=(time,input)=>[{type:'session_meta',payload:{id:'session'}},{type:'turn_context',payload:{model:'model-a'}},{timestamp:'2026-12-17T'+time+'Z',type:'event_msg',payload:{type:'token_count',info:{total_token_usage:{input_tokens:input,cached_input_tokens:50,output_tokens:20},last_token_usage:{input_tokens:input,cached_input_tokens:50,output_tokens:20}}}}].map(v=>JSON.stringify(v)).join('\n')+'\n';
  await writeFile(source,rows('00:00:00',100));const config={home,dataDir,timezone:'UTC',now,budgetMs:20000};
  const first=createNativeUsage(config);await first.loadSnapshot();const old=await readFile(path.join(dataDir,'usage-v2.json'),'utf8');await rm(source);
  const newer=JSON.parse(old);newer.events={};newer.files={};newer.parents={};await writeFile(path.join(dataDir,'usage-v2.json'),JSON.stringify(newer));
  const backupName='usage-v2-2026-12-16.json';await writeFile(path.join(dataDir,'usage-backups',backupName),old);
  const scanner=createNativeUsage(config);await scanner.loadSnapshot();let preview=await scanner.previewBackup(backupName);assert.equal(preview.addedTokens,120);
  await scanner.restoreBackup(preview.token);assert((await readdir(path.join(dataDir,'usage-backups'))).some(n=>n.startsWith('usage-before-recovery-')));
  const count=s=>s.days.flatMap(d=>d.models).reduce((sum,m)=>sum+m.totalTokens,0);
  assert.equal(count(await scanner.loadSnapshot()),120);await writeFile(source,rows('00:00:00',100));assert.equal(count(await scanner.loadSnapshot()),120);
  assert.equal(count(await createNativeUsage(config).loadSnapshot()),120);
  preview=await scanner.previewBackup(backupName);assert.equal(preview.added,0);
});
