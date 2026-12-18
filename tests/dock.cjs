const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), key = 'codex-tweaks:prism-local:v1';
const artifacts = path.join(__dirname, 'artifacts/dock');
async function main() {
  const launch = { headless: true };
  if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
  else if (process.platform === 'win32') launch.executablePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch(launch);
  try {
    await fs.mkdir(artifacts, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => { external.push(route.request().url()); return route.abort(); });
    await page.addInitScript(() => {
      const overlay = new EventTarget(); overlay.visible = true; overlay.height = 36;
      overlay.getTitlebarAreaRect = () => ({ x: 0, y: 0, width: innerWidth - 138, height: overlay.height });
      Object.defineProperty(navigator, 'windowControlsOverlay', { configurable: true, value: overlay });
    });
    const ready = () => page.waitForFunction(() => window.__prismReady && document.querySelector('.pl-dock-toggle'));
    await page.goto(pathToFileURL(path.join(root, 'preview/index.html')).href); await ready();
    const dock = page.locator('.pl-dock'), handle = page.getByRole('button', { name: '拖动 Prism 快捷栏', exact: true });
    const open = page.getByRole('button', { name: 'Prism Local 外观', exact: true });
    const minimize = () => page.getByRole('button', { name: '最小化 Prism 快捷栏', exact: true });
    const expand = () => page.getByRole('button', { name: '展开 Prism 快捷栏', exact: true });
    const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key) || '{}'), key);
    // ResizeObserver/requestAnimationFrame repositions the dock asynchronously.
    // Wait for the same strict bounds instead of racing that next-frame update.
    const safe = () => page.waitForFunction(() => { const r=document.querySelector('.pl-dock').getBoundingClientRect();return r.left>=7&&r.top>=43&&r.right<=innerWidth-7&&r.bottom<=innerHeight-7; },null,{timeout:3000});
    const drag = async (target, dx, dy) => {
      const b=await target.boundingBox(); await page.mouse.move(b.x+b.width/2,b.y+b.height/2); await page.mouse.down();
      await page.mouse.move(b.x+b.width/2+dx,b.y+b.height/2+dy,{steps:10}); await page.mouse.up();
    };
    assert.equal(await page.locator('[data-codex-tweaks-prism-caption-backing]').count(),0);
    await page.evaluate(() => {
      const strip = document.createElement('div'); strip.id = 'caption-fixture';
      strip.style.cssText = 'position:fixed;right:0;top:0;width:138px;height:36px;z-index:90;display:flex;background:#25262b;color:white';
      for (const [action, label] of [['minimize','_'],['maximize','□'],['close','×']]) {
        const button=document.createElement('button');button.textContent=label;button.dataset.captionAction=action;
        button.style.cssText='all:unset;display:grid;place-items:center;flex:1;cursor:pointer';
        button.addEventListener('click',()=>strip.dataset.lastAction=action);strip.append(button);
      }
      const below=document.createElement('div');below.id='caption-text-fixture';below.textContent='Synthetic titlebar text';
      below.style.cssText='position:fixed;right:0;top:36px;height:28px;z-index:90;color:white;background:#25262b';
      document.body.append(strip,below);
    });
    for (const action of ['minimize','maximize','close']) {
      await page.locator('[data-caption-action="'+action+'"]').click();
      assert.equal(await page.locator('#caption-fixture').getAttribute('data-last-action'),action);
    }
    assert(await page.locator('#caption-text-fixture').evaluate(node => {
      const r=node.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===node;
    }));
    console.log('PASS synthetic native-caption targets and titlebar text remain visible and clickable');
    const before = await dock.boundingBox();
    await drag(handle,-300,-160);
    const after = await dock.boundingBox(); assert(after.x<before.x-250); assert(after.y<before.y-100); await safe();
    const saved=await stored(); assert(Number.isFinite(saved.dockX)&&Number.isFinite(saved.dockY));
    await open.click(); await page.getByRole('button',{name:'关闭外观设置',exact:true}).click();
    await page.reload();await ready();
    const reloaded=await dock.boundingBox();assert(Math.abs(reloaded.x-after.x)<2);assert(Math.abs(reloaded.y-after.y)<2);
    console.log('PASS dedicated drag handle, saved position, retained button clicks, reload and no native caption backing');
    await minimize().click();assert.equal(await dock.getAttribute('data-collapsed'),'true');assert(await open.isHidden());
    assert.equal(await expand().getAttribute('aria-expanded'),'false');await safe();
    await drag(expand(),-140,-90);assert.equal(await dock.getAttribute('data-collapsed'),'true');
    await page.reload();await ready();assert(await expand().isVisible());assert.equal((await stored()).dockCollapsed,true);
    await expand().click();assert(await open.isVisible());assert.equal(await dock.getAttribute('data-collapsed'),'false');await safe();
    console.log('PASS minimize/expand, draggable minimized entry, drag without accidental toggle and persistence');
    await page.setViewportSize({width:390,height:700});await safe();
    await minimize().click();await expand().focus();await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowLeft');await safe();
    await expand().click();await safe();
    await drag(handle,3000,-3000);await safe();
    await page.evaluate(()=>{navigator.windowControlsOverlay.height=60;navigator.windowControlsOverlay.dispatchEvent(new Event('geometrychange'));});
    await page.waitForFunction(()=>document.querySelector('.pl-dock').getBoundingClientRect().top>=67);
    console.log('PASS viewport edge clamping, resize/re-expansion, keyboard movement and reserved native caption area');
    const cancelStart=await dock.boundingBox(), beforeCancel=JSON.stringify(await stored());
    const h=await handle.boundingBox();await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();
    await page.mouse.move(h.x-170,h.y+160,{steps:6});await handle.dispatchEvent('pointercancel',{pointerId:1});await page.mouse.up();
    const cancelEnd=await dock.boundingBox();assert(Math.abs(cancelEnd.x-cancelStart.x)<1&&Math.abs(cancelEnd.y-cancelStart.y)<1);
    assert.equal(JSON.stringify(await stored()),beforeCancel);
    await handle.focus();await page.keyboard.press('Home');assert.equal((await stored()).dockX,null);
    await page.evaluate(()=>window.__prism.showHome(true));
    await page.waitForFunction(()=>document.querySelector('.pl-dock')?.closest('.pl-home-usage-tools'));
    assert.equal(await dock.evaluate(n=>getComputedStyle(n).position),'relative');
    await drag(handle,-50,-130);assert.equal(await dock.getAttribute('data-floating'),'true');await safe();
    await page.evaluate(()=>window.__prism.showHome(false));
    await page.waitForFunction(()=>document.querySelector('[data-codex-tweaks-prism-root] > .pl-dock'));
    await safe();
    console.log('PASS cancelled drag restores state, reset, narrow-home default flow, manual float and navigation');
    await open.click();await page.getByRole('tab',{name:'更多',exact:true}).click();
    await page.getByRole('button',{name:'恢复快捷栏默认位置',exact:true}).click();assert.equal((await stored()).dockX,null);
    await page.getByRole('switch',{name:'最小化快捷栏',exact:true}).check();
    await page.getByRole('button',{name:'关闭外观设置',exact:true}).click();assert(await expand().isVisible());
    await expand().click();await page.getByRole('button',{name:'展开随机壁纸记录',exact:true}).click();
    await page.getByRole('button',{name:'关闭随机壁纸记录',exact:true}).click();
    await page.getByRole('button',{name:'暂停视觉效果',exact:true}).click();await minimize().click();await expand().click();
    await page.getByRole('button',{name:'恢复视觉效果',exact:true}).click();
    await page.setViewportSize({width:1280,height:900});await drag(handle,-250,-110);
    await page.screenshot({path:path.join(artifacts,'dock-expanded.png')});
    await minimize().click();await page.screenshot({path:path.join(artifacts,'dock-minimized.png')});
    await page.evaluate(()=>window.__prism.stop());assert.equal(await page.locator('.pl-dock,[data-codex-tweaks-prism-caption-backing]').count(),0);
    for (const dpr of [1,1.25,1.5,2]) {
      const scaled = await browser.newContext({viewport:{width:720,height:540},deviceScaleFactor:dpr});
      const p=await scaled.newPage();await p.goto(pathToFileURL(path.join(root,'preview/index.html')).href);
      await p.waitForFunction(()=>window.__prismReady&&document.querySelector('.pl-dock-toggle'));
      await p.getByRole('button',{name:'最小化 Prism 快捷栏',exact:true}).click();
      const entry=p.getByRole('button',{name:'展开 Prism 快捷栏',exact:true});
      await entry.focus();await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowLeft');await entry.click();
      assert(await p.locator('.pl-dock').evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=7&&r.top>=7&&r.right<=innerWidth-7&&r.bottom<=innerHeight-7;}));
      assert.equal(await p.locator('[data-codex-tweaks-prism-caption-backing]').count(),0);
      await scaled.close();
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('PASS More settings, wallpaper-history clicks, pause/recovery and complete cleanup without page errors or requests');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
