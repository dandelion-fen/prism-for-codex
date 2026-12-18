import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, mkdir, writeFile, symlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { compareVersions, parseVersion, selectRelease, downloadAsset, fetchReleaseList,
  allowedDownloadURL, verifyChecksum, UPDATE_REPOSITORY, createUpdater, acknowledgeUpdate } from './updates.js';
const digest = data => createHash('sha256').update(data).digest('hex');
function release(version, extra = {}) {
  const name = 'Prism-Standalone-' + version + '-win-x64.zip';
  const asset = filename => ({ name: filename, size: 12, state: 'uploaded', digest: 'sha256:' + 'a'.repeat(64),
    browser_download_url: 'https://github.com/' + UPDATE_REPOSITORY + '/releases/download/v' + version + '/' + filename });
  return { tag_name: 'v' + version, draft: false, prerelease: true, published_at: '2026-12-10T00:00:00Z',
    html_url: 'https://github.com/' + UPDATE_REPOSITORY + '/releases/tag/v' + version,
    assets: [asset(name), asset(name + '.sha256')], ...extra };
}
test('updater compares SemVer numerically, prioritizes stable, and never offers a downgrade', () => {
  const ordered = ['0.9.0-alpha.4', '0.9.0-alpha.9', '0.9.0-alpha.10', '0.9.0-beta.1', '0.9.0', '0.10.0-alpha.1', '1.0.0'];
  for (let i = 1; i < ordered.length; i++) assert.equal(compareVersions(ordered[i], ordered[i - 1]), 1);
  assert.equal(compareVersions('1.0.0-alpha', '1.0.0-alpha.1'), -1);
  assert.equal(compareVersions('1.0.0', '1.0.0'), 0);
  for (const value of ['../1.0.0', 'v1.0.0', '01.0.0', '1.0', '1.0.0-alpha.01', null, {}, '1.0.0\n']) assert.equal(parseVersion(value), null);
  assert.equal(selectRelease([release('0.9.0-alpha.7')], '0.9.0-alpha.8'), null);
  assert.equal(selectRelease(ordered.map(version => release(version)), '0.9.0-alpha.8').version, '1.0.0');
});
test('only complete published assets from this repository with GitHub digests are offered', () => {
  const good = release('0.9.0-alpha.10');
  const variants = [
    { ...good, draft: true }, { ...good, published_at: null },
    { ...good, html_url: 'https://github.com/another/repo/releases/tag/x' },
    { ...good, assets: good.assets.slice(0, 1) }, { ...good, assets: [...good.assets, good.assets[0]] },
    { ...good, assets: good.assets.map(asset => ({ ...asset, digest: null })) },
    { ...good, assets: good.assets.map(asset => ({ ...asset, size: 999999999 })) },
    { ...good, assets: good.assets.map(asset => ({ ...asset, browser_download_url: 'http://evil.test/update.exe' })) },
  ];
  assert.equal(selectRelease(variants, '0.9.0-alpha.8'), null);
  const choice = selectRelease([...variants, good, release('0.9.0-alpha.9')], '0.9.0-alpha.8');
  assert.equal(choice.version, '0.9.0-alpha.10'); assert(Object.isFrozen(choice));
  assert.throws(() => selectRelease({}, '0.9.0-alpha.8'));
});
test('update HTTP origins cannot redirect to plaintext, credential URLs, unrelated repositories or arbitrary hosts', () => {
  const initial = release('1.0.0').assets[0].browser_download_url;
  assert(allowedDownloadURL(initial, true));
  assert(allowedDownloadURL('https://release-assets.githubusercontent.com/asset?signature=temporary'));
  for (const value of [
    'http://github.com/' + UPDATE_REPOSITORY + '/releases/download/file',
    'https://github.com/another/repo/releases/download/file', 'https://github.com@evil.test/asset',
    'https://user:pass@github.com/' + UPDATE_REPOSITORY + '/releases/download/file',
    'https://raw.githubusercontent.com/script.js', 'file:///C:/Windows/a', 'https://evil.test/file',
    'https://github.com:444/' + UPDATE_REPOSITORY + '/releases/download/file',
  ]) assert.equal(allowedDownloadURL(value), false);
  assert.equal(allowedDownloadURL('https://release-assets.githubusercontent.com/asset', true), false);
});
test('release check is bounded and sends no API credential or configurable relay information', async () => {
  let request;
  const list = await fetchReleaseList({ fetchImpl: async (url, options) => {
    request = { url, options }; return new Response(JSON.stringify([release('1.0.0')]));
  } });
  assert.equal(list.length, 1); assert.equal(request.options.credentials, 'omit');
  assert.equal(request.options.redirect, 'error'); assert(!('Authorization' in request.options.headers));
  await assert.rejects(fetchReleaseList({ fetchImpl: async () => new Response('denied', { status: 429 }) }), /频率/);
  await assert.rejects(fetchReleaseList({ fetchImpl: async () => new Response('{}', { headers: { 'content-length': '99999999' } }) }), /large/);
});

