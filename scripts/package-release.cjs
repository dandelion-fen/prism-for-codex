// Current corresponding-source archive; runnable portable builds use build-standalone.
const fs = require('node:fs');
const path = require('node:path');
const { crc32 } = require('node:zlib');
const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const files = [];
const legal = ['LICENSE', 'LICENSE-AGY', 'LICENSE-MIT-0.1', 'LICENSE-WIN-CODEXBAR', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'LOCAL_NOTICES.md'];
for (const file of ['package.json', 'package-lock.json', 'README.md', 'CHANGELOG.md', 'PORTING.md', 'FEATURE-AUDIT.md', '.npmrc', '.gitignore', '.gitattributes', ...legal]) files.push(file);
for (const folder of ['src', 'standalone', 'scripts', 'preview', 'tests', 'docs', '.github']) {
  const walk = relative => {
    for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
      if (['node_modules', 'artifacts', '.git', '.reference', '.backups', '__pycache__'].includes(entry.name)) continue;
      const name = `${relative}/${entry.name}`;
      if (entry.isSymbolicLink()) throw new Error(`Refusing symbolic link: ${name}`);
      if (entry.isDirectory()) walk(name);
      else if (entry.isFile() && !entry.name.startsWith('.env') && !/\.(zip|log|pyc)$/i.test(entry.name)) files.push(name);
    }
  };
  walk(folder);
}
if (!fs.existsSync(path.join(root, 'preview/dist/preview.js'))) throw new Error('Run npm run build:preview first');
const dataParts = [], central = [];
let offset = 0;
for (const relative of files.sort()) {
  const name = Buffer.from(`prism-for-codex/${relative}`, 'utf8');
  const body = fs.readFileSync(path.join(root, relative));
  const checksum = crc32(body) >>> 0;
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6);
  header.writeUInt16LE(0, 8); header.writeUInt16LE((46 << 9) | (12 << 5) | 6, 12);
  header.writeUInt32LE(checksum, 14); header.writeUInt32LE(body.length, 18); header.writeUInt32LE(body.length, 22); header.writeUInt16LE(name.length, 26);
  dataParts.push(header, name, body);
  const directory = Buffer.alloc(46);
  directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6); directory.writeUInt16LE(0x800, 8);
  directory.writeUInt16LE((46 << 9) | (12 << 5) | 6, 14); directory.writeUInt32LE(checksum, 16);
  directory.writeUInt32LE(body.length, 20); directory.writeUInt32LE(body.length, 24); directory.writeUInt16LE(name.length, 28); directory.writeUInt32LE(offset, 42);
  central.push(directory, name); offset += header.length + name.length + body.length;
}
const directory = Buffer.concat(central);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
const output = path.join(root, 'dist');
fs.mkdirSync(output, { recursive: true });
const archive = path.join(output, `Prism-Standalone-Source-${pkg.version}.zip`);
fs.writeFileSync(archive, Buffer.concat([...dataParts, directory, end]));
console.log(`Created ${path.relative(root, archive)} (${files.length} files)`);
