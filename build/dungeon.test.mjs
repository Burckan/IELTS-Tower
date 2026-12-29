// Tests for the Tower Cohesion Labyrinth: difficulty, map, turn-based combat, bosses, relics, rooms and save slots.
//   node --test build/dungeon.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DIFFICULTIES, DIFF_KEY, getDifficulty, readDifficulty, saveDifficulty,
  RELICS, ACTS, ENEMIES, ROOM_TYPES, MAP_ROWS, generateTowerMap, TowerDungeonRun, fillGap, maskLinker,
  STRIKE_DMG, SPELL_DMG, CRIT_MULT, VULNERABLE_MULT, GUARD_SHIELD, GUARD_REFLECT, PARRY_SHARE, TONIC_HEAL,
  INTERRUPT_SHATTER, SKIP_RELIC_GOLD, TEMPER_POWER,
} from '../camp/dungeon-rules.js';
import {
  SLOT_COUNT, listSlots, hasAnySave, saveToSlot, loadFromSlot, deleteSlot, saveAuto, loadAuto, clearAuto,
} from '../camp/slots.js';
import { COHESION_MASTERCLASS } from '../camp/content-extra.js';

const seeded = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const calm = () => 0.99; // never a chance critical
const lucky = () => 0; // always one
const ITEMS = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  k: 'context',
  q: `Urban investment grew rapidly in region ${i}. ________, rural schools needed extra support.`,
  o: ['However', 'Therefore', 'Furthermore', 'Similarly'],
  g: 'Contrast adverb: . + However, + Clause',
  x: 'Contrasts two ideas.',
}));

const newRun = (opts = {}) => new TowerDungeonRun(ITEMS, { difficulty: 'medium', rng: calm, ...opts });
const fight = (enemyId, { relics = [], ...opts } = {}) => {
  const run = newRun(opts);
  run.relics.push(...relics);
  run.startBattle(enemyId);
  return run;
};
const act = (run, action, right = true, more = {}) => {
  const ch = run.buildChallenge(action);
  return run.resolvePlayerTurn({ action, right, item: ch.item, ...more });
};
// Puts a chosen enemy move on the table, so a test does not depend on the order of the moves.
const force = (run, move) => {
  Object.assign(run.battle.enemy.intent, { kind: 'attack', name: 'Test Blow', hits: 1, shield: 0, status: null, charge: 0, interruptible: false }, move);
  run._syncIntent();
};
const toPhaseTwo = run => {
  const { enemy } = run.battle;
  enemy.hp = Math.floor(enemy.maxHp / 2) + 1;
  enemy.shield = 0;
  return act(run, 'strike');
};

class FakeStorage {
  constructor() { this.data = new Map(); this.full = false; }
  getItem(k) { return this.data.has(k) ? this.data.get(k) : null; }
  setItem(k, v) { if (this.full) throw new Error('QuotaExceededError'); this.data.set(k, String(v)); }
  removeItem(k) { this.data.delete(k); }
}
const withStorage = fn => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new FakeStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true, writable: true });
  try { return fn(store); } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
};

// ---------- difficulty ----------
test('difficulty: four tiers hold the agreed numbers and are readable by position and by id', () => {
  assert.deepEqual(DIFFICULTIES.map(d => d.name), ['Easy', 'Medium', 'Hard', 'Extreme']);
  const pick = d => [d.band, d.enemyHp, d.enemyDmg, d.potions, d.maxHp, d.scoreMult, d.hints, d.enrage];
  assert.deepEqual(pick(DIFFICULTIES.easy), ['Band 6.0', 0.75, 0.75, 3, 90, 0.85, true, false]);
  assert.deepEqual(pick(DIFFICULTIES.medium), ['Band 7.0', 1, 1, 2, 80, 1, false, false]);
  assert.deepEqual(pick(DIFFICULTIES.hard), ['Band 8.0', 1.3, 1.3, 2, 75, 1.4, false, false]);
  assert.deepEqual(pick(DIFFICULTIES.extreme), ['Band 9.0', 1.65, 1.65, 1, 68, 2, false, true]);
  assert.equal(getDifficulty('hard'), DIFFICULTIES[2]);
  assert.equal(getDifficulty(DIFFICULTIES.hard).id, 'hard');
  assert.equal(getDifficulty('nightmare').id, 'medium');
  assert.equal(getDifficulty(null).id, 'medium');
});

test('difficulty: a run scales the player, the foe, its blows, armor and score', () => {
  const seen = DIFFICULTIES.map(d => {
    const run = fight('splice_imp', { difficulty: d.id });
    assert.equal(run.maxHp, d.maxHp);
    assert.equal(run.potions, d.potions);
    assert.equal(run.battle.enemy.maxHp, Math.round(ENEMIES.splice_imp.hp * d.enemyHp));
    assert.equal(run.battle.enemy.intent.dmg, Math.round(8 * d.enemyDmg));
    assert.equal(!!run.buildChallenge('strike').hint, d.hints, `${d.id} cues`);
    const armor = run.battle.enemy.shield;
    act(run, 'strike');
    assert.equal(run.score, Math.round(100 * d.scoreMult));
    return armor;
  });
  assert.deepEqual(seen.slice(0, 2), [0, 0]);
  assert.ok(seen[2] > 0 && seen[3] > seen[2], 'Hard and Extreme foes start armored');
});