test('rate-limit classification honors server deadlines and distinguishes ordinary forbidden responses',async()=>{
  const clock=Date.parse('2026-12-18T00:00:00Z');
  const cases=[
    {status:429,headers:{'retry-after':'900'},code:'rate-limit',deadline:clock+900000},
    {status:403,headers:{'x-ratelimit-remaining':'0','x-ratelimit-reset':String(clock/1000+1800),'retry-after':'60'},code:'rate-limit',deadline:clock+1802000},
    {status:403,body:'{"message":"API rate limit exceeded"}',code:'rate-limit',deadline:clock+60000},
    {status:403,body:'forbidden',code:'forbidden',deadline:clock+300000},
    {status:503,headers:{'retry-after':new Date(clock+1200000).toUTCString()},code:'service',deadline:clock+1200000},
  ];
  for(const item of cases)await assert.rejects(fetchReleaseList({now:()=>clock,fetchImpl:async()=>new Response(item.body||'denied',{status:item.status,headers:item.headers})}),e=>e.updateCode===item.code&&e.retryAt===item.deadline);
});

async function checkFixture(t){
  const root=await mkdtemp(path.join(os.tmpdir(),'prism-check-cache-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const dataDir=path.join(root,'data'),events=[];let clock=Date.parse('2026-12-18T00:00:00Z');
  const options={root,dataDir,version:'1.0.0',uiPid:123,status:(...args)=>events.push(args),now:()=>clock};
  return {root,dataDir,events,options,setClock:value=>{clock=value;},time:()=>clock};
}
test('successful checks cache across restart, suppress repeated clicks and revalidate ETags after the manual cooldown',async t=>{
  const f=await checkFixture(t);let calls=0;
  const fetchImpl=async(url,options)=>{calls++;assert(!('Authorization'in options.headers));assert.equal(url.includes('/releases?'),true);
    if(calls===1)return new Response(JSON.stringify([release('1.1.0')]),{headers:{etag:'"first"'}});
    assert.equal(options.headers['If-None-Match'],'"first"');return new Response(null,{status:304});};
  const updater=createUpdater({...f.options,fetchImpl});await updater.check({automatic:true});
  assert.equal(f.events.at(-1)[0],'update-available');
  await Promise.all(Array.from({length:10},()=>updater.check()));assert.equal(calls,1);
  const restarted=createUpdater({...f.options,fetchImpl});await restarted.check({automatic:true});await restarted.check();assert.equal(calls,1);
  f.setClock(f.time()+300001);await restarted.check();assert.equal(calls,2);assert.equal(f.events.at(-1)[2].updateVersion,'1.1.0');
  f.setClock(f.time()+3600000);await createUpdater({...f.options,fetchImpl}).check({automatic:true});assert.equal(calls,2);
  const cache=JSON.parse(await readFile(path.join(f.dataDir,'update-check-v1.json'),'utf8'));
  assert.equal(cache.etag,'"first"');assert.equal(cache.release.version,'1.1.0');assert(!('releases'in cache));
  await createUpdater({...f.options,version:'1.1.0',fetchImpl}).check({automatic:true});assert.equal(f.events.at(-1)[0],'update-current');assert.equal(calls,2);
  f.setClock(f.time()+86400001);await createUpdater({...f.options,fetchImpl}).check({automatic:true});assert.equal(calls,3);
});
test('rate-limit deadline survives restart; errors back off without erasing a verified cached update',async t=>{
  const f=await checkFixture(t);let calls=0,mode='limit';
  const fetchImpl=async()=>{calls++;return mode==='ok'?new Response(JSON.stringify([release('1.1.0')])):
    new Response('denied',{status:429,headers:mode==='limit'?{'retry-after':'1200'}:{}});};
  let updater=createUpdater({...f.options,fetchImpl});await updater.check();const deadline=f.events.at(-1)[2].updateRetryAt;
  assert.equal(f.events.at(-1)[0],'update-cooldown');assert.equal(Date.parse(deadline),f.time()+1200000);
  updater=createUpdater({...f.options,fetchImpl});await updater.check({automatic:true});await updater.check();assert.equal(calls,1);
  f.setClock(Date.parse(deadline)-1);await updater.check();assert.equal(calls,1);
  f.setClock(Date.parse(deadline));mode='ok';await updater.check();assert.equal(calls,2);assert.equal(f.events.at(-1)[0],'update-available');
  f.setClock(f.time()+300001);mode='again';await updater.check();assert.equal(f.events.at(-1)[0],'update-available');assert.equal(f.events.at(-1)[2].updateVersion,'1.1.0');
  for(let i=0;i<5;i++){f.setClock(Date.parse(f.events.at(-1)[2].updateRetryAt));await updater.check();}
  assert.equal(Date.parse(f.events.at(-1)[2].updateRetryAt)-f.time(),1920000);
  const before=calls;await createUpdater({...f.options,fetchImpl}).check();assert.equal(calls,before);
});
test('malformed or linked cache cannot supply an update or overwrite another local file',async t=>{
  const f=await checkFixture(t);await mkdir(f.dataDir);const filename=path.join(f.dataDir,'update-check-v1.json');let calls=0;
  const fetchImpl=async()=>{calls++;return new Response('[]');};
  await writeFile(filename,JSON.stringify({schema:1,repository:UPDATE_REPOSITORY,checkedAt:f.time(),nextAllowedAt:f.time()+99999999,failures:0,lastError:'',etag:'"good"',release:{version:'2.0.0',url:'https://evil.test/'}}));
  await createUpdater({...f.options,fetchImpl}).check({automatic:true});assert.equal(calls,1);assert.equal(f.events.at(-1)[0],'update-current');
  await rm(filename);const outside=path.join(f.root,'outside.json');await writeFile(outside,'UNCHANGED');
  try{await symlink(outside,filename);}catch(e){if(e.code==='EPERM')return;throw e;}
  await createUpdater({...f.options,fetchImpl}).check();assert.equal(calls,2);assert.equal(await readFile(outside,'utf8'),'UNCHANGED');
});
test('checksum document must match both the exact portable filename and the GitHub archive digest', () => {
  const asset = { name: 'Prism-Standalone-1.0.0-win-x64.zip', sha256: 'a'.repeat(64) };
  verifyChecksum(asset.sha256 + '  ' + asset.name + '\r\n', asset);
  for (const text of ['b'.repeat(64) + '  ' + asset.name, asset.sha256 + '  something.exe', asset.sha256 + '\n' + asset.name, '<html>']) {
    assert.throws(() => verifyChecksum(text, asset));
  }
});
test('streaming download follows approved redirects and rejects corrupt, truncated, excessive and overwritten files', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'prism-update-test-'));
  t.after(async () => {
    assert(path.resolve(directory).startsWith(path.resolve(os.tmpdir()) + path.sep + 'prism-update-test-'));
    await rm(directory, { recursive: true, force: true });
  });
  const data = Buffer.from('verified test package'), asset = {
    url: release('1.0.0').assets[0].browser_download_url, size: data.length, sha256: digest(data),
  };
  const output = path.join(directory, 'verified.zip'), calls = [];
  await downloadAsset(asset, output, { fetchImpl: async url => {
    calls.push(url);
    return calls.length === 1 ? new Response(null, { status: 302, headers: { location: 'https://release-assets.githubusercontent.com/pinned-asset' } }) : new Response(data);
  } });
  assert.deepEqual(await readFile(output), data); assert.equal(calls.length, 2);
  await assert.rejects(downloadAsset(asset, output, { fetchImpl: async () => new Response(data) }), /EEXIST/);
  await assert.rejects(downloadAsset({ ...asset, sha256: '0'.repeat(64) }, path.join(directory, 'corrupt'), { fetchImpl: async () => new Response(data) }), /SHA256/);
  await assert.rejects(downloadAsset(asset, path.join(directory, 'short'), { fetchImpl: async () => new Response(data.subarray(1)) }), /SHA256/);
  await assert.rejects(downloadAsset(asset, path.join(directory, 'oversize'), { fetchImpl: async () => new Response(Buffer.alloc(asset.size + 1)) }), /large/);
  await assert.rejects(downloadAsset(asset, path.join(directory, 'evil'), { fetchImpl: async () => new Response(null, { status: 302, headers: { location: 'https://evil.test/a' } }) }), /redirect/);
});

