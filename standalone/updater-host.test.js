import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {UPDATE_REPOSITORY,RELEASES_API} from './updates.js';

test('bundled host respects persisted cooldown for manual and startup checks without network requests',{timeout:15000},async t=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-updater-host-'));let child;
  t.after(async()=>{
    if(child&&child.exitCode===null){child.stdin.destroy();child.kill();await new Promise(resolve=>child.once('exit',resolve));}
    assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert(path.basename(root).startsWith('prism-updater-host-'));await rm(root,{recursive:true,force:true});
  });
  const app=path.join(root,'app'),data=path.join(root,'data','Prism for Codex','Standalone');
  await mkdir(app);await mkdir(data,{recursive:true});await mkdir(path.join(root,'codex'));
  await build({entryPoints:[fileURLToPath(new URL('./host.js',import.meta.url))],bundle:true,platform:'node',format:'cjs',target:'node24',outfile:path.join(app,'host.cjs'),logLevel:'silent'});
  await writeFile(path.join(root,'BUILD-INFO.json'),JSON.stringify({version:'0.9.0-alpha.19'}));
  await writeFile(path.join(app,'renderer.js'),'');await writeFile(path.join(app,'renderer.css'),'');
  await writeFile(path.join(app,'connect-windows.ps1'),'Write-Output \'{"ok":false,"message":"Isolated test"}\'');
  const until=Date.now()+3600000,cache=JSON.stringify({schema:1,repository:UPDATE_REPOSITORY,checkedAt:0,nextAllowedAt:until,failures:1,lastError:'rate-limit',etag:'',release:null});
  const cacheFile=path.join(data,'update-check-v1.json');await writeFile(cacheFile,cache);
  // This isolated preload records release requests; local discovery receives an
  // empty fixture and cannot attach to the user's real Codex.
  const probe=path.join(root,'network-attempted.txt'),preload=path.join(root,'block-fetch.mjs');
  await writeFile(preload,'import fs from "node:fs";globalThis.fetch=async url=>{if(url==='+JSON.stringify(RELEASES_API)+'){fs.writeFileSync('+JSON.stringify(probe)+',"unexpected");throw Error("Release network forbidden in fixture");}return new Response("[]");};');
  child=spawn(process.execPath,['--import',pathToFileURL(preload).href,path.join(app,'host.cjs')],{windowsHide:true,env:{...process.env,CODEX_HOME:path.join(root,'codex'),LOCALAPPDATA:path.join(root,'data')},stdio:['pipe','pipe','pipe']});
  let tail='';const rows=[];child.stdout.on('data',chunk=>{tail+=chunk.toString('utf8');let end;while((end=tail.indexOf('\n'))!==-1){const line=tail.slice(0,end);tail=tail.slice(end+1);try{rows.push(JSON.parse(line));}catch{}}});child.stderr.resume();
  const wait=async(kind,start=0)=>{const end=Date.now()+7000;while(Date.now()<end){const row=rows.slice(start).find(r=>r.kind===kind);if(row)return row;if(child.exitCode!==null)throw Error('Host exited');await new Promise(r=>setTimeout(r,20));}throw Error('Missing host event: '+kind);};
  await wait('usage');
  let start=rows.length;child.stdin.write('{"action":"check-update"}\n');let result=await wait('update-cooldown',start);
  assert.equal(Date.parse(result.updateRetryAt),until);assert.equal(result.updateVersion,'');
  start=rows.length;child.stdin.write('{"action":"check-update"}\n');await wait('update-cooldown',start);
  start=rows.length;await wait('update-cooldown',start); // Startup's five-second check also uses the persisted deadline.
  await assert.rejects(readFile(probe),e=>e.code==='ENOENT');assert.equal(await readFile(cacheFile,'utf8'),cache);
});