test('difficulty: on Hard and Extreme a wrong answer also costs Focus', () => {
  for (const [id, left] of [['medium', 1], ['hard', 0], ['extreme', 0]]) {
    const run = fight('splice_imp', { difficulty: id });
    act(run, 'strike', false);
    assert.equal(run.focus, left, id);
  }
});

test('difficulty: the choice is saved, survives a bad value and works without storage', () => {
  withStorage(store => {
    assert.equal(saveDifficulty('extreme'), 'extreme');
    assert.equal(store.getItem(DIFF_KEY), 'extreme');
    assert.equal(readDifficulty(), 'extreme');
    store.setItem(DIFF_KEY, '???');
    assert.equal(readDifficulty(), 'medium');
    store.full = true;
    assert.equal(saveDifficulty('hard'), 'hard');
  });
  saveDifficulty('easy');
  assert.equal(readDifficulty(), 'easy');
});

// ---------- map ----------
test('map: 12 rows, 2-3 rooms a row, one boss on rows 3, 7 and 11, every room reachable', () => {
  for (let s = 1; s <= 300; s++) {
    const map = generateTowerMap(seeded(s));
    const node = id => map.nodes.find(n => n.id === id);
    assert.equal(map.rows.length, MAP_ROWS);
    assert.equal(new Set(map.nodes.map(n => n.id)).size, map.nodes.length);
    map.rows.forEach((ids, row) => {
      const nodes = ids.map(node);
      const info = ACTS[Math.floor(row / 4)];
      if (row % 4 === 3) {
        assert.deepEqual(nodes.map(n => [n.type, n.enemyId]), [['boss', info.boss]]);
      } else {
        assert.ok(ids.length === 2 || ids.length === 3);
        assert.ok(nodes.every(n => n.type !== 'boss'));
      }
      for (const n of nodes) {
        assert.equal(n.row, row);
        assert.equal(n.act, info.id);
        assert.ok(ROOM_TYPES.includes(n.type));
        assert.equal(!!n.enemyId, ['combat', 'elite', 'boss'].includes(n.type));
        if (n.enemyId) assert.equal(ENEMIES[n.enemyId].act, info.id);
        assert.ok(n.next.every(id => node(id).row === row + 1));
        if (row < MAP_ROWS - 1) assert.ok(n.next.length >= (map.rows[row + 1].length > 1 ? 2 : 1), 'a real choice');
      }
      if (row > 0) {
        const reached = new Set(map.rows[row - 1].flatMap(id => node(id).next));
        assert.deepEqual([...reached].sort(), [...ids].sort(), `seed ${s} row ${row} has an orphan room`);
      }
    });
    for (const type of ROOM_TYPES) assert.ok(map.nodes.some(n => n.type === type), `seed ${s} lacks ${type}`);
  }
});

test('map: rooms open one row at a time and only along the paths', () => {
  const run = new TowerDungeonRun(ITEMS, { difficulty: 'easy', seed: 4 });
  assert.deepEqual(run.availableNodes().map(n => n.id), run.map.rows[0]);
  assert.equal(run.enterNode(run.map.rows[3][0]).ok, false);
  const first = run.availableNodes()[0];
  assert.equal(run.enterNode(first.id).state, 'battle');
  assert.deepEqual(run.availableNodes(), [], 'no leaving a fight through the map');
  assert.equal(run.leaveRoom().ok, false);
  run.battle.enemy.hp = 1;
  assert.equal(act(run, 'strike').victory, true);
  run.pickRelic(null);
  assert.deepEqual(run.availableNodes().map(n => n.id), first.next);
});

// ---------- content ----------
test('roster: 9 enemies and 3 bosses in 3 acts, 18 relics, clean English copy', () => {
  assert.equal(ACTS.length, 3);
  assert.equal(ENEMIES.filter(e => e.tier === 'boss').length, 3);
  assert.equal(ENEMIES.filter(e => e.tier !== 'boss').length, 9);
  for (const info of ACTS) {
    for (const id of [...info.enemies, info.elite, info.boss]) assert.equal(ENEMIES[id].act, info.id);
    assert.equal(ENEMIES[info.elite].tier, 'elite');
    assert.ok(ENEMIES[info.boss].phase2.ultimate.dmg > 0);
  }
  assert.deepEqual(ACTS.map(a => ENEMIES[a.boss].phase2.ultimate.name), ['Run-On Collapse', 'Arcane Severance', 'Band 9 Rubric Tempest']);
  assert.equal(RELICS.length, 18);
  assert.equal(new Set(RELICS.map(r => r.id)).size, 18);
  assert.ok(RELICS.every(r => r.name && r.icon && r.desc && r.price > 0));
  for (const file of ['dungeon-rules.js', 'slots.js']) {
    const text = fs.readFileSync(new URL(`../camp/${file}`, import.meta.url), 'utf8');
    assert.ok(!/[\u0130\u0131]/.test(text), `${file}: Turkish i`);
    assert.ok(!/https?:\/\/|speechSynthesis|\bdocument\b|\bwindow\b/.test(text), `${file}: stays pure`);
  }
});

