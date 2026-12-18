const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname,'..');
const standaloneOut = process.env.PRISM_STANDALONE_OUT || path.join(root,'dist/Prism-Standalone-0.9.0-alpha.19-win-x64');
const artifactDir = path.join(root,'tests/artifacts/standalone');
async function listen(server) { await new Promise((resolve,reject)=>{ server.once('error',reject); server.listen(0,'127.0.0.1',resolve); }); return server.address().port; }
async function main() {
  await fs.mkdir(artifactDir,{recursive:true});
  const {attachRenderer,allowedTarget}=await import(pathToFileURL(path.join(root,'standalone/injector.js')));
  const portServer=http.createServer();const debugPort=await listen(portServer);await new Promise(resolve=>portServer.close(resolve));
  const shell=await fs.readFile(path.join(root,'preview/index.html'),'utf8');
  const server=http.createServer(async(req,res)=>{
    const route=req.url.split('?')[0];
    if(route==='/preview/index.html') {res.setHeader('Content-Type','text/html; charset=utf-8');res.end(shell.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));return;}
    const map={'/preview/shell.css':'preview/shell.css','/preview/dist/preview.css':'preview/dist/preview.css'};
    if(map[route]) {try{res.setHeader('Content-Type','text/css');res.end(await fs.readFile(path.join(root,map[route])));}catch{res.writeHead(404).end();}return;}
    res.writeHead(404).end();
  });
  const port=await listen(server), origin='http://127.0.0.1:'+port;
  const profile=path.join(artifactDir,'chromium-profile');
  const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
    '--headless=new','--no-first-run','--no-default-browser-check','--disable-gpu','--disable-background-networking',
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port='+debugPort,'--user-data-dir='+profile,origin+'/preview/index.html'
  ],{windowsHide:true,stdio:'ignore'});
  let browser,session;
  try {
    let targets;
    for(let i=0;i<50;i++) {try{targets=await(await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json();if(targets.some(t=>t.url.startsWith(origin)))break;}catch{}await new Promise(resolve=>setTimeout(resolve,200));}
    assert.ok(targets);
    browser=await chromium.connectOverCDP('http://127.0.0.1:'+debugPort);
    const page=browser.contexts()[0].pages().find(page=>page.url().startsWith(origin));
    assert.ok(page);await page.waitForLoadState('domcontentloaded');
    await page.setViewportSize({width:1440,height:1000});
    await page.evaluate(()=>{
      document.querySelector('.demo-preview-label').textContent='ISOLATED PREVIEW';
      const notice=document.createElement('div');notice.textContent='SIMULATED WORKSPACE · SYNTHETIC DATA';
      Object.assign(notice.style,{position:'fixed',top:'6px',left:'50%',transform:'translateX(-50%)',zIndex:'9999',font:'11px sans-serif',color:'#9aa3b0',pointerEvents:'none'});
      document.body.append(notice);
    });
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const javascript=await fs.readFile(path.join(standaloneOut,'app/renderer.js'),'utf8');
    const css=await fs.readFile(path.join(standaloneOut,'app/renderer.css'),'utf8');
    assert.equal(allowedTarget({type:'page',url:'https://example.com/'}),false);
    assert.equal(allowedTarget({type:'page',url:'app://-/index.html?initialRoute=/avatar-overlay'}),false);
    assert.equal(allowedTarget({type:'page',url:'app://-/index.html'}),true);
    const calls=[];
    const now=new Date().toISOString();
    const mock={schemaVersion:1,status:'ready',source:'Prism native logs',collectedBy:'prism-native',timezone:'Asia/Shanghai',scannedAt:now,incomplete:false,
      officialPricing:{verifiedAt:'2026-12-08'},
      days:[{date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date()),models:[{model:'fixture-model',inputTokens:100,cachedInputTokens:50,outputTokens:20,costUsd:2.05}]}]};
    const account1='00000000-0000-4000-8000-000000000001',account2='00000000-0000-4000-8000-000000000002';
    let activeId='',manageCount=0,refreshCount=0,remaining=184.33,quotaStatus='ready',primaryName='Primary API · synthetic';
    const quotaSnapshot=()=>({version:1,activeId,accounts:[
      {id:account1,name:primaryName,baseUrl:'https://example.com/v1/usage',active:activeId===account1,status:quotaStatus,message:'服务商返回的额度与用量',refreshedAt:now,
        data:{unit:'USD',mode:'quota_limited',windows:[{label:'总额度',used:200-remaining,limit:200,remaining,unit:'USD',percent:(200-remaining)/2}],
          today:{requests:4,tokens:1200,cost:1.25},total:{requests:40,tokens:12000,cost:15.67}}},
      {id:account2,name:'Backup API · synthetic',baseUrl:'https://backup.example/v1/usage',active:activeId===account2,status:'error',message:'密钥被拒绝，请在 Prism 中检查或更新。',data:null,refreshedAt:null}
    ]});
    session=await attachRenderer({target:targets.find(t=>t.url.startsWith(origin)),endpoint:'http://127.0.0.1:'+debugPort,javascript,css,testOrigin:origin,
      quotas:{snapshot:quotaSnapshot,async refresh({id}){refreshCount++;assert.equal(id,account1);return quotaSnapshot();}},
      onManageQuotas:()=>{manageCount++;},onMarkQuota:id=>{setTimeout(()=>{activeId=id;void session.notifyQuotas();},300);},
      usage:{async loadSnapshot(){calls.push('snapshot');return mock;}}});
    await page.waitForSelector('[data-codex-tweaks-prism-root]',{state:'attached'});
    assert.equal(await session.isBusy(),false);
    assert.equal(await page.locator('.pl-quota-ring').isVisible(),false);
    await page.getByRole('button',{name:'Prism API 额度',exact:true}).click();
    await page.waitForSelector('.pl-quota-card');
    assert.equal(await page.locator('.pl-quota-card').count(),2);
    assert.match(await page.locator('.pl-quota-card').first().innerText(),/\$15\.67 \/ \$200\.00/);
    assert.match(await page.locator('.pl-quota-card').first().innerText(),/1,200 Token/);
    assert.match(await page.locator('.pl-quota-card').last().innerText(),/查询失败/);
    assert.equal(await page.locator('.pl-quota-card[data-active="true"]').count(),0);
    await page.getByRole('button',{name:'设为当前：Primary API · synthetic',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-quota-select')?.textContent==='正在设为当前…');
    assert.equal(await page.locator('.pl-quota-ring').isVisible(),false);
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.state==='healthy'&&!document.querySelector('.pl-quota-ring').hidden);
    assert.equal(await page.locator('.pl-quota-ring-text').innerText(),'92');
    assert.equal(await page.getByRole('button',{name:'当前使用中：Primary API · synthetic',exact:true}).isDisabled(),true);
    await page.getByRole('button',{name:'设为当前：Backup API · synthetic',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-quota-card:last-child')?.dataset.active==='true');
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.state==='unknown');
    assert.equal(await page.locator('.pl-quota-ring-text').innerText(),'—');
    await page.getByRole('button',{name:'取消当前选择',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.hidden===true);
    await page.getByRole('button',{name:'设为当前：Primary API · synthetic',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.state==='healthy'&&!document.querySelector('.pl-quota-ring').hidden);
    await page.getByRole('button',{name:'管理 API',exact:true}).click();assert.equal(manageCount,1);
    await page.getByRole('button',{name:'刷新此 API',exact:true}).first().click();assert.equal(refreshCount,1);
    await page.screenshot({path:path.join(artifactDir,'api-quotas-synthetic.png')});
    assert.doesNotMatch(await page.locator('.pl-quota-panel').innerText(),/synthetic-key|Bearer/);
    await page.setViewportSize({width:420,height:900});
    assert.ok(await page.locator('.pl-quota-panel').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
    await page.screenshot({path:path.join(artifactDir,'api-quotas-narrow-synthetic.png')});
    await page.evaluate(()=>{document.documentElement.style.setProperty('--pl-card','#ffffff');document.documentElement.style.setProperty('--pl-text','#0f172a');});
    assert.equal(await page.locator('.pl-quota-panel').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await page.locator('.pl-quota-panel').evaluate(n=>getComputedStyle(n).color),'rgb(15, 23, 42)');
    await page.evaluate(()=>{document.documentElement.style.removeProperty('--pl-card');document.documentElement.style.removeProperty('--pl-text');});
    await page.keyboard.press('Escape');assert.equal(await page.locator('.pl-quota-overlay').count(),0);
    await page.setViewportSize({width:1440,height:1000});
    for (const [amount,state,display] of [[40,'low','20'],[0,'empty','0'],[0.01,'low','<1'],[184.33,'healthy','92']]) {
      remaining=amount;await session.notifyQuotas();await page.waitForFunction(expected=>document.querySelector('.pl-quota-ring')?.dataset.state===expected,state);
      await page.waitForFunction(expected=>document.querySelector('.pl-quota-ring-text')?.textContent===expected,display);
    }
    quotaStatus='error';await session.notifyQuotas();await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.stale==='true');
    assert.match(await page.locator('.pl-quota-ring').getAttribute('title'),/上次数据/);
    quotaStatus='ready';await session.notifyQuotas();await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.stale==='false');
    primaryName='中文中转 · 测试 🌈';await session.notifyQuotas();
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.title.includes('中文中转 · 测试 🌈'));
    await page.locator('.pl-quota-ring').click();await page.getByRole('dialog',{name:'Prism API 额度',exact:true}).waitFor();
    assert.equal(await page.locator('.pl-quota-card h3').first().innerText(),primaryName);
    assert.equal(await page.locator('.pl-quota-avatar').first().innerText(),'中');
    primaryName='🌈 中文备用';await session.notifyQuotas();await page.waitForFunction(()=>document.querySelector('.pl-quota-avatar')?.textContent==='🌈');
    assert.doesNotMatch(await page.locator('.pl-quota-panel').innerText(),/\uFFFD/);
    assert.match(await page.locator('.pl-quota-ring').getAttribute('aria-label'),/🌈 中文备用/);
    primaryName='Primary API · synthetic';await session.notifyQuotas();await page.waitForFunction(()=>document.querySelector('.pl-quota-card h3')?.textContent==='Primary API · synthetic');
    await page.keyboard.press('Escape');
    const toolbar=page.locator('.pl-dock');await toolbar.screenshot({path:path.join(artifactDir,'api-quota-toolbar-synthetic.png')});
    await page.evaluate(()=>document.querySelector('.sidebar-item[aria-current="page"]').setAttribute('data-sidebar-indicator','working'));
    assert.equal(await session.isBusy(),true);
    await page.evaluate(()=>document.querySelector('.sidebar-item[aria-current="page"]').removeAttribute('data-sidebar-indicator'));
    assert.equal(await session.isBusy(),false);
    await page.waitForFunction(()=>document.querySelector('.pl-mascots')?.hidden===false);
    assert.equal(await page.locator('.pl-mascot').count(),2);
    await page.getByRole('button',{name:'抚摸小喵',exact:true}).click();
    assert.equal(await page.locator('.pl-mascots').getAttribute('data-pose'),'pet');
    await page.getByRole('button',{name:'Prism Local 外观',exact:true}).click();
    await page.getByRole('tab',{name:'外观',exact:true}).waitFor();
    await page.getByRole('tab',{name:'更多',exact:true}).click();
    const originalPerformance=await page.evaluate(()=>JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')||'null'));
    await page.getByRole('button',{name:'性能预设：轻量',exact:true}).click();
    let performanceConfig=await page.evaluate(()=>JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')));
    assert.equal(performanceConfig.motion,false);assert.equal(performanceConfig.glassBlur,0);assert.equal(performanceConfig.optics,false);
    assert.equal(performanceConfig.mascots,true);assert.equal(performanceConfig.wallpaperEnabled,true);
    await page.getByRole('button',{name:'性能预设：完整',exact:true}).click();
    performanceConfig=await page.evaluate(()=>JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')));
    assert.equal(performanceConfig.continuousAmbient,true);assert.equal(performanceConfig.motionLevel,'ultra');
    await page.getByRole('button',{name:'性能预设：均衡',exact:true}).click();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1')).motionLevel),'standard');
    await page.getByRole('button',{name:'性能预设：恢复原设置',exact:true}).click();
    assert.equal(await page.evaluate(()=>localStorage.getItem('prism:performance-original:v1')),null);
    if(originalPerformance)assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('codex-tweaks:prism-local:v1'))),originalPerformance);
    const diagnostic=await session.diagnostics();assert.equal(diagnostic.roots,1);assert.equal(diagnostic.styles,1);
    assert.doesNotMatch(JSON.stringify(diagnostic),/Primary API|example\.com/);
    await page.screenshot({path:path.join(artifactDir,'performance-presets-synthetic.png')});
    await page.getByRole('button',{name:'关闭外观设置',exact:true}).click();
    await page.getByRole('button',{name:'Prism 用量统计',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-usage-message')?.textContent.includes('Prism 内置采集'));
    assert.ok(calls.length>=1);
    assert.equal(await page.locator('.pl-usage-build').innerText(),'0.9.0-alpha.19');
    assert.match(await page.locator('.pl-usage-pricing').innerText(),/官方 Standard/);
    assert.equal(await page.locator('.pl-usage-metric-value').nth(2).innerText(),'$2.05');
    assert.equal(await page.locator('.pl-usage-daily tbody tr').count(),1);
    assert.equal(await page.getByRole('button',{name:'刷新用量统计',exact:true}).getAttribute('title'),'立即扫描本机 Codex 日志并更新统计');
    await page.getByRole('button',{name:'关闭用量统计',exact:true}).click();
    await page.evaluate(()=>document.querySelector('main').replaceWith(document.querySelector('#demo-home-template').content.firstElementChild.cloneNode(true)));
    await page.waitForSelector('[data-prism-home-usage]');
    await page.waitForFunction(()=>document.querySelector('.pl-home-usage-status')?.textContent.includes('Prism 内置采集'));
    await page.getByRole('button',{name:'今天',exact:true}).click();
    assert.ok((await page.locator('.pl-home-usage-body').innerText()).includes('120'));
    const previous=calls.length;await session.notifyUsage();
    await page.waitForFunction(n=>document.querySelector('.pl-home-usage-status')?.textContent.includes('Prism 内置采集'),previous);
    await page.screenshot({path:path.join(artifactDir,'native-home.png')});
    await page.reload();
    try { await page.waitForFunction(()=>Boolean(globalThis.__prismStandalone),null,{timeout:5000}); }
    catch(error) { console.log(await page.evaluate(()=>({bootError:globalThis.__prismStandaloneBootError,root:!!document.querySelector('[data-codex-tweaks-prism-root]'),readyState:document.readyState})));throw error; }
    await page.waitForFunction(()=>document.querySelector('.pl-quota-ring')?.dataset.state==='healthy'&&!document.querySelector('.pl-quota-ring').hidden);
    await page.getByRole('button',{name:'Prism 用量统计',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.pl-usage-message')?.textContent.includes('Prism 内置采集'));
    await session.dispose();session=null;
    assert.equal(await page.locator('[data-codex-tweaks-prism-root]').count(),0);
    assert.equal(await page.locator('#prism-standalone-style').count(),0);
    await page.reload();assert.equal(await page.locator('[data-codex-tweaks-prism-root]').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS independent CDP injection, quota cards/mark/manage/per-account refresh/narrow layout, update busy-state guard, companions, usage RPC, themes, homepage Today, reload and cleanup; no page errors.');
  } finally {
    if(session)await session.dispose().catch(()=>{});
    if(browser)await browser.close().catch(()=>{});
    chrome.kill();await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