test('checking never installs; prepared downloads are reused and invalidated when a newer release is selected', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'prism-update-test-'));
  t.after(async () => {
    assert(path.resolve(directory).startsWith(path.resolve(os.tmpdir()) + path.sep + 'prism-update-test-'));
    await rm(directory, { recursive: true, force: true });
  });
  const root = path.join(directory, 'installed'), dataDir = path.join(directory, 'data');
  await mkdir(path.join(root, 'app'), { recursive: true });
  await writeFile(path.join(root, 'BUILD-INFO.json'), '{"version":"0.9.0-alpha.8"}');
  await writeFile(path.join(root, 'app', 'update-windows.ps1'), '# isolated fixture');
  const bytes = Buffer.from('mock zip bytes'), documents = new Map(), events = [], calls = [];
  function candidate(version) {
    const item = release(version), checksum = Buffer.from(digest(bytes) + '  ' + item.assets[0].name + '\n');
    item.assets[0].digest = 'sha256:' + digest(bytes); item.assets[0].size = bytes.length;
    item.assets[1].digest = 'sha256:' + digest(checksum); item.assets[1].size = checksum.length;
    documents.set(item.assets[0].browser_download_url, bytes); documents.set(item.assets[1].browser_download_url, checksum);
    return item;
  }
  let releases = [candidate('0.9.0-alpha.9')],clock=Date.parse('2026-12-18T00:00:00Z');
  const updater = createUpdater({ root, dataDir, version: '0.9.0-alpha.8', uiPid: 12345,
    now:()=>clock,
    status: (...args) => events.push(args),
    fetchImpl: async url => new Response(url.includes('/releases?') ? JSON.stringify(releases) : documents.get(url)),
    worker: async (script, mode, filename) => { calls.push(mode); return { ok: true }; },
  });
  assert.equal(await updater.prepare(), null);
  await updater.check(); assert.deepEqual(calls, []);
  assert.equal(events.at(-1)[0], 'update-available');
  const prepared = await updater.prepare(); assert.equal(prepared.version, '0.9.0-alpha.9');
  assert.deepEqual(calls, ['Prepare']);
  assert.equal(await updater.prepare(), prepared); assert.deepEqual(calls, ['Prepare']);
  releases = [candidate('0.9.0-alpha.10')]; clock+=300001; await updater.check();
  const replacement = await updater.prepare();
  assert.equal(replacement.version, '0.9.0-alpha.10'); assert.notEqual(replacement.transaction, prepared.transaction);
  assert.deepEqual(calls, ['Prepare', 'Prepare']); // No Apply/Preflight without the explicit launch action.
});

