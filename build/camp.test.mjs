// Tests for Tower Camp: Cohesion Garden, underflow guards, Bridge Forge, Scribe's Desk, Sky Ascent and Mentor Chat.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEEDS, SCRIBE_SPARK_COST, WORLD_BOUNDS, CAMP_STARS, GALLERY_FRAMES, unlockedGallery, stepWalker,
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

test('bridge forge: tracks combo streak, bestStreak and awards 2x Golden Band-9 rune stone bonus every 4th wave', () => {
  const g = new BridgeCatchGame(SAMPLE, { rounds: 5, rng: seeded(11) });
  assert.equal(g.streak, 0);
  assert.equal(g.bestStreak, 0);
  assert.equal(g.wave.golden, false);

  // Wave 1 (normal) -> streak 1, 100 pts
  g.setLane(g.wave.right);
  const r1 = g.resolve();
  assert.equal(r1.ok, true);
  assert.equal(r1.golden, false);
  assert.equal(r1.value, 1);
  assert.equal(r1.points, 100);
  assert.equal(g.streak, 1);
  assert.equal(g.bestStreak, 1);

  // Wave 2 (normal) -> streak 2, 125 pts
  g.nextWave();
  assert.equal(g.wave.golden, false);
  g.setLane(g.wave.right);
  const r2 = g.resolve();
  assert.equal(r2.points, 125);
  assert.equal(g.streak, 2);
  assert.equal(g.bestStreak, 2);

  // Wave 3 (miss) -> streak resets to 0, bestStreak stays 2
  g.nextWave();
  assert.equal(g.wave.golden, false);
  g.setLane((g.wave.right + 1) % 3);
  const r3 = g.resolve();
  assert.equal(r3.ok, false);
  assert.equal(r3.value, 0);
  assert.equal(r3.points, 0);
  assert.equal(g.streak, 0);
  assert.equal(g.bestStreak, 2);

  // Wave 4 (Golden Band-9 Rune Stone!) -> worth 2x (200 pts at streak 1)
  g.nextWave();
  assert.equal(g.wave.golden, true);
  assert.equal(g.wave.stones[g.wave.right].golden, true);
  g.setLane(g.wave.right);
  const r4 = g.resolve();
  assert.equal(r4.ok, true);
  assert.equal(r4.golden, true);
  assert.equal(r4.value, 2);
  assert.equal(r4.points, 200);
  assert.equal(g.goldenCaught, 1);
  assert.equal(g.streak, 1);
  assert.equal(g.bestStreak, 2);

  // Wave 5 (normal) -> streak 2, total score 550
  g.nextWave();
  assert.equal(g.wave.golden, false);
  g.setLane(g.wave.right);
  const r5 = g.resolve();
  assert.equal(r5.points, 125);
  assert.equal(g.score, 550);
  assert.equal(g.caught, 4);
  assert.equal(g.missed, 1);

  // Full 4-wave streak hitting Golden Band-9 wave at streak 4 -> (100 + 3*25) * 2 = 350 pts
  const hot = new BridgeCatchGame(SAMPLE, { rounds: 4, rng: seeded(19) });
  let last = null;
  while (!hot.over) {
    hot.setLane(hot.wave.right);
    last = hot.resolve();
    if (!hot.over) hot.nextWave();
  }
  assert.equal(last.golden, true);
  assert.equal(last.value, 2);
  assert.equal(last.points, 350);
  assert.equal(hot.streak, 4);
  assert.equal(hot.bestStreak, 4);
  assert.equal(hot.goldenCaught, 1);
});

test('scribe desk: tracks clean streak and bestStreak across flawless and missed drafts', () => {
  const g = new ScribeGame(SAMPLE, { rounds: 4, rng: seeded(7) });
  assert.equal(g.streak, 0);
  assert.equal(g.bestStreak, 0);

  const completeClean = () => {
    const wrongIdx = g.task.pair.findIndex(p => !p.right);
    const diag = g.diagnose(wrongIdx);
    assert.equal(diag.ok, true);
    assert.equal(diag.clean, true);
    assert.equal(g.inscribe().done, false);
    assert.equal(g.inscribe().done, false);
    const fin = g.inscribe();
    assert.equal(fin.done, true);
    assert.equal(fin.clean, true);
    if (!fin.finished) g.nextTask();
    return fin;
  };

  // Draft 1 clean -> streak 1, bestStreak 1, 150 pts
  const d1 = completeClean();
  assert.equal(d1.points, 150);
  assert.equal(g.streak, 1);
  assert.equal(g.bestStreak, 1);

  // Draft 2 clean -> streak 2, bestStreak 2, 170 pts
  const d2 = completeClean();
  assert.equal(d2.points, 170);
  assert.equal(g.streak, 2);
  assert.equal(g.bestStreak, 2);

  // Draft 3 wrong diagnose resets streak to 0 immediately while preserving bestStreak 2
  const rightIdx = g.task.pair.findIndex(p => p.right);
  const wrongIdx = g.task.pair.findIndex(p => !p.right);
  const miss = g.diagnose(rightIdx);
  assert.equal(miss.ok, false);
  assert.equal(g.streak, 0);
  assert.equal(g.bestStreak, 2);
  assert.equal(g.diagnose(wrongIdx).ok, true);
  g.inscribe(); g.inscribe();
  const d3 = g.inscribe();
  assert.equal(d3.done, true);
  assert.equal(d3.clean, false);
  assert.equal(d3.points, 90);
  assert.equal(g.streak, 0);
  assert.equal(g.bestStreak, 2);
  g.nextTask();

  // Draft 4 clean -> streak 1, bestStreak remains 2, game over
  const d4 = completeClean();
  assert.equal(d4.points, 150);
  assert.equal(g.streak, 1);
  assert.equal(g.bestStreak, 2);
  assert.equal(g.perfect, 3);
  assert.equal(g.over, true);
});

