// node --test build/*.test.mjs
// Runs sw.js on a pretend device. A returning player must get the new version without looking for the "Update now"
// button, must never end up with files of two versions, and must get replaced recordings, but only those.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';

const root = new URL('../', import.meta.url);
const sw = fs.readFileSync(new URL('sw.js', root), 'utf8');
const html = fs.readFileSync(new URL('index.html', root), 'utf8');
const SCOPE = 'https://game.test/';
const VOICE_CACHE = 'ielts-tower-voice-v1';
const SHELL_CACHE = 'ielts-tower-shell-' + /const BUILD = '(\w+)'/.exec(sw)[1];
const listOf = name => JSON.parse((new RegExp(`const ${name} = (\\{[^}]*\\});`).exec(sw) || [0, '{}'])[1]);
const SHELL = listOf('SHELL');
const VOICE = listOf('VOICE');
const [first, second] = Object.keys(VOICE);
const file = path => fs.readFileSync(new URL(path, root));
const sum = (body, n) => createHash('sha256').update(body).digest('hex').slice(0, n);
const plain = k => `${SCOPE}voice/${k}.mp3`;       // how recordings were saved before sums
const withSum = k => `${plain(k)}?${VOICE[k]}`;

// saved: { cacheName: { address: body } }; online: { path: body } replaces what the server has; offline: no server;
// full: no room left on the device; onMiss: runs when a saved copy is looked for and not found.
function device({ saved = {}, online = {}, offline = false, full = false, onMiss = null } = {}) {
  const on = {};
  const asked = [];
  const posted = [];
  const state = { skipped: false };
  const stores = new Map(Object.entries(saved).map(([name, files]) => [name, new Map(Object.entries(files).map(([url, body]) => [url, new Response(body)]))]));
  const url = r => (typeof r === 'string' ? r : r.url);
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async name => stores.delete(name),
    open: async name => {
      if (!stores.has(name)) stores.set(name, new Map());
      const files = stores.get(name);
      const put = async (r, res) => { if (full) throw new DOMException('no room', 'QuotaExceededError'); files.set(url(r), res); };
      return {
        put,
        keys: async () => [...files.keys()].map(u => ({ url: u })),
        match: async r => { const hit = files.get(url(r)); if (!hit && onMiss) onMiss(files, url(r)); return hit && hit.clone(); },
        delete: async r => files.delete(url(r)),
        addAll: async list => { for (const r of list) await put(r, await fetch(r)); },
      };
    },
  };
  const fetch = async r => {
    const { pathname, search } = new URL(url(r));
    const path = pathname.slice(1);
    asked.push(path + search);
    if (offline) throw new TypeError('no connection');
    if (path in online) return new Response(online[path]);
    return fs.existsSync(new URL(path, root)) ? new Response(file(path)) : new Response('', { status: 404 });
  };
  const self = {
    registration: { scope: SCOPE },
    clients: { claim: async () => {}, matchAll: async () => [{ postMessage: m => posted.push(m) }] },
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => { state.skipped = true; },
  };
  vm.runInNewContext(sw, { self, caches, fetch, URL, Request, Response, Headers, Uint8Array, crypto: webcrypto, console, setTimeout: fn => fn() });
  const run = async (type, more = {}) => {
    let job;
    on[type]({ waitUntil: p => { job = p; }, respondWith: p => { job = p; }, ...more });
    return job;
  };
  return {
    stores, asked, posted, state, run,
    saveVoice: () => run('message', { data: { type: 'cache-voice' } }),
    get: (path, headers = {}) => run('fetch', { request: { method: 'GET', mode: 'no-cors', url: SCOPE + path, headers: new Headers(headers) } }),
  };
}
const page = text => ({ [SCOPE + 'index.html']: text });
const recordings = (address, change = {}) => Object.fromEntries(Object.keys(VOICE).map(k => [address(k), change[k] ?? file(`voice/${k}.mp3`)]));

