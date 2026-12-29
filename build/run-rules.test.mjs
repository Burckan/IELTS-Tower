// node --test build/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// rules.js is a browser module without a package.json next to it, so it is loaded through a data: address.
const R = await import('data:text/javascript;base64,' + fs.readFileSync(path.join(root, 'run/rules.js')).toString('base64'));

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const box = {};
vm.runInNewContext(cut('const QUESTIONS = [', 'const LEXICON = [') + 'QUESTIONS.forEach((q, i) => { q.id = i + 1; });' + cut('const PACK_LABELS', 'const CHECKPOINTS = [') + ';this.items = [...QUESTIONS, ...BEYOND];', box);
const items = JSON.parse(JSON.stringify(box.items));
const seeded = (a = 7) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const newRun = (o = {}) => new R.Run({ items, rng: seeded(o.seed), ...o });

test('the real question bank gives enough playable gates in every chapter', () => {
  for (let c = 1; c <= 5; c++) assert.ok(items.filter(q => q.c === c && R.isPlayable(q)).length >= 25, 'chapter ' + c);
});

test('every playable question gives three different options that fit, with the right one among them', () => {
  for (const q of items.filter(R.isPlayable)) {
    const o = R.threeOptions(q, { rng: seeded(q.id) });
    assert.equal(new Set(o).size, 3);
    assert.ok(o.includes(q.o[0]));
    assert.ok(o.every(x => x.length <= R.MAX_LABEL && !x.startsWith('[')), o.join('|'));
  }
});

test('the most tempting wrong option survives', () => {
  const q = { o: ['Despite', 'Therefore', 'Despite of', 'Moreover'], q: '________ x', k: 'context' };
  for (let s = 0; s < 40; s++) assert.ok(R.threeOptions(q, { rng: seeded(s) }).includes('Despite of'));
  const p = { o: ['However', 'Therefore', 'Although', 'Moreover'], q: '________ x', k: 'context' };
  for (let s = 0; s < 40; s++) assert.ok(R.threeOptions(p, { rng: seeded(s), sameFunction: (_, o) => o === 'Although' }).includes('Although'));
});

test('the right gate is spread over the lanes and never three times running in one', () => {
  const run = newRun();
  const count = [0, 0, 0];
  for (let i = 0; i < 300; i++) { const g = run.nextGate(); count[g.right]++; run.answer(g.right); }
  assert.ok(count.every(n => n > 70), count.join());
  for (let i = 2; i < run.lanes.length; i++) assert.ok(!(run.lanes[i] === run.lanes[i - 1] && run.lanes[i] === run.lanes[i - 2]));
});

test('no question repeats on the way to the summit, and chapters rise every five gates', () => {
  const run = newRun({ level: 'easy' });
  const seen = new Set();
  for (let i = 0; i < 25; i++) {
    const g = run.nextGate();
    assert.ok(!seen.has(g.q.id));
    seen.add(g.q.id);
    assert.equal(g.q.c, Math.floor(i / 5) + 1);
    const r = run.answer(g.right);
    assert.equal(r.summit, i === 24);
    assert.equal(r.newChapter, [4, 9, 14, 19].includes(i) ? run.chapter : 0);
  }
});

test('a miss costs one heart, comes back after three other gates and gives the heart back', () => {
  const run = newRun();
  const first = run.nextGate();
  const miss = run.answer((first.right + 1) % 3);
  assert.deepEqual([miss.ok, miss.comesBack, run.hearts, run.streak], [false, true, 2, 0]);
  for (let i = 0; i < 3; i++) { const g = run.nextGate(); assert.equal(g.retryOf, null); run.answer(g.right); }
  const back = run.nextGate();
  assert.equal(back.retryOf.id, first.q.id);
  assert.equal(back.q.o[0].toLowerCase(), first.q.o[0].toLowerCase());
  assert.equal(run.answer(back.right).heartBack, true);
  assert.equal(run.hearts, 3);
});

test('three misses end the run; a missed retry does not come back a second time', () => {
  const run = newRun();
  let g = run.nextGate(); run.answer((g.right + 1) % 3);
  for (let i = 0; i < 3; i++) { g = run.nextGate(); run.answer(g.right); }
  g = run.nextGate();
  assert.equal(run.answer((g.right + 1) % 3).comesBack, false);
  g = run.nextGate();
  const last = run.answer((g.right + 1) % 3);
  assert.deepEqual([last.over, last.comesBack, run.over], [true, false, true]);
  assert.equal(run.answer(0), null);
});