test('challenges: strike asks a linker, guard sets a trap, skill asks a masterclass drill', () => {
  const run = fight('gargoyle', { rng: seeded(9) });
  const strike = run.buildChallenge('strike');
  assert.equal(strike.kind, 'linker');
  assert.equal(strike.options.length, 3);
  assert.equal(strike.options[strike.right], 'However');
  assert.match(strike.after.sentence, /\. However, rural schools/);

  const guard = run.buildChallenge('guard');
  assert.equal(guard.kind, 'trap');
  assert.ok(guard.item.o.slice(1).includes(guard.trap), 'the trap is a wrong linker');
  assert.ok(!guard.options.includes(guard.trap), 'and is not offered as a repair');
  assert.ok(guard.lead.includes(guard.trap));

  const skill = run.buildChallenge('skill');
  const source = COHESION_MASTERCLASS.find(m => m.id === skill.itemId);
  assert.equal(skill.kind, 'spell');
  assert.equal(skill.options[skill.right], source.drill.options[source.drill.right]);
  assert.equal(skill.band6, source.band6);
  assert.equal(skill.after.band9, source.band9);
  assert.equal(run.buildChallenge('dance'), null);
});

test('challenges: an open question cannot be swapped, and the right option moves around', () => {
  const run = fight('gargoyle', { rng: seeded(3) });
  const first = run.buildChallenge('strike');
  run.buildChallenge('guard');
  assert.equal(run.buildChallenge('strike'), first);
  const loose = newRun({ rng: seeded(3) });
  const spots = Array.from({ length: 60 }, () => loose.buildChallenge('strike').right);
  for (const spot of [0, 1, 2]) assert.ok(spots.filter(x => x === spot).length >= 8, `position ${spot}`);
});

test('challenges: cues on Easy never show the answer', () => {
  assert.equal(maskLinker('Contrast adverb: . + However, + Clause', 'However'), 'Contrast adverb: . + …, + Clause');
  assert.equal(maskLinker('Restrictive adverb: Rarely + Aux + S + V', 'Rarely does'), 'Restrictive adverb: … + Aux + S + V');
  const run = newRun({ difficulty: 'easy', rng: seeded(8) });
  for (let i = 0; i < 80; i++) {
    for (const action of ['strike', 'guard', 'skill']) {
      const ch = run.buildChallenge(action);
      assert.ok(ch.hint);
      const words = t => ` ${t.toLowerCase().replace(/[^a-z]+/g, ' ').trim()} `;
      assert.ok(!words(ch.hint).includes(words(ch.options[ch.right])), ch.hint);
    }
  }
  assert.equal(fillGap('It helps ________ it cannot replace a teacher.', '; nevertheless,'), 'It helps; nevertheless, it cannot replace a teacher.');
});

test('challenges: every masterclass drill plays, and either bank alone is enough', () => {
  const drillsOnly = new TowerDungeonRun([], { rng: seeded(2) });
  const ids = new Set(Array.from({ length: COHESION_MASTERCLASS.length }, () => drillsOnly.buildChallenge('skill').itemId));
  assert.equal(ids.size, COHESION_MASTERCLASS.length, 'no drill repeats before all have been asked');
  assert.equal(drillsOnly.buildChallenge('strike').options.length, 3);
  assert.ok(drillsOnly.buildChallenge('guard').trap);
  const linkersOnly = new TowerDungeonRun(ITEMS, [], { rng: calm });
  assert.equal(linkersOnly.buildChallenge('skill').options.length, 3);
  assert.equal(new TowerDungeonRun([], [], { rng: calm }).buildChallenge('strike'), null);
});

// ---------- combat ----------
test('strike: right hits and earns Focus, wrong only glances and is kept for review', () => {
  const run = fight('gargoyle');
  const hp = run.battle.enemy.hp;
  const hit = act(run, 'strike');
  assert.equal(hit.damage, STRIKE_DMG);
  assert.equal(run.battle.enemy.hp, hp - STRIKE_DMG);
  assert.equal(run.focus, 2);
  assert.equal(hit.enemyAction.kind, 'attack');
  assert.equal(run.hp, 80 - 12, 'the Stone Talon that was announced');

  const missedId = run.buildChallenge('strike').itemId;
  const miss = act(run, 'strike', false);
  assert.ok(miss.damage > 0 && miss.damage < STRIKE_DMG / 2);
  assert.equal(run.focus, 2);
  assert.equal(run.streak, 0);
  assert.deepEqual(run.missed.map(m => [m.id, m.linker]), [[missedId, 'However']]);
  assert.equal(run.accuracy, 50);
  assert.ok(run.decks.linker.slice(0, 5).includes(String(missedId)), 'a missed question returns soon');
});