test('startup acknowledgement is constrained to its transaction, matching root and loaded version', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'prism-update-test-'));
  const previous = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = directory;
  t.after(async () => {
    if (previous === undefined) delete process.env.LOCALAPPDATA; else process.env.LOCALAPPDATA = previous;
    assert(path.resolve(directory).startsWith(path.resolve(os.tmpdir()) + path.sep + 'prism-update-test-'));
    await rm(directory, { recursive: true, force: true });
  });
  const root = path.join(directory, 'installed'), transaction = '12345678-1234-1234-1234-123456789abc';
  const data = path.join(directory, 'Prism for Codex', 'Standalone', 'updates', transaction), ack = path.join(data, 'ready.json');
  await mkdir(root, { recursive: true }); await mkdir(data, { recursive: true });
  await writeFile(path.join(root, 'BUILD-INFO.json'), '{"version":"0.9.0-alpha.9"}');
  await writeFile(path.join(data, 'plan.json'), JSON.stringify({ transaction, currentRoot: root, version: '0.9.0-alpha.10' }));
  await acknowledgeUpdate(ack, root); await assert.rejects(readFile(ack), /ENOENT/);
  await writeFile(path.join(data, 'plan.json'), JSON.stringify({ transaction, currentRoot: root, version: '0.9.0-alpha.9' }));
  await acknowledgeUpdate(path.join(directory, 'outside.json'), root);
  await assert.rejects(readFile(path.join(directory, 'outside.json')), /ENOENT/);
  await acknowledgeUpdate(ack, root);
  assert.deepEqual(JSON.parse(await readFile(ack, 'utf8')), { version: '0.9.0-alpha.9', state: 'connected' });
});
