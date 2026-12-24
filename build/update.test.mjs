// node --test build/*.test.mjs
// A returning player must get the new version without having to find the "Update now" button.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// Runs the install step of sw.js on a device that already holds these copies: { cacheName: text of its index.html }.
async function install(saved) {
  const on = {};
  let skipped = false;
  const page = text => ({ text: async () => text });
  const self = {
    registration: { scope: 'https://game.test/' }, clients: {},
    addEventListener: (type, fn) => { on[type] = fn; },
    skipWaiting: async () => { skipped = true; },
  };
  const caches = {
    keys: async () => Object.keys(saved),
    open: async name => ({ addAll: async () => {}, match: async () => (name in saved ? page(saved[name]) : undefined) }),
  };
  vm.runInNewContext(sw, { self, caches, URL, Request: class {}, Response, fetch, console, setTimeout });
  let job;
  on.install({ waitUntil: p => { job = p; } });
  await job;
  return skipped;
}

test('a saved copy that cannot update itself is replaced straight away', async () => {
  assert.equal(await install({ 'ielts-tower-shell-old': '<html>before Tower Run</html>', 'ielts-tower-voice-v1': '' }), true);
});

test('one old copy among newer ones is still replaced', async () => {
  assert.equal(await install({ 'ielts-tower-shell-old': '<html></html>', 'ielts-tower-shell-new': html }), true);
});

test('a saved copy that updates itself decides when to change over, so a game in progress is not disturbed', async () => {
  assert.equal(await install({ 'ielts-tower-shell-now': html, 'ielts-tower-voice-v1': '' }), false);
});
