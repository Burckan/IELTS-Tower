// Release step: run after every change to index.html, icons, run/ or voice/, before pushing to main.
// index.html is the source of the game. This script lists the recordings in voice/ in both files and gives
// index.html and sw.js the same new build id, so installed copies notice the update.
//   node build/release.mjs          update the files
//   node build/release.mjs --check  only check that they are up to date (exit 1 if not)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = name => path.join(root, name);
const keys = fs.readdirSync(file('voice')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
const list = JSON.stringify(keys);
const swap = (text, re, to) => {
  if (!re.test(text)) throw new Error('Not found: ' + re);
  return text.replace(re, (_, a, b) => a + to + b);
};

const oldHtml = fs.readFileSync(file('index.html'), 'utf8');
const oldSw = fs.readFileSync(file('sw.js'), 'utf8');
let html = swap(oldHtml, /(<script type="application\/json" id="natural-voice-index">)[^<]*(<\/script>)/, list);
let sw = swap(oldSw, /(const VOICE_KEYS = )\[[^\]]*\](;)/, list);
const ID = /(const APP_BUILD = ')[0-9a-f]+(')/;
const SW_ID = /(const BUILD = ')[0-9a-f]+(')/;
const bare = swap(html, ID, '0') + swap(sw, SW_ID, '0') + fs.readFileSync(file('manifest.webmanifest'), 'utf8');
const hash = crypto.createHash('sha256').update(bare);
// Contents count too: a recording or icon replaced under the same name must also give a new build id.
for (const dir of ['voice', 'icons', 'run']) {
  if (fs.existsSync(file(dir))) for (const f of fs.readdirSync(file(dir)).filter(f => !f.startsWith('.')).sort()) hash.update(dir + '/' + f).update(fs.readFileSync(file(dir + '/' + f)));
}
const id = hash.digest('hex').slice(0, 10);
html = swap(html, ID, id);
sw = swap(sw, SW_ID, id);

// A file of Tower Run that is missing from the offline list would break the mode without a connection.
const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\]);/)[1]);
const left = fs.readdirSync(file('run')).filter(f => !f.startsWith('.') && !shell.includes('run/' + f));
if (left.length) throw new Error('Add to SHELL in sw.js: ' + left.map(f => 'run/' + f).join(', '));

const same = html === oldHtml && sw === oldSw;
if (process.argv.includes('--check')) {
  console.log(same ? `Up to date: build ${id}, ${keys.length} recordings` : 'Out of date: run node build/release.mjs');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(file('index.html'), html);
fs.writeFileSync(file('sw.js'), sw);
console.log(`Build ${id}, ${keys.length} recordings`);