// ---------- when the new version takes over ----------
test('a saved copy that cannot update itself is replaced straight away', async () => {
  const d = device({ saved: { 'ielts-tower-shell-old': page('<html>before Tower Run</html>'), [VOICE_CACHE]: {} } });
  await d.run('install');
  assert.equal(d.state.skipped, true);
});

test('one old copy among newer ones is still replaced', async () => {
  const d = device({ saved: { 'ielts-tower-shell-old': page('<html></html>'), 'ielts-tower-shell-new': page(html) } });
  await d.run('install');
  assert.equal(d.state.skipped, true);
});

test('a saved copy that updates itself decides when to change over, so a game in progress is not disturbed', async () => {
  const d = device({ saved: { 'ielts-tower-shell-now': page(html), [VOICE_CACHE]: {} } });
  await d.run('install');
  assert.equal(d.state.skipped, false);
});

// ---------- one version, never two ----------
test('sw.js lists the game files and recordings with their sums', () => {
  const inFolder = d => fs.readdirSync(new URL(d, root)).filter(f => !f.startsWith('.')).map(f => d + f);
  assert.deepEqual(Object.keys(SHELL).sort(), ['index.html', 'manifest.webmanifest', ...inFolder('icons/'), ...inFolder('art/'), ...inFolder('run/'), ...inFolder('camp/')].sort());
  assert.deepEqual(Object.keys(VOICE).map(k => `voice/${k}.mp3`).sort(), inFolder('voice/').sort());
  for (const [f, s] of Object.entries(SHELL)) assert.equal(sum(file(f), 12), s, f);
  for (const [k, s] of Object.entries(VOICE)) assert.equal(sum(file(`voice/${k}.mp3`), 8), s, k);
});

test('the whole game is saved when every file matches', async () => {
  const d = device();
  await d.run('install');
  assert.deepEqual([...d.stores.get(SHELL_CACHE).keys()].sort(), ['index.html', 'manifest.webmanifest', ...Object.keys(SHELL).filter(f => f.includes('/'))].map(f => SCOPE + f).sort());
});

for (const f of ['index.html', 'run/rules.js', 'camp/rules.js']) {
  test(`${f} of another version stops the update and saves nothing`, async () => {
    const d = device({ online: { [f]: 'another version' }, saved: { 'ielts-tower-shell-now': page(html) } });
    await assert.rejects(d.run('install'), /another version/);
    assert.deepEqual([...d.stores.keys()], ['ielts-tower-shell-now']);
    assert.equal(d.state.skipped, false);
  });
}

// ---------- recordings ----------
test('recordings saved before sums stay on the device: only a replaced one is fetched again', async () => {
  const d = device({ saved: { [VOICE_CACHE]: recordings(plain, { [first]: 'the old recording' }) } });
  await d.run('activate');
  await d.saveVoice();
  assert.deepEqual(d.asked, [`voice/${first}.mp3?${VOICE[first]}`]);
  assert.deepEqual([...d.stores.get(VOICE_CACHE).keys()].sort(), Object.keys(VOICE).map(withSum).sort());
  assert.equal(d.posted.at(-1).complete, true);
});

test('with every recording in place nothing is fetched and no progress is shown', async () => {
  const d = device({ saved: { [VOICE_CACHE]: recordings(plain) } });
  await d.run('activate');
  await d.saveVoice();
  assert.deepEqual(d.asked, []);
  assert.deepEqual(d.posted.map(m => [m.complete, m.fresh]), [[true, false]]);
});

test('a later replacement is fetched again, the others stay', async () => {
  const saved = recordings(withSum);
  delete saved[withSum(first)];
  saved[`${plain(first)}?00000000`] = 'the old recording';
  const d = device({ saved: { [VOICE_CACHE]: saved } });
  await d.run('activate');
  await d.saveVoice();
  assert.deepEqual(d.asked, [`voice/${first}.mp3?${VOICE[first]}`]);
  assert.deepEqual([...d.stores.get(VOICE_CACHE).keys()].sort(), Object.keys(VOICE).map(withSum).sort());
});

