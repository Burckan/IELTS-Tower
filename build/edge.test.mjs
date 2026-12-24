// node --test build/*.test.mjs
// The Worker in edge/ that shows the GitHub Pages copy at tower.burckandereli.com, with GitHub played by this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../edge/worker.js';

const HOME = 'https://tower.burckandereli.com';
const PAGES = 'https://burckan.github.io/IELTS-Tower';
async function ask(address, init) {
  const real = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url, how) => { asked.push({ url, cf: how.cf }); return new Response('file', { headers: { 'Content-Type': 'text/html', via: '1.1 varnish' } }); };
  try { return { res: await worker.fetch(new Request(address, init)), asked }; } finally { globalThis.fetch = real; }
}

test('http goes to https, with the same address', async () => {
  const { res, asked } = await ask('http://tower.burckandereli.com/run/run.js?a=1');
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), HOME + '/run/run.js?a=1');
  assert.equal(asked.length, 0);
});

test('the sum in an address reaches GitHub, anything else after the ? does not', async () => {
  assert.equal((await ask(HOME + '/index.html?1a2b3c4d5e6f')).asked[0].url, PAGES + '/index.html?1a2b3c4d5e6f');
  assert.equal((await ask(HOME + '/voice/abc.mp3?1a2b3c4d')).asked[0].url, PAGES + '/voice/abc.mp3?1a2b3c4d');
  assert.equal((await ask(HOME + '/?utm_source=x')).asked[0].url, PAGES + '/index.html');
});

test('the page is sent unchanged when the app saves it, and as before when a player opens it', async () => {
  assert.equal((await ask(HOME + '/index.html?1a2b3c4d5e6f')).res.headers.get('cache-control'), 'public, max-age=0, must-revalidate, no-transform');
  for (const path of ['/', '/index.html']) assert.equal((await ask(HOME + path)).res.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
});

test('a replaced recording reaches everyone within a day, and the app within minutes', async () => {
  for (const [path, seconds] of [['/voice/abc.mp3', 86400], ['/voice/abc.mp3?1a2b3c4d', 600]]) {
    const { res, asked } = await ask(HOME + path);
    assert.equal(res.headers.get('cache-control'), `public, max-age=${seconds}`);
    assert.equal(asked[0].cf.cacheTtlByStatus['200-299'], seconds);
  }
});

test('an icon asked for with its sum is always checked again, so an old one cannot hold up an update', async () => {
  assert.deepEqual((await ask(HOME + '/icons/icon.svg?1a2b3c4d5e6f')).asked[0].cf, { cacheTtl: 0 });
  assert.equal((await ask(HOME + '/icons/icon.svg')).asked[0].cf.cacheTtlByStatus['200-299'], 86400);
});

test('the rest works as before', async () => {
  assert.equal((await ask(HOME + '/', { method: 'POST' })).res.status, 405);
  assert.equal((await ask(HOME + '/a%5cb')).res.status, 400);
  const { res, asked } = await ask(HOME + '/sw.js');
  assert.equal(asked[0].url, PAGES + '/sw.js');
  assert.equal(res.headers.get('service-worker-allowed'), '/');
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal(res.headers.get('via'), null);
});
