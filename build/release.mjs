// Release step: run after every change to index.html, icons, run/ or voice/, before pushing to main.
// index.html is the source of the game. This script lists the recordings in voice/ in both files, gives index.html and
// sw.js the same new build id, so installed copies notice the update, and writes the SHA-256 sum of every file into sw.js,
// so an installed copy can refuse a file of another version.
//   node build/release.mjs          update the files
//   node build/release.mjs --check  only check that they are up to date (exit 1 if not)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = name => path.join(root, name);
const inFolder = dir => fs.readdirSync(file(dir)).filter(f => !f.startsWith('.')).sort().map(f => dir + '/' + f);
const sha = data => crypto.createHash('sha256').update(data).digest('hex');
const keys = inFolder('voice').filter(f => f.endsWith('.mp3')).map(f => f.slice(6, -4));
const list = JSON.stringify(keys);
const shell = ['index.html', 'manifest.webmanifest', ...inFolder('icons'), ...inFolder('art'), ...inFolder('run'), ...inFolder('camp')];
const swap = (text, re, to) => {
  if (!re.test(text)) throw new Error('Not found: ' + re);
  return text.replace(re, (_, a, b) => a + to + b);
};

const oldHtml = fs.readFileSync(file('index.html'), 'utf8');
const oldSw = fs.readFileSync(file('sw.js'), 'utf8');
let html = swap(oldHtml, /(<script type="application\/json" id="natural-voice-index">)[^<]*(<\/script>)/, list);
const ID = /(const APP_BUILD = ')[0-9a-f]+(')/;
const SW_ID = /(const BUILD = ')[0-9a-f]+(')/;
const LIST = name => new RegExp(`(const ${name} = )\\{[^}]*\\}(;)`);

// The build id comes from the content of everything, with the ids and lists themselves left out. A recording or icon
// replaced under the same name must also give a new build id.
const bareSw = swap(swap(swap(oldSw, LIST('SHELL'), '{}'), LIST('VOICE'), '{}'), SW_ID, '0');
const hash = crypto.createHash('sha256').update(swap(html, ID, '0')).update(bareSw);
for (const f of [...shell.slice(1), ...inFolder('voice')]) hash.update(f).update(fs.readFileSync(file(f)));
const id = hash.digest('hex').slice(0, 10);
html = swap(html, ID, id);

const sums = (names, body, length) => JSON.stringify(Object.fromEntries(names.map(n => [n, sha(body(n)).slice(0, length)])));
let sw = swap(oldSw, SW_ID, id);
sw = swap(sw, LIST('SHELL'), sums(shell, f => (f === 'index.html' ? html : fs.readFileSync(file(f))), 12));
sw = swap(sw, LIST('VOICE'), sums(keys, k => fs.readFileSync(file(`voice/${k}.mp3`)), 8));

const same = html === oldHtml && sw === oldSw;
if (process.argv.includes('--check')) {
  console.log(same ? `Up to date: build ${id}, ${keys.length} recordings` : 'Out of date: run node build/release.mjs');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(file('index.html'), html);
fs.writeFileSync(file('sw.js'), sw);
console.log(`Build ${id}, ${shell.length} files, ${keys.length} recordings`);
