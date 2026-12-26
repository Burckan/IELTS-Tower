// node --test build/duel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TowerDuelMatch, MAX_HP, BASE_DMG, SPECIAL_DMG, COUNTER_BONUS, LOCK_SECONDS, WINS_NEEDED,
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
