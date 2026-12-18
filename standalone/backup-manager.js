import path from 'node:path';
import { readdir,lstat,readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { digest,safeLocalPath,validateUsageState,MAX_EVENTS } from './usage-store.js';

const allowed = /^usage-(?:v2-previous|v2-\d{4}-\d{2}-\d{2}|before-(?:migration|recovery)-[a-f0-9]{64})\.json$/;
const revision = state=>digest(JSON.stringify([state.events,state.parents,state.conflicts]));
const rootResolver = parents=>{const cache=new Map();return id=>{const trail=[];while(parents[id]&&!cache.has(id)){trail.push(id);id=parents[id];}const root=cache.get(id)||id;for(const entry of trail)cache.set(entry,root);return root;};};
// Use the same union of fingerprint/numeric aliases as the live overview.
export function summarizeLedger(state) {
  const rootOf=rootResolver(state.parents);
  const native=new Set(Object.values(state.events).filter(e=>!e.r&&e.n).map(e=>e.n));
  const rows=[],parent=[],aliases=new Map();
  const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  for(const e of Object.values(state.events)){
    if(e.r&&native.has(e.n))continue;
    const i=rows.length;rows.push(e);parent.push(i);const root=rootOf(e.s);
    for(const alias of [root+':x:'+e.x,...(e.n?[root+':n:'+e.n]:[])]){
      if(aliases.has(alias))parent[find(i)]=find(aliases.get(alias));else aliases.set(alias,i);
    }
  }
  const unique=new Map();rows.forEach((e,i)=>{const id=find(i);if(!unique.has(id))unique.set(id,e);});
  let tokens=0;const dates=[...unique.values()].map(e=>e.d).sort();
  for(const e of unique.values()){tokens+=e.u[0]+e.u[2];if(!Number.isSafeInteger(tokens))throw Error('用量总数超出可验证范围。');}
  return {events:unique.size,tokens,firstDate:dates[0]||null,lastDate:dates.at(-1)||null};
}
export function planBackupMerge(current,candidate,timezone,now=new Date()) {
  current=validateUsageState(current,timezone);candidate=validateUsageState(candidate,timezone);
  const merged={...current,events:{...current.events},parents:{...current.parents}};
  const currentRoot=rootResolver(current.parents),candidateRoot=rootResolver(candidate.parents);
  const aliases=new Map(),slots=new Map(),numeric=new Map(),unidentified=new Set(),knownRoots=new Set();
  for(const [id,e]of Object.entries(current.events)){
    const root=currentRoot(e.s);aliases.set(root+':x:'+e.x,id);if(e.n){aliases.set(root+':n:'+e.n,id);numeric.set(e.n,e);}
    knownRoots.add(root);
    if(e.t)slots.set(root+'/'+e.t+'/'+e.m,e);
    if(!e.n)unidentified.add(root);
  }
  // An older backup may know a parent missing from the current ledger. Importing
  // its resolved root while leaving current evidence on the child would count
  // one lineage twice. Hold that group rather than rewriting current identities.
  const uncertainRoots=new Set([...knownRoots].filter(id=>candidateRoot(id)!==id).map(id=>currentRoot(candidateRoot(id))));
  let added=0,duplicate=0,conflicts=0,count=Object.keys(current.events).length;
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:timezone}).format(now);
  const lineageValidity=new Map();
  const validLineage=id=>{const trail=[];while(candidate.parents[id]&&!lineageValidity.has(id)){trail.push(id);if(merged.parents[id]&&merged.parents[id]!==candidate.parents[id]){for(const entry of trail)lineageValidity.set(entry,false);return false;}id=candidate.parents[id];}const valid=lineageValidity.get(id)!==false;for(const entry of trail)lineageValidity.set(entry,valid);return valid;};
  for(const [id,e]of Object.entries(candidate.events)){
    const invalid=!validLineage(e.s),root=currentRoot(candidateRoot(e.s));
    if(invalid||uncertainRoots.has(root)||(e.t&&Date.parse(e.t)>now.getTime()+300000)||e.d>day) {conflicts++;continue;}
    const old=merged.events[id]||aliases.get(root+':x:'+e.x)&&merged.events[aliases.get(root+':x:'+e.x)]||
      e.n&&aliases.get(root+':n:'+e.n)&&merged.events[aliases.get(root+':n:'+e.n)];
    if(old){if(JSON.stringify([old.d,old.m,old.u])===JSON.stringify([e.d,e.m,e.u]))duplicate++;else conflicts++;continue;}
    if(e.n&&numeric.has(e.n)&&(e.r||numeric.get(e.n).r)){duplicate++;continue;}
    if((e.t&&slots.has(root+'/'+e.t+'/'+e.m))||(e.n&&unidentified.has(root))||(!e.n&&knownRoots.has(root))){conflicts++;continue;}
    if(count>=MAX_EVENTS){conflicts++;continue;}
    // Import evidence, never old file offsets. Live scanning reconciles returned sources.
    merged.events[id]={...e,s:root,owners:[]};added++;count++;
    knownRoots.add(root);if(!e.n)unidentified.add(root);
    aliases.set(root+':x:'+e.x,id);if(e.n){aliases.set(root+':n:'+e.n,id);numeric.set(e.n,e);}if(e.t)slots.set(root+'/'+e.t+'/'+e.m,e);
  }
  const before=summarizeLedger(current),after=summarizeLedger(merged);
  if(after.tokens<before.tokens)throw Error('合并会降低已确认总量，已阻止恢复。');
  return {merged,summary:{added,duplicate,conflicts,addedTokens:after.tokens-before.tokens,before,after}};
}
export function createBackupManager({dataDir,timezone,now=()=>new Date(),getState,commit}) {
  const folder=path.join(dataDir,'usage-backups');let pending=null;
  async function read(name){
    if(typeof name!=='string'||!allowed.test(name))throw Error('请选择列表中的有效备份。');
    const file=path.join(folder,name);await safeLocalPath(file);const stat=await lstat(file);
    if(!stat.isFile()||stat.size>64*1024*1024)throw Error('备份过大或不是普通文件。');
    const text=await readFile(file,'utf8');return {state:validateUsageState(JSON.parse(text),timezone),hash:digest(text),bytes:stat.size,modifiedAt:stat.mtime.toISOString()};
  }
  return {
    async list(){
      let all;try{await safeLocalPath(folder);all=(await readdir(folder)).filter(n=>allowed.test(n)).sort().reverse();}catch(e){if(e.code==='ENOENT')return {items:[],limited:false};throw e;}
      const names=all.slice(0,100),started=performance.now();let bytes=0;
      const items=[];
      for(const name of names)try{
        const file=path.join(folder,name);await safeLocalPath(file);const stat=await lstat(file);
        if(bytes+stat.size>32*1024*1024||performance.now()-started>1500){items.push({name,valid:null,modifiedAt:stat.mtime.toISOString(),bytes:stat.size});continue;}
        bytes+=stat.size;const value=await read(name);items.push({name,valid:true,scannedAt:value.state.scannedAt,modifiedAt:value.modifiedAt,bytes:value.bytes,...summarizeLedger(value.state)});
      }catch{items.push({name,valid:false});}
      return {items,limited:all.length>100,deferred:items.filter(i=>i.valid===null).length};
    },
    async preview(name){
      pending=null;
      const current=await getState(),candidate=await read(name);const plan=planBackupMerge(current,candidate.state,timezone,now());
      pending={name,hash:candidate.hash,revision:revision(current),token:randomUUID(),at:now().getTime()};
      return {...plan.summary,token:pending.token,name};
    },
    async restore(token){
      const selected=pending;pending=null;
      if(!selected||token!==selected.token||now().getTime()-selected.at>600000)throw Error('预览已失效，请重新预览。');
      const current=await getState(),candidate=await read(selected.name);
      if(candidate.hash!==selected.hash||revision(current)!==selected.revision)throw Error('账本或备份已变化，请重新预览后确认。');
      const plan=planBackupMerge(current,candidate.state,timezone,now());
      if(plan.summary.added)await commit(plan.merged);
      return {...plan.summary,name:selected.name};
    },
  };
}
