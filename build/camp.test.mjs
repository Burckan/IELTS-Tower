// Tests for Tower Camp: Cohesion Garden, underflow guards, Bridge Forge, Scribe's Desk, Sky Ascent and Mentor Chat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEEDS, SCRIBE_SPARK_COST, WORLD_BOUNDS, CAMP_STARS, stepWalker,
  CampState, BridgeCatchGame, ScribeGame, SkyAscent,
} from '../camp/rules.js';
import { MENTORS, MentorChat, evaluateLinkerSentence } from '../camp/npc.js';

const seeded = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const SAMPLE = [
  { id: 1, c: 1, d: 'easy', k: 'context', q: 'Cities invest in rail. ________, commuters save hours every week.', o: ['Consequently', 'However', 'Although', 'Despite'], g: 'Result adverb: . + Consequently, + Clause', x: 'Shows result.' },
  { id: 2, c: 2, d: 'default', k: 'context', q: '________ the high ticket prices, the theatre remained full.', o: ['Despite', 'Although', 'However', 'Therefore'], g: 'Preposition: Despite + Noun Phrase', x: 'Takes a noun phrase.' },
  { id: 3, c: 2, d: 'default', k: 'context', q: 'Solar power is cleaner. ________, grid storage remains costly.', o: ['However', 'Moreover', 'Therefore', 'For instance'], g: 'Contrast adverb: . + However, + Clause', x: 'Contrasts ideas.' },
  { id: 4, c: 3, d: 'hard', k: 'context', q: '________ funding grew rapidly, rural clinics still lacked staff.', o: ['Although', 'Despite', 'Nevertheless', 'Furthermore'], g: 'Conjunction: Although + Subject + Verb', x: 'Introduces a clause.' },
  { id: 5, c: 1, d: 'easy', k: 'context', q: 'Libraries offer free journals. ________, they host workshops.', o: ['Furthermore', 'Conversely', 'Otherwise', 'Whereas'], g: 'Addition adverb: . + Furthermore, + Clause', x: 'Adds a supporting point.' },
];

test('cohesion garden: empty -> planted -> growing -> ready -> harvested', () => {
  const c = new CampState();
  c.selectSeed(2); // Band 9 Orchid
  const p = c.interactTile(0);
  assert.equal(p.ok, true);
  assert.equal(p.action, 'plant');
  assert.equal(c.tiles[0].stage, 'planted');
  assert.equal(c.interactTile(0).reason, 'growing');

  for (let i = 0; i < 60; i++) c.tick(0.2);
  assert.equal(c.tiles[0].stage, 'ready');

  const before = c.sparks;
  const h = c.interactTile(0);
  assert.equal(h.ok, true);
  assert.equal(h.action, 'harvest');
  assert.equal(c.sparks, before + SEEDS[2].sparks);
  assert.equal(c.tiles[0].stage, 'empty');
});

test('camp economy: repeated spends can never underflow below zero', () => {
  const c = new CampState({ sparks: 3, leaves: 1 });
  assert.equal(c.spendSparks(SCRIBE_SPARK_COST), true);
  assert.equal(c.sparks, 1);
  for (let i = 0; i < 200; i++) {
    assert.equal(c.spendSparks(SCRIBE_SPARK_COST), false);
    assert.ok(c.sparks >= 0);
  }
  assert.equal(c.rest().brewed, true);
  assert.equal(c.leaves, 0);
  assert.equal(c.rest().brewed, false);
  assert.equal(c.leaves, 0);
  for (let i = 0; i < 50; i++) c.spendStamina(25);
  assert.ok(c.stamina >= 0);
});

test('bridge forge: catches right linker stones and clamps lane steering', () => {
  const g = new BridgeCatchGame(SAMPLE, { rounds: 5, rng: seeded(9) });
  assert.equal(g.steer(-10), 0);
  assert.equal(g.steer(10), 2);
  while (!g.over) {
    g.setLane(g.wave.right);
    const res = g.resolve();
    assert.equal(res.ok, true);
    if (!g.over) g.nextWave();
  }
  assert.equal(g.caught, 5);
  assert.equal(g.missed, 0);
});

test('scribe desk: diagnose mismatched linker then inscribe x3', () => {
  const g = new ScribeGame(SAMPLE, { rounds: 3, rng: seeded(4) });
  while (!g.over) {
    const rightIdx = g.task.pair.findIndex(p => p.right);
    const wrongIdx = g.task.pair.findIndex(p => !p.right);
    assert.equal(g.diagnose(rightIdx).ok, false);
    assert.equal(g.diagnose(wrongIdx).ok, true);
    assert.equal(g.inscribe().done, false);
    assert.equal(g.inscribe().done, false);
    const fin = g.inscribe();
    assert.equal(fin.done, true);
    if (!fin.finished) g.nextTask();
  }
  assert.equal(g.over, true);
  assert.ok(g.score > 0);
});

