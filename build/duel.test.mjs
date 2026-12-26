// node --test build/duel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TowerDuelMatch, MAX_HP, ROUND_SECONDS, BASE_DMG, SPECIAL_DMG, COUNTER_BONUS, CRIT_BONUS, LOCK_SECONDS, WINS_NEEDED,
} from '../camp/duel-rules.js';

const MOCK_ITEMS = Array.from({ length: 16 }, (_, i) => ({
  id: i + 1,
  k: 'context',
  q: `Urban investment grew rapidly. ________, rural schools needed extra support (${i}).`,
  o: ['However', 'Therefore', 'Furthermore', 'Similarly'],
  g: 'Contrast linker',
  x: 'Contrasts two ideas.',
}));
const fixedRng = () => 0.41;

test('TowerDuelMatch: combo escalation and 3x Band-9 Special work', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { names: ['Elif', 'Mert'], rng: fixedRng });
  const h1 = m.pick(0, m.prompt.right);
  assert.equal(h1.type, 'hit');
  assert.equal(h1.dmg, BASE_DMG);

  m.nextPrompt();
  const h2 = m.pick(0, m.prompt.right);
  assert.equal(h2.dmg, BASE_DMG + 4);

  m.nextPrompt();
  const h3 = m.pick(0, m.prompt.right);
  assert.equal(h3.special, true);
  assert.equal(h3.dmg, SPECIAL_DMG);
  assert.equal(m.fighters[0].specials, 1);
  assert.equal(m.fighters[0].combo, 0);
});

test('TowerDuelMatch: miss locks player and gives opponent counter bonus', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { rng: fixedRng });
  const wrong = (m.prompt.right + 1) % 3;
  const miss = m.pick(1, wrong);
  assert.equal(miss.type, 'miss');
  assert.equal(m.fighters[1].lock, LOCK_SECONDS);
  assert.equal(m.pick(1, m.prompt.right), null);

  const counter = m.pick(0, m.prompt.right);
  assert.equal(counter.type, 'hit');
  assert.equal(counter.counter, true);
  assert.equal(counter.dmg, BASE_DMG + COUNTER_BONUS);
});

test('TowerDuelMatch: both-miss clears prompt and tracks missed linkers', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { rng: fixedRng });
  const wrong = (m.prompt.right + 1) % 3;
  assert.equal(m.pick(0, wrong).type, 'miss');
  const res = m.pick(1, wrong);
  assert.equal(res.type, 'both-miss');
  assert.equal(m.missed.length, 1);
});

test('TowerDuelMatch: best-of-3 KO flow and sudden death timeout', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { rng: fixedRng });
  let ev = null;
  for (let i = 0; i < 650 && !ev; i++) ev = m.tick(0.1);
  assert.deepEqual(ev, { type: 'sudden-death' });

  for (let round = 1; round <= WINS_NEEDED; round++) {
    while (!m.roundOver) {
      const r = m.pick(1, m.prompt.right);
      if (!r.ko) m.nextPrompt();
    }
    if (round < WINS_NEEDED) {
      m.startNextRound();
      assert.equal(m.fighters[0].hp, MAX_HP);
    }
  }
  assert.equal(m.over, true);
  assert.equal(m.winner, 1);
});

test('TowerDuelMatch: solo Rival AI charges telegraph bar and fires after delay', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { names: ['Elif'], rival: 'master', rng: () => 0.2 });
  assert.ok(m.rival);
  assert.equal(m.fighters[1].name, 'Citadel Examiner (Band 9)');
  let res = null;
  for (let i = 0; i < 10 && !res; i++) res = m.stepAI(0.1);
  assert.equal(res, null);
  assert.ok(m.aiProgress > 0.3 && m.aiProgress < 1);
  for (let i = 0; i < 40 && !res; i++) res = m.stepAI(0.1);
  assert.ok(res && res.type === 'hit' && res.attacker === 1);
  assert.equal(m.fighters[0].hp, MAX_HP - BASE_DMG);
});

test('TowerDuelMatch: Quick-Cast Critical Strike rewards fast answers and tracks telemetry', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { names: ['Elif', 'Mert'], rng: fixedRng });
  assert.equal(m.promptAge, 0);
  assert.equal(m.fighters[0].crits, 0);
  assert.equal(m.fighters[0].attempts, 0);
  assert.equal(m.fighters[0].fastest, null);

  m.tick(1.0);
  assert.ok(m.promptAge > 0 && m.promptAge <= 2.2);
  const fast = m.pick(0, m.prompt.right);
  assert.equal(fast.type, 'hit');
  assert.equal(fast.crit, true);
  assert.equal(fast.dmg, BASE_DMG + CRIT_BONUS);
  assert.equal(m.fighters[0].crits, 1);
  assert.equal(m.fighters[0].attempts, 1);
  assert.ok(m.fighters[0].fastest > 0 && m.fighters[0].fastest <= 2.2);

  // Next prompt resets promptAge; answering after 2.2s does not crit
  m.nextPrompt();
  assert.equal(m.promptAge, 0);
  for (let i = 0; i < 25; i++) m.tick(0.1);
  const slow = m.pick(0, m.prompt.right);
  assert.equal(slow.type, 'hit');
  assert.equal(slow.crit, false);
  assert.equal(slow.dmg, BASE_DMG + 4); // combo 2 only, no crit bonus
  assert.equal(m.fighters[0].crits, 1);
  assert.equal(m.fighters[0].attempts, 2);
  assert.ok(m.fighters[0].fastest <= 2.2);

  // Miss increments attempts without setting fastest
  m.nextPrompt();
  const wrong = (m.prompt.right + 1) % 3;
  assert.equal(m.pick(1, wrong).type, 'miss');
  assert.equal(m.fighters[1].attempts, 1);
  assert.equal(m.fighters[1].fastest, null);
});

test('TowerDuelMatch: suddenDeath flag activates on tied timeout and resets on next round', () => {
  const m = new TowerDuelMatch(MOCK_ITEMS, { rng: fixedRng });
  assert.equal(m.suddenDeath, false);

  let ev = null;
  for (let i = 0; i < 650 && !ev; i++) ev = m.tick(0.1);
  assert.deepEqual(ev, { type: 'sudden-death' });
  assert.equal(m.suddenDeath, true);
  assert.equal(m.clock, 15);

  const hit = m.pick(0, m.prompt.right);
  assert.equal(hit.type, 'hit');
  m.nextPrompt();
  let endEv = null;
  for (let i = 0; i < 200 && !endEv; i++) endEv = m.tick(0.1);
  assert.equal(endEv.type, 'timeout');
  assert.equal(endEv.winner, 0);
  assert.equal(m.roundOver, true);
  assert.equal(m.suddenDeath, true);

  m.startNextRound();
  assert.equal(m.round, 2);
  assert.equal(m.suddenDeath, false);
  assert.equal(m.clock, ROUND_SECONDS);
});

