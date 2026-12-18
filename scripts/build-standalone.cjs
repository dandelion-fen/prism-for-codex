const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { build } = require('esbuild');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const out = process.env.PRISM_STANDALONE_OUT ? path.resolve(process.env.PRISM_STANDALONE_OUT)
  : path.join(root, 'dist', 'Prism-Standalone-0.9.0-alpha.19-win-x64');
async function main() {
  if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('This portable target requires Windows x64.');
  const app = path.join(out, 'app'); fs.mkdirSync(app, { recursive:true });
  await build({entryPoints:[path.join(root,'standalone/renderer-entry.js')],bundle:true,format:'iife',target:'chrome120',charset:'utf8',outfile:path.join(app,'renderer.js')});
  await build({entryPoints:[path.join(root,'standalone/host.js')],bundle:true,format:'cjs',platform:'node',target:'node24',charset:'utf8',outfile:path.join(app,'host.cjs')});
  const helper = fs.readFileSync(path.join(root,'standalone/connect-windows.ps1'),'utf8');
  fs.writeFileSync(path.join(app,'connect-windows.ps1'),'\ufeff'+helper,'utf8');
  fs.writeFileSync(path.join(app,'update-windows.ps1'),'\ufeff'+fs.readFileSync(path.join(root,'standalone/update-windows.ps1'),'utf8').replace(/^\uFEFF/,''),'utf8');
  const runtime = path.join(out,'runtime'); fs.mkdirSync(runtime,{recursive:true});
  const node = fs.readFileSync(process.execPath);
  const checksum = createHash('sha256').update(node).digest('hex');
  if (process.version !== 'v24.14.0' || checksum !== '63c259c81e5d472b5f11c8d506070130cb04a1ecf84b80377a34ed6ec9048088')
    throw new Error('The bundled Node runtime must match the verified official v24.14.0 Windows x64 binary.');
  fs.writeFileSync(path.join(runtime,'node.exe'),node);
  const nodeLicense = path.join(root,'standalone/NODE-LICENSE.txt');
  if (!fs.existsSync(nodeLicense)) throw new Error('Fetch the complete official Node v24.14.0 LICENSE before packaging.');
  fs.copyFileSync(nodeLicense,path.join(runtime,'LICENSE.txt'));
  const compiler = path.join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
  const iconGenerator=path.join(out,'icon-generator.exe');
  const iconBuild=spawnSync(compiler,['/nologo','/target:exe','/platform:x64','/codepage:65001','/r:System.Drawing.dll','/out:'+iconGenerator,path.join(root,'standalone/Brand.cs'),path.join(root,'standalone/IconGenerator.cs')],{encoding:'utf8',windowsHide:true});
  if(iconBuild.status!==0)throw new Error(iconBuild.stdout+iconBuild.stderr);
  const iconRun=spawnSync(iconGenerator,[path.join(root,'standalone/assets')],{encoding:'utf8',windowsHide:true});
  if(iconRun.status!==0)throw new Error(iconRun.stdout+iconRun.stderr);
  fs.unlinkSync(iconGenerator);
  const compiled = spawnSync(compiler,['/nologo','/target:winexe','/main:PrismStandalone.PrismWindow','/platform:x64','/codepage:65001','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Web.Extensions.dll','/r:System.Security.dll','/win32icon:'+path.join(root,'standalone/assets/prism.ico'),'/win32manifest:'+path.join(root,'standalone/prism.manifest'),'/out:'+path.join(out,'Prism.exe'),path.join(root,'standalone/Brand.cs'),path.join(root,'standalone/Prism.cs'),path.join(root,'standalone/QuotaAccounts.cs'),path.join(root,'standalone/BackendInput.cs'),path.join(root,'standalone/Maintenance.cs')],{encoding:'utf8',windowsHide:true});
  if(compiled.status!==0) throw new Error(compiled.stdout+compiled.stderr);
  fs.copyFileSync(path.join(root,'standalone/Prism.exe.config'),path.join(out,'Prism.exe.config'));
  fs.copyFileSync(path.join(root,'standalone/assets/prism.ico'),path.join(out,'Prism.ico'));
  const source = path.join(out,'source'); fs.mkdirSync(source,{recursive:true});
  function copySources(from,to) {
    fs.mkdirSync(to,{recursive:true});
    for (const entry of fs.readdirSync(from,{withFileTypes:true})) {
      if (['artifacts','dist','node_modules','.git'].includes(entry.name)) continue;
      if (entry.isSymbolicLink()) throw new Error('Source archive refuses links.');
      const input=path.join(from,entry.name),output=path.join(to,entry.name);
      if(entry.isDirectory())copySources(input,output);
      else if(entry.isFile())fs.copyFileSync(input,output);
    }
  }
  for (const dir of ['src','standalone','scripts','tests','preview','docs']) copySources(path.join(root,dir),path.join(source,dir));
  for(const name of ['package.json','package-lock.json','.gitattributes','.npmrc','README.md','CHANGELOG.md','LICENSE','LICENSE-AGY','LICENSE-MIT-0.1','LICENSE-WIN-CODEXBAR','NOTICE','PORTING.md','THIRD_PARTY_NOTICES.md','LOCAL_NOTICES.md']) {
    fs.copyFileSync(path.join(root,name),path.join(source,name));
    if(/^(LICENSE|NOTICE|.*NOTICES)/.test(name)) fs.copyFileSync(path.join(root,name),path.join(out,name));
  }
  fs.copyFileSync(path.join(root,'standalone/START-HERE.md'),path.join(out,'START-HERE.md'));
  fs.copyFileSync(path.join(root,'standalone/快速开始.md'),path.join(out,'快速开始.md'));
  fs.copyFileSync(path.join(root,'standalone/Import-Existing-Prices.ps1'),path.join(out,'Import-Existing-Prices.ps1'));
  fs.writeFileSync(path.join(out,'BUILD-INFO.json'),JSON.stringify({version:'0.9.0-alpha.19',nodeVersion:process.version,nodeSha256:checksum,dependenciesAtRuntime:['Windows .NET Framework','bundled Node runtime'],externalAppsRequired:['Codex desktop'],sourceDirectory:'source'},null,2));
  console.log(out);
}
main().catch(error=>{console.error(error.message);process.exit(1);});
