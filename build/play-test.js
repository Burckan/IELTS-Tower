// Helpers for trying Tower Run by hand in the browser console (never loaded by the game):
//   await import('./build/play-test.js')   then e.g.  await upto(() => T.phase === 'approach'); await right();
const wait = ms => new Promise(r => setTimeout(r, ms));
const btn = q => document.querySelector('#tower-run ' + q);
window.T = (await import('../run/run.js')).openTowerRun(window.towerHost);
T.hold = true;
const press = async q => { await wait(620); btn(q).click(); };
// Runs the game frame by frame until f() is true.
window.upto = async (f, max = 60) => {
  for (const go of ['continue', 'resume-run']) if (btn(`[data-do=${go}]`)) await press(`[data-do=${go}]`);
  let t = 0;
  while (!f() && t < max) { T.step(1 / 60); t += 1 / 60; if (Math.round(t * 60) % 10 === 0) await wait(0); }
  return `${T.phase} s=${T.me.s.toFixed(1)} after ${t.toFixed(1)}s, hearts ${T.run ? T.run.hearts : '-'}, passed ${T.run ? T.run.passed : '-'}`;
};
window.begin = async () => { await press('.tr-go'); T.hold = true; return T.phase; };
window.right = async () => { await upto(() => T.phase === 'approach'); T.pick(T.gate.right); T.go(); return upto(() => T.phase === 'bridge'); };
window.wrong = async () => { await upto(() => T.phase === 'approach'); T.pick((T.gate.right + 1) % 3); T.go(); return upto(() => T.phase === 'card'); };
window.press = press;