test('one gate can be answered only once', () => {
  const run = newRun(); const g = run.nextGate();
  run.answer(g.right); const score = run.score;
  assert.equal(run.answer(g.right), null);
  assert.equal(run.score, score);
});

test('questions due today come in, at most one in four', () => {
  const due = items.filter(R.isPlayable).slice(40, 43).map(q => q.id);
  const run = newRun({ due });
  const reviews = [];
  for (let i = 0; i < 16; i++) { const g = run.nextGate(); if (g.review) reviews.push(i); run.answer(g.right); }
  assert.deepEqual(reviews, [1, 5, 9]);
});

test('a slower pace and a longer sentence give more time', () => {
  const [short, long] = [{ q: 'a b c ________' }, { q: 'a b c d e f g h i j k l ________' }];
  assert.ok(R.readingSeconds(long) > R.readingSeconds(short));
  assert.ok(R.readingSeconds(long, 'calm') > R.readingSeconds(long, 'steady'));
  assert.ok(R.readingSeconds(long, 'steady') > R.readingSeconds(long, 'fast'));
});

test('a very long run never runs dry', () => {
  const run = newRun({ level: 'hard' });
  for (let i = 0; i < 600; i++) { const g = run.nextGate(); assert.ok(g.q); run.answer(g.right); }
});

test('five in a row triggers Band 9 Fever with double coin points', () => {
  const run = newRun();
  run.coin();
  assert.equal(run.score, 5);
  let last = null;
  for (let i = 0; i < R.FEVER_STREAK; i++) { const g = run.nextGate(); last = run.answer(g.right); }
  assert.equal(last.feverStart, true);
  assert.equal(run.fever, true);
  const before = run.score;
  run.coin();
  assert.equal(run.score, before + 10);
});

test('run.log tracks answered linkers for both right answers and misses', () => {
  const run = newRun();
  assert.deepEqual(run.log, []);
  const g1 = run.nextGate();
  run.answer(g1.right, { topic: 'Addition' });
  const g2 = run.nextGate();
  run.answer((g2.right + 1) % 3);
  assert.equal(run.answer(g2.right), null);
  assert.equal(run.log.length, 2);
  assert.deepEqual(run.log[0], { linker: g1.q.o[0], ok: true, topic: 'Addition' });
  assert.equal(run.log[1].linker, g2.q.o[0]);
  assert.equal(run.log[1].ok, false);
  assert.equal(typeof run.log[1].topic, 'string');
});

test('recordAcrobat adds 25 points and increments the acrobats counter', () => {
  const run = newRun();
  assert.equal(run.acrobats, 0);
  assert.equal(run.score, 0);
  run.recordAcrobat();
  assert.equal(run.acrobats, 1);
  assert.equal(run.score, 25);
  run.recordAcrobat();
  assert.equal(run.acrobats, 2);
  assert.equal(run.score, 50);
});


test('every fifth successful gate is guarded, including after a miss and beyond the summit', () => {
  const run = newRun();
  for (let n = -5; n <= 30; n++) {
    assert.equal(run.isSentinelGate(n), [5, 10, 15, 20, 25, 30].includes(n), 'gate ' + n);
  }
  for (let i = 0; i < 4; i++) {
    assert.equal(run.isSentinelGate(), false);
    run.answer(run.nextGate().right);
  }
  assert.equal(run.isSentinelGate(), true);
  run.answer((run.nextGate().right + 1) % 3);
  assert.equal(run.isSentinelGate(), true);
  run.answer(run.nextGate().right);
  assert.equal(run.isSentinelGate(), false);
});

test('Sentinels and Sky Vaults add independent flat bonuses even during Fever', () => {
  const run = newRun();
  assert.deepEqual([run.sentinels, run.vaults], [0, 0]);
  for (let i = 0; i < R.FEVER_STREAK; i++) run.answer(run.nextGate().right);
  const before = run.score;
  run.recordSentinel();
  assert.deepEqual([run.sentinels, run.vaults, run.score], [1, 0, before + 50]);
  run.recordVault();
  assert.deepEqual([run.sentinels, run.vaults, run.score], [1, 1, before + 80]);
  run.recordVault();
  assert.deepEqual([run.sentinels, run.vaults, run.score], [1, 2, before + 110]);
  assert.ok(run.fever);
  assert.equal(run.log.length, R.FEVER_STREAK);
});