test('a recording that left the game is deleted', async () => {
  const d = device({ saved: { [VOICE_CACHE]: { [`${SCOPE}voice/gone.mp3`]: 'x', [`${SCOPE}voice/gone.mp3?12345678`]: 'x' } } });
  await d.run('activate');
  assert.equal(d.stores.get(VOICE_CACHE).size, 0);
});

test('a wrong recording is played but never kept', async () => {
  const d = device({ online: { [`voice/${first}.mp3`]: 'not published yet' } });
  assert.equal(await (await d.get(`voice/${first}.mp3`)).text(), 'not published yet');
  await d.saveVoice();
  assert.ok(![...d.stores.get(VOICE_CACHE).keys()].some(u => u.includes(first)));
  assert.equal(d.posted.at(-1).failed, 1);
});

test('without a connection a recording saved before sums still plays, in the slices Safari asks for', async () => {
  const d = device({ offline: true, saved: { [VOICE_CACHE]: recordings(plain) } });
  const all = file(`voice/${second}.mp3`);
  assert.deepEqual(Buffer.from(await (await d.get(`voice/${second}.mp3`)).arrayBuffer()), all);
  const part = await d.get(`voice/${second}.mp3`, { range: 'bytes=10-19' });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range'), `bytes 10-19/${all.length}`);
  assert.deepEqual(Buffer.from(await part.arrayBuffer()), all.subarray(10, 20));
});

test('on a full device the recordings stay where they are and still play', async () => {
  const d = device({ full: true, saved: { [VOICE_CACHE]: recordings(plain) } });
  await d.run('activate');
  assert.deepEqual(Buffer.from(await (await d.get(`voice/${first}.mp3`)).arrayBuffer()), file(`voice/${first}.mp3`));
  await d.saveVoice();
  assert.deepEqual(d.asked, []);
  assert.equal(d.stores.get(VOICE_CACHE).size, Object.keys(VOICE).length);
  assert.equal(d.posted.at(-1).complete, true);
});

test('a recording that is moved while it is asked for still plays', async () => {
  const body = file(`voice/${first}.mp3`);
  const d = device({
    offline: true, saved: { [VOICE_CACHE]: { [plain(first)]: body } },
    onMiss: (files, address) => { if (address === withSum(first)) { files.set(address, new Response(body)); files.delete(plain(first)); } },
  });
  assert.equal((await d.get(`voice/${first}.mp3`)).status, 200);
});

test('a move that was interrupted leaves no second copy behind', async () => {
  const d = device({ saved: { [VOICE_CACHE]: { ...recordings(withSum), [plain(first)]: file(`voice/${first}.mp3`) } } });
  await d.run('activate');
  await d.saveVoice();
  assert.deepEqual([...d.stores.get(VOICE_CACHE).keys()].sort(), Object.keys(VOICE).map(withSum).sort());
  assert.deepEqual(d.asked, []);
});

test('on a full device nothing half-saved stays, and a new recording is fetched once and plays', async () => {
  const d = device({ full: true, saved: { 'ielts-tower-shell-now': page(html) } });
  await assert.rejects(d.run('install'));
  assert.ok(!d.stores.has(SHELL_CACHE));
  d.asked.length = 0;
  assert.deepEqual(Buffer.from(await (await d.get(`voice/${first}.mp3`)).arrayBuffer()), file(`voice/${first}.mp3`));
  assert.deepEqual(d.asked, [`voice/${first}.mp3?${VOICE[first]}`]);
});

test('without a connection a missing recording gives an answer, not an error', async () => {
  assert.equal((await device({ offline: true }).get(`voice/${first}.mp3`)).status, 504);
});