test('strike: a critical blow needs luck, and speed raises the chance', () => {
  assert.equal(act(fight('gargoyle', { rng: lucky }), 'strike').damage, STRIKE_DMG * CRIT_MULT);
  const middling = () => 0.15;
  assert.equal(act(fight('gargoyle', { rng: middling }), 'strike').crit, false);
  assert.equal(act(fight('gargoyle', { rng: middling }), 'strike', true, { fast: true }).crit, true);
});

test('guard: shield soaks the blow, half of what it blocks goes back, a fast parry weakens', () => {
  const run = fight('gargoyle');
  force(run, { base: 10 });
  const hp = run.battle.enemy.hp;
  const res = act(run, 'guard');
  assert.equal(res.shield, GUARD_SHIELD);
  assert.deepEqual([res.enemyAction.dmg, res.enemyAction.blocked, res.enemyAction.hpLost], [10, 10, 0]);
  assert.equal(run.hp, run.maxHp);
  assert.equal(res.reflected, GUARD_REFLECT + 10 * PARRY_SHARE);
  assert.equal(run.battle.enemy.hp, hp - res.reflected);
  assert.equal(run.shield, Math.floor((GUARD_SHIELD - 10) / 2), 'what is left fades by half');

  const quick = fight('gargoyle');
  force(quick, { base: 20 });
  assert.equal(act(quick, 'guard', true, { fast: true }).enemyAction.dmg, 15);
  assert.equal(quick.battle.enemy.statuses.weak, 0, 'weak is used up by the blow');

  const wrong = fight('gargoyle');
  force(wrong, { base: 10 });
  const open = act(wrong, 'guard', false);
  assert.ok(open.shield < GUARD_SHIELD / 2);
  assert.equal(open.reflected, 0);
  assert.ok(wrong.hp < wrong.maxHp);
});

test('skill: costs Focus, always lands as a Band 9 critical, leaves Vulnerable and Burn', () => {
  const run = fight('gargoyle');
  assert.equal(run.canCast, false);
  assert.deepEqual(run.resolvePlayerTurn({ action: 'skill', right: true }), { ok: false, reason: 'focus', need: 2 });
  act(run, 'strike');
  force(run, { base: 1 });
  const res = act(run, 'skill');
  assert.equal(res.crit, true);
  assert.equal(res.damage, SPELL_DMG * CRIT_MULT);
  assert.equal(run.focus, 0);
  assert.equal(run.battle.enemy.statuses.vulnerable, 2);
  assert.equal(res.burn.enemy, 4);
  assert.equal(run.battle.enemy.statuses.burn, 2, 'burn halves');
  assert.equal(act(run, 'strike').damage, Math.min(Math.round(STRIKE_DMG * VULNERABLE_MULT), 68 - 12 - 30 - 4));

  const fizzle = fight('gargoyle', { relics: ['astrolabe'] });
  const miss = act(fizzle, 'skill', false);
  assert.ok(!miss.crit && miss.damage < STRIKE_DMG);
  assert.equal(fizzle.focus, 0);
  assert.equal(fizzle.battle.enemy.statuses.vulnerable, 0);
});

test('potion: heals at once, is limited, and the enemy does not move', () => {
  const run = fight('gargoyle');
  assert.equal(run.resolvePlayerTurn({ action: 'potion' }).reason, 'full-hp');
  run.hp = 20;
  const intent = run.battle.enemy.intent.text;
  const res = run.resolvePlayerTurn({ action: 'potion' });
  assert.equal(res.heal, TONIC_HEAL);
  assert.equal(res.enemyAction, null);
  assert.equal(run.battle.turn, 1);
  assert.equal(run.battle.enemy.intent.text, intent);
  run.resolvePlayerTurn({ action: 'potion' });
  assert.equal(run.potions, 0);
  assert.equal(run.resolvePlayerTurn({ action: 'potion' }).reason, 'no-tonic');
  assert.equal(run.stats.answered, 0);
});

test('enemy: does what its intent announces, including status effects', () => {
  const run = fight('fragment_shade');
  assert.equal(run.battle.enemy.intent.text, 'Broken Clause 9');
  assert.equal(act(run, 'strike').enemyAction.hpLost, 9);
  assert.equal(run.battle.enemy.intent.text, 'Fade to Dash +8');
  assert.equal(act(run, 'strike').enemyAction.shield, 8);
  assert.equal(run.battle.enemy.shield, 8);

  run.battle.enemy.hp = 40;
  const third = act(run, 'strike');
  assert.equal(third.absorbed, 8, 'its shield takes the blow first');
  assert.deepEqual(third.enemyAction.status, { vulnerable: 1 });
  assert.equal(run.battle.enemy.intent.dmg, Math.round(9 * VULNERABLE_MULT), 'the telegraph counts Vulnerable');
  assert.equal(act(run, 'strike').enemyAction.dmg, Math.round(9 * VULNERABLE_MULT));

  const burnt = fight('gargoyle');
  force(burnt, { base: 1, status: { burn: 4, weak: 1 } });
  const res = act(burnt, 'strike');
  assert.equal(res.burn.player, 4);
  assert.equal(burnt.statuses.burn, 2);
  assert.equal(act(burnt, 'strike').damage, STRIKE_DMG * 0.75, 'weak dulls one blow');
  assert.equal(burnt.statuses.weak, 0);
});

