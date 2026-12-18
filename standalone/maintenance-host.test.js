import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {digest,numericKey} from './usage-store.js';

test('bundled maintenance protocol lists, previews and merges an isolated backup; diagnostics omit numeric history', {timeout:15000},async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-maintenance-host-'));const app=path.join(root,'app');let child;
  try{
    const data=path.join(root,'data','Prism for Codex','Standalone'),backups=path.join(data,'usage-backups');
    await mkdir(app);await mkdir(backups,{recursive:true});await mkdir(path.join(root,'codex'));
    await build({entryPoints:[fileURLToPath(new URL('./host.js',import.meta.url))],bundle:true,platform:'node',format:'cjs',target:'node24',outfile:path.join(app,'host.cjs'),logLevel:'silent'});
    await writeFile(path.join(root,'BUILD-INFO.json'),JSON.stringify({version:'0.9.0-alpha.18'}));
    await writeFile(path.join(app,'renderer.js'),'');await writeFile(path.join(app,'renderer.css'),'');
    await writeFile(path.join(app,'connect-windows.ps1'),'Write-Output \'{"ok":false,"message":"Isolated test"}\'');
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone,t='2026-12-17T00:00:00Z',u=[100,50,20,0];
    const candidate={version:2,timezone,events:{[digest('fixture')]:{s:digest('session'),x:digest('event'),t,n:numericKey(t,'model-a',u),d:new Intl.DateTimeFormat('sv-SE',{timeZone:timezone}).format(new Date(t)),m:'model-a',u,owners:[]}},files:{},parents:{},conflicts:{},scannedAt:t};
    const name='usage-v2-2026-12-16.json';await writeFile(path.join(backups,name),JSON.stringify(candidate));
    await writeFile(path.join(data,'usage-v2.json'),JSON.stringify({...candidate,events:{}}));
    child=spawn(process.execPath,[path.join(app,'host.cjs')],{windowsHide:true,env:{...process.env,CODEX_HOME:path.join(root,'codex'),LOCALAPPDATA:path.join(root,'data')},stdio:['pipe','pipe','pipe']});
    let tail='';const rows=[];child.stdout.on('data',chunk=>{tail+=chunk.toString('utf8');let end;while((end=tail.indexOf('\n'))!==-1){const line=tail.slice(0,end);tail=tail.slice(end+1);try{rows.push(JSON.parse(line));}catch{}}});child.stderr.resume();
    const wait=async(kind,start=0)=>{const end=Date.now()+5000;while(Date.now()<end){const row=rows.slice(start).find(r=>r.kind===kind);if(row)return row;if(child.exitCode!==null)throw Error('Host exited');await new Promise(r=>setTimeout(r,20));}throw Error('Missing host event: '+kind);};
    const command=async(action,kind,extra={})=>{const start=rows.length;child.stdin.write(JSON.stringify({action,...extra})+'\n');return wait(kind,start);};
    await wait('usage');
    const listing=await command('backup-list','backup-list');assert(listing.report.items.some(i=>i.name===name&&i.tokens===120));
    const requestId='a'.repeat(32),preview=await command('backup-preview','backup-preview',{name,requestId});assert.equal(preview.requestId,requestId);assert.equal(preview.report.addedTokens,120);
    const before=JSON.parse(await readFile(path.join(data,'usage-v2.json'),'utf8'));assert.equal(Object.keys(before.events).length,0);
    const restored=await command('backup-restore','backup-restored',{token:preview.report.token});assert.equal(restored.report.addedTokens,120);
    const end=Date.now()+5000;while(Date.now()<end){const state=JSON.parse(await readFile(path.join(data,'usage-v2.json'),'utf8'));if(Object.keys(state.events).length)break;await new Promise(r=>setTimeout(r,20));}
    const diagnostic=await command('maintenance-status','maintenance-status');assert.equal(diagnostic.report.version,'0.9.0-alpha.18');assert.doesNotMatch(JSON.stringify(diagnostic),/model-a|usage-backups|Prism for Codex|totalTokens|inputTokens/);
    assert.equal((await command('backup-restore','maintenance-error',{token:preview.report.token})).kind,'maintenance-error');
  }finally{
    if(child&&child.exitCode===null){child.stdin.destroy();child.kill();await new Promise(resolve=>child.once('exit',resolve));}
    assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert(path.basename(root).startsWith('prism-maintenance-host-'));await rm(root,{recursive:true,force:true});
  }
});
