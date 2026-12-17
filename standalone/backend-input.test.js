import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('Windows native JSON input reaches Node with exact Unicode names, file paths and emoji', { skip: process.platform !== 'win32' }, async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'prism-native-input-'));
  try {
    const source = fileURLToPath(new URL('./BackendInput.cs', import.meta.url));
    const exe = path.join(folder, 'transport-fixture.exe'), script = path.join(folder, 'echo.cjs');
    await writeFile(script, "require('node:readline').createInterface({input:process.stdin}).on('line',line=>{console.log(JSON.stringify(JSON.parse(line)));});\n");
    const compiler = path.join(process.env.WINDIR, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
    const built = spawnSync(compiler, ['/nologo', '/target:exe', '/platform:x64', '/codepage:65001', '/r:System.Web.Extensions.dll', '/main:PrismStandalone.BackendInputFixture', '/out:' + exe, source], { windowsHide: true, encoding: 'utf8' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const checked = spawnSync(exe, [process.execPath, script], { windowsHide: true, encoding: 'utf8', timeout: 5000 });
    assert.equal(checked.status, 0, checked.stdout + checked.stderr);
    assert.match(checked.stdout, /PASS native-to-Node Unicode/);
  } finally {
    assert.equal(path.dirname(folder), path.resolve(os.tmpdir())); assert(path.basename(folder).startsWith('prism-native-input-'));
    await rm(folder, { recursive: true, force: true });
  }
});