test('defeat: a lethal blow ends the run and nothing can be played after it', () => {
  const run = fight('gargoyle');
  run.hp = 3;
  const res = act(run, 'strike');
  assert.equal(res.defeat, true);
  assert.equal(run.state, 'defeat');
  assert.equal(run.hp, 0);
  assert.equal(run.resolvePlayerTurn({ action: 'strike', right: true }).ok, false);
  assert.deepEqual(run.availableNodes(), []);
});

// ---------- bosses ----------
test('bosses: half HP starts phase 2 with a barrier and a telegraphed ultimate', () => {
  for (const info of ACTS) {
    const run = fight(info.boss);
    const { enemy } = run.battle;
    enemy.hp = Math.floor(enemy.maxHp / 2) + STRIKE_DMG + 1;
    act(run, 'strike');
    assert.equal(enemy.phase, 1, 'just above half');
    const focus = run.focus;
    const res = act(run, 'strike');
    const def = ENEMIES[info.boss].phase2;
    assert.equal(enemy.phase, 2);
    assert.equal(enemy.enraged, true);
    assert.equal(res.phaseShift.name, def.barrierName);
    assert.equal(res.enemyAction.kind, 'phase-shift', 'the shift is its whole turn');
    assert.equal(res.enemyAction.hpLost, 0);
    assert.equal(enemy.shield, def.barrier);
    assert.equal(enemy.intent.kind, 'ultimate');
    assert.equal(enemy.intent.interruptible, true);
    assert.match(enemy.intent.text, new RegExp(`^${def.ultimate.name.toUpperCase()} ${def.ultimate.dmg} next turn`));
    assert.equal(run.focus, Math.min(3, focus + 2), 'one from the strike, one from the Tower');
  }
  const elite = fight('gargoyle');
  elite.battle.enemy.hp = 20;
  assert.equal(act(elite, 'strike').phaseShift, null, 'only bosses have a second phase');
});

test('bosses: a Band 9 Spell breaks the ultimate, and there is always time for it', () => {
  const run = fight('crypt_warden');
  run.focus = 0;
  run.battle.enemy.hp = 60;
  force(run, { base: 1 });
  run.battle.enemy.statuses.burn = 6; // phase 2 begins without a strike, so with the least Focus possible
  act(run, 'guard');
  assert.equal(run.battle.enemy.phase, 2);
  assert.equal(run.focus, 1);
  assert.equal(act(run, 'strike').enemyAction.kind, 'charge');
  assert.equal(run.canCast, true);
  const hp = run.hp;
  const res = act(run, 'skill');
  assert.equal(res.interrupted.name, 'Run-On Collapse');
  assert.equal(res.interrupted.shatter, INTERRUPT_SHATTER);
  assert.equal(res.enemyAction.kind, 'stagger');
  assert.equal(run.hp, hp);
  assert.notEqual(run.battle.enemy.intent.kind, 'ultimate');
  assert.equal(run.stats.interrupts, 1);
});

test('bosses: an unbroken ultimate lands after one charging turn, and comes back later', () => {
  const run = fight('sentinel_boss');
  toPhaseTwo(run);
  const { enemy } = run.battle;
  const announced = enemy.intent.dmg;
  assert.equal(act(run, 'guard').enemyAction.kind, 'charge');
  const wrong = act(run, 'skill', false);
  assert.equal(wrong.interrupted, null, 'a wrong spell breaks nothing');
  assert.equal(wrong.enemyAction.kind, 'ultimate');
  assert.equal(wrong.enemyAction.dmg, announced);
  run.hp = run.maxHp;
  let turns = 0;
  while (enemy.intent.kind !== 'ultimate') { enemy.hp = enemy.maxHp; run.hp = run.maxHp; act(run, 'guard', false); turns += 1; }
  assert.equal(turns, ENEMIES.sentinel_boss.phase2.moves.length);
});

test('bosses: Extreme bosses are enraged from the start and recharge a turn sooner', () => {
  const run = fight('sentinel_boss', { difficulty: 'extreme' });
  assert.equal(run.battle.enemy.enraged, true);
  assert.equal(fight('sentinel_boss').battle.enemy.enraged, false);
  toPhaseTwo(run);
  const { enemy } = run.battle;
  run.focus = 3;
  act(run, 'skill');
  let turns = 0;
  while (enemy.intent.kind !== 'ultimate') { enemy.hp = enemy.maxHp; run.hp = run.maxHp; act(run, 'guard', false); turns += 1; }
  assert.equal(turns, ENEMIES.sentinel_boss.phase2.moves.length - 1);
});

