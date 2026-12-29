// Tests for the IELTS Band 6 -> Band 9 Cohesion Masterclass bank and deterministic drill helpers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COHESION_CATEGORIES,
  COHESION_MASTERCLASS,
  masterclassByCategory,
  pickMasterclassDrill,
} from '../camp/content-extra.js';

const seeded = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

const EXPECTED_CATEGORY_NAMES = [
  'Concession & Contrast',
  'Cause & Consequence',
  'Comparison & Synthesis',
  'Hedging & Reference',
  'Academic Inversion & Emphasis',
];

test('cohesion categories: 5 IELTS themes with Band ranges, clean English tips and unique IDs', () => {
  assert.equal(COHESION_CATEGORIES.length, 5);
  assert.deepEqual(COHESION_CATEGORIES.map(c => c.name), EXPECTED_CATEGORY_NAMES);

  const ids = new Set();
  for (const cat of COHESION_CATEGORIES) {
    assert.ok(typeof cat.id === 'string' && cat.id.trim().length > 0);
    assert.ok(!ids.has(cat.id), `duplicate category id ${cat.id}`);
    ids.add(cat.id);

    assert.ok(typeof cat.band === 'string' && /Band \d/.test(cat.band), `band range on ${cat.id}`);
    assert.ok(typeof cat.tip === 'string' && cat.tip.trim().length >= 25, `examiner tip on ${cat.id}`);

    for (const field of [cat.name, cat.band, cat.tip]) {
      assert.ok(!/[İı]/.test(field), `no Turkish dotted/dotless I in ${cat.id}`);
      assert.ok(!/<[^>]+>/.test(field), `no raw HTML in ${cat.id}`);
      assert.ok(!/https?:\/\//i.test(field), `no external URL in ${cat.id}`);
      assert.ok(!/['"]/.test(field), `use curly quotes/apostrophes in ${cat.id}`);
    }
  }
});

test('cohesion masterclass: 40 unique drills (8 per category) with valid 3-choice drills and examiner prose', () => {
  assert.equal(COHESION_MASTERCLASS.length, 40);

  const catIds = new Set(COHESION_CATEGORIES.map(c => c.id));
  const counts = Object.fromEntries(COHESION_CATEGORIES.map(c => [c.id, 0]));
  const seenIds = new Set();
  const rightDist = [0, 0, 0];

  for (const item of COHESION_MASTERCLASS) {
    assert.ok(typeof item.id === 'string' && item.id.trim().length > 0);
    assert.ok(!seenIds.has(item.id), `duplicate masterclass id ${item.id}`);
    seenIds.add(item.id);

    assert.ok(catIds.has(item.category), `valid category on ${item.id}`);
    counts[item.category] += 1;

    for (const key of ['band6', 'band9', 'linker', 'why']) {
      assert.ok(typeof item[key] === 'string' && item[key].trim().length > 0, `non-empty ${key} on ${item.id}`);
    }
    assert.notEqual(item.band6, item.band9, `band9 must transform band6 on ${item.id}`);

    assert.ok(item.drill && typeof item.drill === 'object', `drill object on ${item.id}`);
    assert.ok(typeof item.drill.prompt === 'string' && item.drill.prompt.includes('________'), `blank in drill prompt on ${item.id}`);
    assert.ok(typeof item.drill.explain === 'string' && item.drill.explain.trim().length >= 20, `drill explain on ${item.id}`);
    assert.ok(Array.isArray(item.drill.options) && item.drill.options.length === 3, `3 options on ${item.id}`);

    const cleanOpts = item.drill.options.map(o => (typeof o === 'string' ? o.trim() : ''));
    assert.ok(cleanOpts.every(o => o.length > 0), `non-empty options on ${item.id}`);
    assert.equal(new Set(cleanOpts.map(o => o.toLowerCase())).size, 3, `3 distinct options on ${item.id}`);

    assert.ok(Number.isInteger(item.drill.right) && item.drill.right >= 0 && item.drill.right <= 2, `valid right index on ${item.id}`);
    rightDist[item.drill.right] += 1;

    const allStrings = [
      item.band6,
      item.band9,
      item.linker,
      item.why,
      item.drill.prompt,
      item.drill.explain,
      ...item.drill.options,
    ];
    for (const text of allStrings) {
      assert.ok(!/[İı]/.test(text), `no Turkish I in ${item.id}: ${text}`);
      assert.ok(!/<[^>]+>/.test(text), `no raw HTML in ${item.id}: ${text}`);
      assert.ok(!/https?:\/\//i.test(text), `no external URL in ${item.id}: ${text}`);
      assert.ok(!/speechSynthesis/i.test(text), `no speechSynthesis in ${item.id}`);
      assert.ok(!/['"]/.test(text), `use curly quotes/apostrophes in ${item.id}: ${text}`);
    }
  }

  for (const cat of COHESION_CATEGORIES) {
    assert.equal(counts[cat.id], 8, `expected 8 cards in ${cat.id}, got ${counts[cat.id]}`);
  }
  assert.ok(rightDist[0] >= 10 && rightDist[1] >= 10 && rightDist[2] >= 10, `balanced answer distribution: ${rightDist.join('/')}`);
});

test('masterclassByCategory: filters cleanly and returns defensive copies', () => {
  const all = masterclassByCategory();
  assert.equal(all.length, 40);
  assert.equal(masterclassByCategory('all').length, 40);
  assert.notEqual(all, COHESION_MASTERCLASS);

  for (const cat of COHESION_CATEGORIES) {
    const items = masterclassByCategory(cat.id);
    assert.equal(items.length, 8);
    assert.ok(items.every(item => item.category === cat.id));
  }

  assert.deepEqual(masterclassByCategory('nonexistent'), []);
});

test('pickMasterclassDrill: returns deterministic, duplicate-free selections and supports seeded shuffling', () => {
  // Deterministic within a single category
  const c1 = pickMasterclassDrill('concession', 5);
  const c2 = pickMasterclassDrill('concession', 5);
  assert.equal(c1.length, 5);
  assert.deepEqual(c1.map(x => x.id), c2.map(x => x.id));
  assert.equal(new Set(c1.map(x => x.id)).size, 5);
  assert.ok(c1.every(x => x.category === 'concession'));

  // Default count = 5 and balanced across all 5 categories when 'all' / omitted
  const balancedA = pickMasterclassDrill('all');
  const balancedB = pickMasterclassDrill();
  assert.equal(balancedA.length, 5);
  assert.deepEqual(balancedA.map(x => x.id), balancedB.map(x => x.id));
  assert.equal(new Set(balancedA.map(x => x.category)).size, 5);

  // Clamping and edge cases
  assert.equal(pickMasterclassDrill('inversion', 99).length, 8);
  assert.deepEqual(pickMasterclassDrill('hedging', 0), []);
  assert.deepEqual(pickMasterclassDrill('hedging', -3), []);
  assert.deepEqual(pickMasterclassDrill('missing-cat', 5), []);

  // Optional seeded RNG produces deterministic shuffled subset
  const s1 = pickMasterclassDrill('all', 6, seeded(42));
  const s2 = pickMasterclassDrill('all', 6, seeded(42));
  assert.equal(s1.length, 6);
  assert.deepEqual(s1.map(x => x.id), s2.map(x => x.id));
  assert.equal(new Set(s1.map(x => x.id)).size, 6);
});