test('sky ascent finale: lifts through thermal rings and reaches Citadel', () => {
  const f = new SkyAscent();
  let reached = false;
  for (let i = 0; i < 300 && !reached; i++) {
    if (f.y > 0.45) f.lift();
    reached = f.step(0.05);
  }
  assert.equal(reached, true);
  assert.equal(f.done, true);
});

test('mentor dialogue: catches IELTS linker traps, comma polish and rewards valid sentences', () => {
  // Classic traps caught before passing
  assert.equal(evaluateLinkerSentence('Despite of the heavy rain, the match continued.', 'Despite').reason, 'trap');
  assert.equal(evaluateLinkerSentence('Although funding grew, but clinics lacked staff.', 'Although').reason, 'trap');
  assert.equal(evaluateLinkerSentence('However, yes', 'However').reason, 'short');

  // Comma polish hint on sentence-initial conjunctive adverb
  const noComma = evaluateLinkerSentence('However many cities still struggle with congestion.', 'However');
  assert.equal(noComma.ok, true);
  assert.ok(noComma.polish);

  const cleanPass = evaluateLinkerSentence('However, many cities still struggle with congestion.', 'However');
  assert.equal(cleanPass.ok, true);
  assert.equal(cleanPass.polish, null);

  // Full MentorChat flow
  const chat = new MentorChat('beatrice', { items: SAMPLE });
  chat.q = SAMPLE[2]; // However
  assert.equal(chat.replyOffline('Although it rained, but we walked.').rewarded, false);
  const res = chat.replyOffline('However, renewable grids still need affordable battery storage.');
  assert.equal(res.rewarded, true);
  assert.equal(chat.completed, 1);

  for (const m of Object.values(MENTORS)) {
    assert.ok(![m.name, m.role, m.greeting].some(t => /[İı]/.test(t)), m.id);
  }
});

test('autopilot reachability: real walker collects all 12 courtyard stars in one run and unlocks Star Collector', () => {
  assert.equal(CAMP_STARS.length, 12);
  const c = new CampState({ sparks: 0 });
  const duskStart = c.nightFactor;
  const pos = { x: 480, y: 458, vx: 0, vy: 0 };
  let bonusTotal = 0;

  for (const star of CAMP_STARS) {
    assert.ok(star.x >= WORLD_BOUNDS.minX && star.x <= WORLD_BOUNDS.maxX, `star ${star.id} x in bounds`);
    assert.ok(star.y >= WORLD_BOUNDS.minY && star.y <= WORLD_BOUNDS.maxY, `star ${star.id} y in bounds`);
    let arrived = false, picked = false;
    for (let tick = 0; tick < 200 && !picked; tick++) {
      arrived = stepWalker(pos, star, 215, 0.05);
      const hit = c.collectStarAt(pos.x, pos.y);
      if (hit) { picked = true; bonusTotal += hit.bonusSparks; }
      if (arrived && !picked) break;
    }
    assert.equal(picked, true, `star ${star.id} must be reachable by the real walker`);
  }

  assert.equal(c.starCount, 12);
  assert.equal(c.starCollector, true);
  assert.equal(bonusTotal, 4);
  assert.equal(c.sparks, 4);
  assert.ok(c.nightFactor > duskStart);
  const saved = c.exportTo();
  assert.equal(saved.stars.length, 12);
  const reloaded = new CampState(saved);
  assert.equal(reloaded.starCollector, true);
});

test('daily quests: tracks 3 daily goals, awards seal once per day, resets next day', () => {
  const c = new CampState({ sparks: 1 }, { today: '2026-12-26' });
  assert.equal(c.questsDone, 0);
  assert.equal(c.recordQuest('harvest').completedAll, false);
  assert.equal(c.recordQuest('harvest').completedAll, false);
  assert.equal(c.recordQuest('chat').completedAll, false);
  const done = c.recordQuest('zone');
  assert.equal(done.completedAll, true);
  assert.equal(c.dailyStreak, 1);
  assert.equal(c.sparks, 4);
  assert.equal(c.recordQuest('zone').completedAll, false);

  const nextDay = new CampState(c.exportTo(), { today: '2026-12-27' });
  assert.equal(nextDay.questsDone, 0);
  assert.equal(nextDay.dailyStreak, 1);
});