// ---------- relics ----------
test('relics: Kettle Ember, Citadel Ward and Gilded Bookmark', () => {
  const ember = fight('splice_imp', { relics: ['hearth'] });
  ember.hp = 50;
  ember.battle.enemy.hp = 1;
  assert.equal(act(ember, 'strike').reward.heal, 8);
  assert.equal(ember.hp, 58);

  const ward = fight('gargoyle', { relics: ['ward_stone'] });
  assert.equal(ward.shield, 12);
  assert.equal(act(ward, 'strike').enemyAction.blocked, 12);
  assert.equal(ward.hp, ward.maxHp);

  const saved = fight('gargoyle', { relics: ['phoenix_bookmark'] });
  saved.hp = 5;
  const res = act(saved, 'strike');
  assert.equal(res.survived, true);
  assert.equal(res.defeat, false);
  assert.equal(saved.hp, 10);
  saved.hp = 1;
  assert.equal(act(saved, 'strike').defeat, true, 'only once per run');
});

test('relics: battle-start, strike and spell hooks', () => {
  assert.equal(fight('gargoyle', { relics: ['astrolabe'] }).focus, 2);
  const crest = fight('gargoyle', { relics: ['cloak_crest', 'ward_stone', 'astrolabe'] });
  assert.deepEqual([crest.shield, crest.focus], [18, 3]);

  const borderline = () => 0.4;
  assert.equal(act(fight('gargoyle', { rng: borderline }), 'strike', true, { fast: true }).crit, false);
  assert.equal(act(fight('gargoyle', { rng: borderline, relics: ['red_pen'] }), 'strike', true, { fast: true }).crit, true);
  assert.equal(act(fight('gargoyle', { rng: borderline, relics: ['red_pen'] }), 'strike').crit, false, 'only fast answers');

  const folio = act(fight('gargoyle', { relics: ['parchment'] }), 'strike');
  assert.equal(folio.burn.enemy, 4);

  const quill = fight('arch_examiner', { relics: ['quill_gold'] });
  assert.deepEqual([0, 1, 2].map(() => { quill.battle.enemy.shield = 0; return act(quill, 'strike').damage; }), [12, 16, 20]);
  act(quill, 'strike', false);
  quill.battle.enemy.shield = 0;
  quill.statuses.weak = 0;
  assert.equal(act(quill, 'strike').damage, 12, 'a wrong answer breaks the row');

  const spell = relics => { const run = fight('arch_examiner', { relics: ['astrolabe', ...relics] }); return act(run, 'skill').damage; };
  assert.equal(spell([]), 30);
  assert.equal(spell(['semicolon']), 42);
  assert.equal(spell(['sovereign_halo']), 36);
  assert.equal(fight('gargoyle', { relics: ['crystal_ink'] }).canCast, true, 'a spell for 1 Focus');

  const scroll = fight('arch_examiner', { relics: ['scroll_case', 'astrolabe'] });
  act(scroll, 'skill');
  assert.equal(scroll.battle.enemy.statuses.vulnerable, 3);
});

test('relics: guard, tonic, bell, gold, score and maximum HP', () => {
  const book = fight('gargoyle', { relics: ['bram_compass'] });
  force(book, { base: 10 });
  const guard = act(book, 'guard');
  assert.equal(guard.shield, GUARD_SHIELD + 6);
  assert.equal(guard.reflected, GUARD_REFLECT + 6 + 5);

  const lantern = fight('gargoyle', { relics: ['lantern_relic'] });
  lantern.hp = 40;
  assert.equal(act(lantern, 'guard').heal, 8);
  assert.equal(act(lantern, 'guard').heal, 0, 'the first Guard only');

  const flask = fight('gargoyle', { relics: ['tonic_flask'] });
  flask.hp = 10;
  assert.equal(flask.resolvePlayerTurn({ action: 'potion' }).heal, TONIC_HEAL + 14);

  const bell = fight('arch_examiner', { relics: ['bell_spire'] });
  toPhaseTwo(bell);
  bell.focus = 3;
  assert.equal(act(bell, 'skill').interrupted.shatter, INTERRUPT_SHATTER + 20);

  const win = relics => { const run = fight('splice_imp', { relics }); run.battle.enemy.hp = 1; const { reward } = act(run, 'strike'); return { reward, score: run.score }; };
  const plain = win([]);
  assert.equal(win(['coin_seal']).reward.gold, Math.round(plain.reward.gold * 1.35));
  assert.equal(win(['sovereign_halo']).score, Math.round(100 * 1.25) + Math.round(150 * 1.25));

  const crown = newRun();
  crown.state = 'draft';
  crown.room = { type: 'draft', relicChoices: ['diadem'] };
  crown.pickRelic('diadem');
  assert.deepEqual([crown.maxHp, crown.hp], [98, 98]);
});

