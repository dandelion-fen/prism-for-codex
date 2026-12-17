import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { build } from 'esbuild';

test('real host receives saved profiles sent during startup before build metadata finishes reading', { timeout: 10000 }, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'prism-host-startup-'));
  const app = path.join(root, 'app'); await mkdir(app); await mkdir(path.join(root, 'codex'));
  let child;
  try {
    await build({ entryPoints: [new URL('./host.js', import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, '')].map(decodeURIComponent),
      bundle: true, platform: 'node', format: 'cjs', target: 'node24', outfile: path.join(app, 'host.cjs'), logLevel: 'silent' });
    // Slow metadata read widens the startup race, without accessing any personal data.
    await writeFile(path.join(root, 'BUILD-INFO.json'), JSON.stringify({ version: '0.9.0-alpha.16', padding: 'x'.repeat(8 * 1024 * 1024) }));
    await writeFile(path.join(app, 'renderer.js'), ''); await writeFile(path.join(app, 'renderer.css'), '');
    await writeFile(path.join(app, 'connect-windows.ps1'), 'Write-Output \'{"ok":false,"message":"Isolated test connector"}\'');
    child = spawn(process.execPath, [path.join(app, 'host.cjs')], { windowsHide: true,
      env: { ...process.env, CODEX_HOME: path.join(root, 'codex'), LOCALAPPDATA: path.join(root, 'data') }, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '', sent = false;
    const id = '00000000-0000-4000-8000-000000000001';
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Saved startup profile never reached backend.')), 2500);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.stdout.on('data', chunk => {
        output += chunk.toString('utf8'); let newline;
        while ((newline = output.indexOf('\n')) >= 0) {
          const line = output.slice(0, newline); output = output.slice(newline + 1);
          let value; try { value = JSON.parse(line); } catch { continue; }
          if (value.kind === 'starting' && !sent) {
            sent = true; child.stdin.write(JSON.stringify({ action: 'quota-config', config: { activeId: id,
              profiles: [{ id, name: '中文启动 · 测试 🌈', baseUrl: 'http://127.0.0.1:1', key: 'synthetic-startup-key' }] } }) + '\n');
          }
          if (value.kind === 'quotas' && value.snapshot?.accounts?.length) {
            clearTimeout(timer); assert.equal(value.snapshot.activeId, id); assert.equal(value.snapshot.accounts[0].active, true);
            assert.equal(value.snapshot.accounts[0].name, '中文启动 · 测试 🌈');
            assert.doesNotMatch(JSON.stringify(value), /synthetic-startup-key/); resolve();
          }
        }
      }); child.stderr.resume();
    });
  } finally {
    if (child && child.exitCode === null) { child.stdin.destroy(); child.kill(); await new Promise(resolve => child.once('exit', resolve)); }
    assert.equal(path.dirname(root), path.resolve(os.tmpdir())); assert(path.basename(root).startsWith('prism-host-startup-'));
    await rm(root, { recursive: true, force: true });
  }
});