test('citadel gallery: tracks 6 Band 6 -> 9 milestone frames cleanly across empty and milestone saves', () => {
  assert.equal(GALLERY_FRAMES.length, 6);
  const empty = unlockedGallery({});
  assert.equal(empty.length, 6);
  assert.equal(empty.filter(f => f.unlocked).length, 0);
  for (const f of empty) {
    assert.ok(f.id && f.title && f.band && f.subtitle && f.art && f.accent, `frame ${f.id} metadata`);
    assert.equal(typeof f.unlocked, 'boolean');
    assert.ok(![f.title, f.band, f.subtitle].some(t => /[İı]/.test(t)), `clean English UI in ${f.id}`);
  }

  const byId = save => Object.fromEntries(unlockedGallery(save).map(f => [f.id, f.unlocked]));

  // Foundation Arch: unlocks via 2+ sparks, 1+ bridge, or 10+ bridge stones
  assert.equal(byId({ sparks: 1, bridges: 0, bridgeStones: 9 }).foundation, false);
  assert.equal(byId({ sparks: 2 }).foundation, true);
  assert.equal(byId({ sparks: 0, bridges: 1 }).foundation, true);
  assert.equal(byId({ sparks: 0, bridgeStones: 10 }).foundation, true);

  // Scribe's Folio, Star Constellation (6+ stars), Duel Champion, Mentor's Seal, Band 9 Reunion
  assert.equal(byId({ drafts: 1 }).scribe, true);
  assert.equal(byId({ stars: [0, 1, 2, 3, 4] }).constellation, false);
  assert.equal(byId({ stars: [0, 1, 2, 3, 4, 5] }).constellation, true);
  assert.equal(byId({ duelWins: 1 }).duel, true);
  assert.equal(byId({ chats: 2, dailyStreak: 0 }).mentor, false);
  assert.equal(byId({ chats: 3 }).mentor, true);
  assert.equal(byId({ dailyStreak: 1 }).mentor, true);
  assert.equal(byId({ daily: { claimed: true } }).mentor, true);
  assert.equal(byId({ ascent: 99, summited: false }).citadel, false);
  assert.equal(byId({ ascent: 100 }).citadel, true);
  assert.equal(byId({ summited: true }).citadel, true);
});

test('citadel gallery: unlocks milestones consistently from live CampState and exported save', () => {
  const c = new CampState({ sparks: 0 }, { today: '2026-12-26' });
  assert.equal(unlockedGallery(c).filter(f => f.unlocked).length, 0);

  // Collect 6 courtyard stars directly via CampState (Set-backed stars)
  for (let i = 0; i < 6; i++) {
    const s = CAMP_STARS[i];
    assert.ok(c.collectStarAt(s.x, s.y));
  }
  const afterStars = Object.fromEntries(unlockedGallery(c).map(f => [f.id, f.unlocked]));
  assert.equal(afterStars.constellation, true);
  assert.equal(afterStars.scribe, false);
  assert.equal(afterStars.duel, false);
  assert.equal(afterStars.citadel, false);

  // Earn daily seal + reach Citadel summit on CampState
  c.recordQuest('harvest');
  c.recordQuest('harvest');
  c.recordQuest('chat');
  assert.equal(c.recordQuest('zone').completedAll, true);
  c.completeAscent();

  const liveMap = Object.fromEntries(unlockedGallery(c).map(f => [f.id, f.unlocked]));
  assert.equal(liveMap.foundation, true);
  assert.equal(liveMap.constellation, true);
  assert.equal(liveMap.mentor, true);
  assert.equal(liveMap.citadel, true);
  assert.equal(liveMap.scribe, false);
  assert.equal(liveMap.duel, false);

  // Export save + record Scribe draft & Duel win -> all 6 framed
  const fullSave = { ...c.exportTo(), drafts: 1, duelWins: 1 };
  const full = unlockedGallery(fullSave);
  assert.equal(full.filter(f => f.unlocked).length, 6);
});