// ---------- rooms ----------
test('rooms: a victory opens a draft of three new relics, or gold', () => {
  const run = fight('splice_imp', { relics: ['hearth'] });
  run.battle.enemy.hp = 1;
  const { reward } = act(run, 'strike');
  assert.equal(run.state, 'draft');
  assert.equal(reward.relics.length, 3);
  assert.ok(!reward.relics.some(r => r.id === 'hearth'), 'never one you own');
  assert.equal(run.pickRelic('not_a_relic').ok, false);
  assert.equal(run.pickRelic(reward.relics[1].id).relic, reward.relics[1]);
  assert.ok(run.has(reward.relics[1].id));
  assert.equal(run.state, 'map');
  assert.equal(run.pickRelic(reward.relics[0].id).ok, false, 'one per draft');

  const greedy = fight('splice_imp', { difficulty: 'extreme', relics: ['coin_seal'] });
  greedy.battle.enemy.hp = 1;
  act(greedy, 'strike');
  const { gold } = greedy;
  assert.equal(greedy.leaveRoom().gold, SKIP_RELIC_GOLD);
  assert.equal(greedy.gold, gold + SKIP_RELIC_GOLD);
});

test('rooms: hearth, scribe merchant and reliquary', () => {
  const run = newRun();
  run._openRoom('campfire');
  run.hp = 20;
  assert.equal(run.useCampfire('nap').ok, false);
  assert.equal(run.useCampfire('rest').heal, 28);
  assert.equal(run.useCampfire('temper').reason, 'used');
  assert.equal(run.leaveRoom().ok, true);
  assert.equal(run.state, 'map');

  run._openRoom('campfire');
  run.useCampfire('temper');
  run.leaveRoom();
  assert.equal(run.strikePower, TEMPER_POWER);

  run._openRoom('merchant');
  run.gold = 95;
  const { stock } = run.room;
  const tonic = stock.findIndex(o => o.kind === 'tonic');
  const temper = stock.findIndex(o => o.kind === 'temper');
  assert.equal(stock.filter(o => o.kind === 'relic').length, 2);
  assert.equal(run.buyMerchant(tonic).gold, 65);
  assert.equal(run.potions, 3);
  assert.equal(run.buyMerchant(tonic).reason, 'sold');
  assert.equal(run.buyMerchant(temper).gold, 10);
  assert.equal(run.strikePower, TEMPER_POWER * 2);
  assert.equal(run.buyMerchant(0).reason, 'gold');
  assert.equal(run.gold, 10);
  assert.equal(run.buyMerchant(99).reason, 'no-offer');
  run.gold = 500;
  run.buyMerchant(0);
  assert.ok(run.has(stock[0].id));
  run.leaveRoom();

  run._openRoom('treasure');
  const [found] = run.relicChoices;
  assert.equal(run.pickRelic(found.id).ok, true);
  assert.equal(run.state, 'map');
});

// ---------- whole runs ----------
const playThrough = (run, { onTurn = r => r } = {}) => {
  for (let guard = 0; !run.over; guard++) {
    assert.ok(guard < 600, 'the run must end');
    if (run.state === 'map') run.enterNode(run.availableNodes()[0].id);
    else if (run.state === 'draft' || run.state === 'treasure') run.pickRelic(run.relicChoices[0]?.id ?? null);
    else if (run.state === 'campfire') { run.useCampfire('rest'); run.leaveRoom(); }
    else if (run.state === 'merchant') { run.buyMerchant(0); run.leaveRoom(); }
    else act(run, run.canCast ? 'skill' : 'strike');
    run = onTurn(run);
  }
  return run;
};

test('a perfect scholar clears all 12 floors and 3 bosses', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const run = playThrough(new TowerDungeonRun(ITEMS, { difficulty: 'easy', seed }));
    assert.equal(run.state, 'victory', `seed ${seed}`);
    assert.equal(run.path.length, MAP_ROWS);
    assert.equal(run.stats.floors, MAP_ROWS);
    assert.equal(run.stats.bosses, 3);
    assert.equal(run.accuracy, 100);
    assert.deepEqual(run.missed, []);
  }
});

test('save: a run rebuilt from its save on every single step plays out exactly the same', () => {
  for (const difficulty of ['easy', 'extreme']) {
    const straight = playThrough(new TowerDungeonRun(ITEMS, { difficulty, seed: 77 }));
    const reloaded = playThrough(new TowerDungeonRun(ITEMS, { difficulty, seed: 77 }), {
      onTurn: run => TowerDungeonRun.fromJSON(JSON.parse(JSON.stringify(run)), ITEMS, COHESION_MASTERCLASS),
    });
    assert.deepEqual(reloaded.toJSON(), straight.toJSON());
  }
});

test('save: a boss fight in phase 2 comes back with its open question, relics and statuses', () => {
  const run = fight('crypt_warden', { rng: undefined, seed: 5, relics: ['phoenix_bookmark', 'ward_stone'] });
  toPhaseTwo(run);
  act(run, 'strike', false);
  run.phoenixUsed = true;
  const open = run.buildChallenge('guard');
  const data = run.toJSON();
  assert.ok(!JSON.stringify(data).includes('"item"'), 'the question bank is not copied into the save');
  assert.deepEqual([data.act, data.floor, data.difficulty], [1, 1, 'medium']);

  const back = TowerDungeonRun.fromJSON(data, ITEMS, COHESION_MASTERCLASS);
  assert.deepEqual(back.toJSON(), data);
  assert.equal(back.battle.enemy.phase, 2);
  assert.deepEqual(back.relics, ['phoenix_bookmark', 'ward_stone']);
  assert.equal(back.phoenixUsed, true);
  assert.deepEqual(back.buildChallenge('guard'), open);
  back.battle.enemy.hp = 1;
  assert.notEqual(data.battle.enemy.hp, 1, 'the save is a copy');
});

test('save: unusable data gives null instead of a broken run', () => {
  const good = newRun().toJSON();
  for (const bad of [null, undefined, 'x', {}, { ...good, v: 9 }, { ...good, map: null }, { ...good, state: 'battle' }, { ...good, state: 'merchant' }, { ...good, state: '?' }]) {
    assert.equal(TowerDungeonRun.fromJSON(bad, ITEMS), null);
  }
  const odd = TowerDungeonRun.fromJSON({ ...good, hp: 9999, gold: -5, relics: ['hearth', 'made_up'] }, ITEMS);
  assert.deepEqual([odd.hp, odd.gold, odd.relics], [odd.maxHp, 0, ['hearth']]);
});

// ---------- memory card ----------
const slotChecks = () => {
  clearAuto();
  for (let i = 0; i < SLOT_COUNT; i++) deleteSlot(i);
  assert.equal(SLOT_COUNT, 3);
  assert.equal(hasAnySave(), false);
  assert.deepEqual(listSlots(), [0, 1, 2].map(index => ({ index, label: `Slot ${index + 1}`, empty: true })));

  const run = fight('gargoyle', { difficulty: 'hard', relics: ['hearth', 'diadem'] });
  act(run, 'strike');
  const payload = run.toJSON();
  assert.equal(saveToSlot(1, payload), true);
  const [one, two, three] = listSlots();
  assert.ok(one.empty && three.empty);
  assert.deepEqual([two.empty, two.difficulty, two.act, two.floor, two.hp, two.maxHp, two.gold, two.relics], [false, 'hard', 1, 1, run.hp, 75, 40, 2]);
  assert.ok(Math.abs(Date.now() - two.savedAt) < 5000);
  assert.deepEqual(loadFromSlot(1), payload);
  assert.equal(TowerDungeonRun.fromJSON(loadFromSlot(1), ITEMS).battle.enemy.id, 'gargoyle');
  assert.equal(hasAnySave(), true);

  payload.gold = 999;
  assert.equal(loadFromSlot(1).gold, 40, 'a later change does not leak into the card');
  saveToSlot(1, payload);
  assert.equal(loadFromSlot(1).gold, 999, 'saving again overwrites');

  assert.equal(deleteSlot(1), true);
  assert.equal(loadFromSlot(1), null);
  assert.equal(hasAnySave(), false);

  assert.equal(saveAuto(payload), true);
  assert.equal(hasAnySave(), true, 'Continue works from the auto-save alone');
  assert.deepEqual(loadAuto(), payload);
  assert.ok(listSlots().every(s => s.empty), 'the auto-save takes no slot');
  clearAuto();
  assert.equal(loadAuto(), null);

  for (const bad of [-1, 3, 1.5, '1', null]) {
    assert.equal(saveToSlot(bad, payload), false);
    assert.equal(loadFromSlot(bad), null);
    assert.equal(deleteSlot(bad), false);
  }
  assert.equal(saveToSlot(0, null), false);
};

test('slots: save, list, load, overwrite, delete and auto-save in browser storage', () => withStorage(slotChecks));
test('slots: the same works in Node, without any storage', slotChecks);

test('slots: a damaged card reads as empty, and a refused save says so but lasts the session', () => {
  withStorage(store => {
    saveToSlot(0, newRun().toJSON());
    const [key] = [...store.data.keys()];
    store.setItem(key, '{"v":1,"payl');
    assert.equal(loadFromSlot(0), null);
    assert.equal(listSlots()[0].empty, true);

    store.full = true;
    assert.equal(saveToSlot(2, { gold: 7 }), false);
    assert.deepEqual(loadFromSlot(2), { gold: 7 });
    store.full = false;
    assert.equal(saveToSlot(2, { gold: 8 }), true);
    assert.deepEqual(loadFromSlot(2), { gold: 8 });
    deleteSlot(2);
    deleteSlot(0);
  });
  assert.equal(hasAnySave(), false);
});
