// Tower of Cohesion — 2-Player IELTS Duel Arena (same keyboard or classroom smartboard).
// Player 1: A / S / D (left touch pad) · Player 2: J / K / L (right touch pad).
import { TowerDuelMatch, RIVALS, WINS_NEEDED } from './duel-rules.js';

const P1_KEYS = { a: 0, s: 1, d: 2 };
const P1_SOLO_KEYS = { a: 0, s: 1, d: 2, 1: 0, 2: 1, 3: 2 };
const P2_KEYS = { j: 0, k: 1, l: 2 };
const CAMP_SAVE_KEY = 'ielts_tower_camp_v1';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let towerDuelBg = null, towerDuelBgReady = false;
function ensureTowerDuelBg() {
  if (towerDuelBg) return;
  towerDuelBg = new Image();
  towerDuelBg.decoding = 'async';
  towerDuelBg.onload = () => { towerDuelBgReady = true; };
  towerDuelBg.src = 'art/reunion-citadel.jpg';
}

let active = null;

export function openTowerDuel(host, opts = null) {
  if (active) return active;
  ensureTowerDuelBg();
  const esc = host.esc;
  const conf = Array.isArray(opts) ? { mode: '2p', names: opts } : (opts || {});
  const autoStart = !!(conf.mode || conf.rival);
  let rival = conf.rival || null;
  let names = conf.names || ['Scholar 1', 'Scholar 2'];
  let match = new TowerDuelMatch(host.items(), { names, rival });
  let isSolo = !!match.rival;
  const backTo = document.activeElement;
  const root = document.createElement('div');
  root.id = 'tower-duel';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'IELTS Duel Arena');
  root.innerHTML = `
    <div class="td-top">
      <div class="td-f is-p1">
        <div class="td-fn"><b data-name="0">${esc(match.fighters[0].name)}</b><span class="td-pips" data-pips="0"></span></div>
        <div class="td-hp"><i data-hp="0"></i></div>
        <div class="td-meta"><span data-combo="0"></span><span class="td-ktag" data-ktag="0">${isSolo ? 'A·S·D / 1·2·3' : 'A · S · D'}</span></div>
      </div>
      <div class="td-clock">
        <span data-round>ROUND 1</span>
        <strong data-clock>60</strong>
        <button type="button" class="td-exit" data-leave>Exit</button>
      </div>
      <div class="td-f is-p2">
        <div class="td-fn"><span class="td-pips" data-pips="1"></span><b data-name="1">${esc(match.fighters[1].name)}</b></div>
        <div class="td-hp"><i data-hp="1"></i></div>
        <div class="td-meta"><span class="td-ktag" data-ktag="1">${isSolo ? 'RIVAL AI' : 'J · K · L'}</span><span data-combo="1"></span></div>
      </div>
    </div>

    <div class="td-stage">
      <canvas width="900" height="310" aria-label="Citadel Bridge Duel Arena"></canvas>
      <div class="td-banner" data-banner>ROUND 1 — FIGHT!</div>
    </div>

    <section class="td-qcard" aria-live="polite">
      <p class="td-sent" data-sent></p>
      <div class="td-opts" data-opts></div>
    </section>

    <div class="td-pads" data-pads></div>
    <div class="td-pick-wrap" ${autoStart ? 'hidden' : ''}>
      <div class="td-card td-picker">
        <h2>IELTS Duel Arena</h2>
        <p style="color:var(--soft);margin:0 0 14px">Challenge a Citadel Rival solo or battle 2-player on one keyboard / smartboard.</p>
        <div class="td-mode-grid">
          ${Object.values(RIVALS).map(r => `<button type="button" class="td-mode-btn" data-start-rival="${r.id}">
            <img src="art/npc-${r.portrait}.jpg" alt="" width="44" height="44">
            <span><b>Solo vs ${esc(r.name)}</b><small>Beat the rival’s casting bar · Keys A/S/D or 1/2/3</small></span>
          </button>`).join('')}
          <button type="button" class="td-mode-btn is-2p" data-start-2p>
            <span class="td-2p-badge">2P</span>
            <span><b>2 Players (Keyboard / Smartboard)</b><small>Scholar 1: A / S / D · Scholar 2: J / K / L · Best of 3</small></span>
          </button>
        </div>
        <div class="td-erow"><button type="button" class="td-alt" data-cancel-pick>Back to Lobby</button></div>
      </div>
    </div>
    <div class="td-end" hidden></div>
  `;

  const $ = q => root.querySelector(q);
  const canvas = $('canvas'), ctx = canvas.getContext('2d'), endWrap = $('.td-end'), pickWrap = $('.td-pick-wrap'), padsWrap = $('[data-pads]');
  document.body.appendChild(root);
  document.body.classList.add('run-open');
  const app = document.getElementById('app-root');
  if (app) app.inert = true;

  function renderPads() {
    padsWrap.innerHTML = `<div class="td-pad is-p1" role="group" aria-label="${esc(match.fighters[0].name)} choices">
        ${['A', 'S', 'D'].map((k, i) => `<button type="button" data-p="0" data-c="${i}"><kbd>${k}</kbd><span></span></button>`).join('')}
      </div>
      ${isSolo ? `<div class="td-ai-box" aria-live="polite">
        <img class="td-ai-face" src="art/npc-${match.rival.portrait}.jpg" alt="" width="48" height="48">
        <div class="td-ai-info">
          <div class="td-ai-head"><b>${esc(match.rival.name)}</b><span data-ai-state>Channeling linker…</span></div>
          <div class="td-ai-meter"><i data-ai-bar></i></div>
        </div>
      </div>` : `<div class="td-pad is-p2" role="group" aria-label="${esc(match.fighters[1].name)} choices">
        ${['J', 'K', 'L'].map((k, i) => `<button type="button" data-p="1" data-c="${i}"><kbd>${k}</kbd><span></span></button>`).join('')}
      </div>`}`;
    padsWrap.querySelectorAll('.td-pad button').forEach(b => b.addEventListener('click', () => handlePick(Number(b.dataset.p), Number(b.dataset.c))));
    $('[data-name="0"]').textContent = match.fighters[0].name;
    $('[data-name="1"]').textContent = match.fighters[1].name;
    $('[data-ktag="0"]').textContent = isSolo ? 'A·S·D / 1·2·3' : 'A · S · D';
    $('[data-ktag="1"]').textContent = isSolo ? 'RIVAL AI' : 'J · K · L';
  }

  function startMode(nextRival) {
    rival = nextRival;
    match = new TowerDuelMatch(host.items(), { names, rival });
    isSolo = !!match.rival;
    lastPrompt = null; lastOptions = [];
    pickWrap.hidden = true;
    renderPads();
    syncHud();
    syncPrompt();
    showBanner('ROUND 1 — FIGHT!', 1.4);
  }
  pickWrap.querySelectorAll('[data-start-rival]').forEach(b => b.addEventListener('click', () => startMode(b.dataset.startRival)));
  pickWrap.querySelector('[data-start-2p]').addEventListener('click', () => startMode(null));
  pickWrap.querySelector('[data-cancel-pick]').addEventListener('click', close);

  const tone = (k, n) => host.tone && host.tone(k, n);
  let done = false, raf = 0, last = 0, time = 0, pauseNext = 0, shake = 0, hitStop = 0, bannerTimer = 1.4;
  let lastPrompt = null, lastOptions = [];
  const anim = [
    { baseX: 230, lunge: 0, hurt: 0, special: 0, cast: 0, castColor: '#4cc9ff', ko: false },
    { baseX: 670, lunge: 0, hurt: 0, special: 0, cast: 0, castColor: '#ff5d73', ko: false },
  ];
  const sparks = [], floats = [], bolts = [], rings = [], embers = [];
  const addSparks = (x, y, color, count = 24) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 210;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 0.65, max: 0.65, color });
    }
  };
  const addFloat = (x, y, text, color) => floats.push({ x, y, text, color, life: 1.05, max: 1.05 });
  const addRing = (x, y, color, maxR = 72) => rings.push({ x, y, color, r: 10, maxR, life: 0.34, max: 0.34 });
  const launchBolt = (fromIdx, toIdx, { special, counter }) => {
    const dir = fromIdx === 0 ? 1 : -1;
    const sx = anim[fromIdx].baseX + dir * 32, ex = anim[toIdx].baseX;
    const boltColor = special ? '#ffd166' : counter ? '#5ee6a8' : fromIdx === 0 ? '#4cc9ff' : '#ff5d73';
    anim[fromIdx].cast = 1;
    anim[fromIdx].castColor = boltColor;
    addSparks(anim[fromIdx].baseX + dir * 114, 168, boltColor, special ? 12 : 7);
    const count = special ? 3 : 1;
    for (let k = 0; k < count; k++) {
      bolts.push({
        sx, sy: 186 - k * 10, ex, ey: 176, t: -k * 0.045, dur: 0.17,
        arc: special ? 72 + k * 16 : 52,
        color: boltColor,
        r: special ? 10 : 7.5,
      });
    }
  };

  function showBanner(text, sec = 1.4) {
    const b = $('[data-banner]');
    b.textContent = text;
    b.hidden = false;
    bannerTimer = sec;
  }

  function syncHud() {
    $('[data-round]').textContent = `ROUND ${match.round}`;
    $('[data-clock]').textContent = String(Math.ceil(match.clock));
    for (const i of [0, 1]) {
      const f = match.fighters[i];
      $(`[data-hp="${i}"]`).style.width = `${f.hp}%`;
      $(`[data-pips="${i}"]`).innerHTML = Array.from({ length: WINS_NEEDED }, (_, k) => `<b class="${k < f.wins ? 'is-won' : ''}"></b>`).join('');
      const el = $(`[data-combo="${i}"]`);
      const charge = Array.from({ length: 3 }, (_, k) => `<i class="td-cpip${k < f.combo ? ' is-on' : ''}"></i>`).join('');
      const label = f.combo >= 2 ? 'SPECIAL NEXT!' : f.combo === 1 ? '1 HIT' : '';
      el.innerHTML = `<span class="td-charge" aria-label="Special charge ${f.combo} of 3">${charge}</span>${label ? ` <b>${label}</b>` : ''}`;
      el.className = f.combo >= 2 ? 'is-hot' : '';
    }
  }

  function syncPrompt() {
    const p = match.prompt;
    const btns = root.querySelectorAll('.td-pad button');
    if (!p) { btns.forEach(b => { b.disabled = true; }); return; }
    const fresh = p !== lastPrompt;
    if (fresh) { lastPrompt = p; lastOptions = p.options.slice(); }
    $('[data-sent]').innerHTML = esc(p.q.q).replace('________', '<span class="td-gap">___</span>');
    $('[data-opts]').innerHTML = p.options.map((o, i) => `<span><b>${i + 1}</b> ${esc(o)}</span>`).join('');
    btns.forEach(b => {
      const pi = Number(b.dataset.p), ci = Number(b.dataset.c);
      if (fresh) b.classList.remove('is-yes', 'is-no');
      b.disabled = match.fighters[pi].lock > 0 || match.promptTried[pi];
      b.querySelector('span').textContent = p.options[ci];
    });
  }

  function highlightChoices({ rightText = '', wrong = null }) {
    if (wrong && wrong.choice !== undefined) {
      const wb = root.querySelector(`.td-pad button[data-p="${wrong.player}"][data-c="${wrong.choice}"]`);
      if (wb) wb.classList.add('is-no');
    }
    if (rightText) {
      const rightIdx = lastOptions.indexOf(rightText);
      root.querySelectorAll('.td-pad button').forEach(b => {
        const hit = rightIdx >= 0 ? Number(b.dataset.c) === rightIdx : b.querySelector('span')?.textContent === rightText;
        if (hit) b.classList.add('is-yes');
      });
    }
  }

  function applyOutcome(res, picked = null) {
    if (!res) return;
    if (res.type === 'hit') {
      if (!res.ko) { $('[data-banner]').hidden = true; bannerTimer = 0; }
      const att = anim[res.attacker], def = anim[res.defender];
      att.lunge = 1; def.hurt = 1;
      if (res.special) att.special = 1;
      hitStop = res.special ? 0.085 : 0.055;
      shake = res.special ? 16 : 8;
      launchBolt(res.attacker, res.defender, res);
      addRing(def.baseX, 170, res.special ? '#ffd166' : '#ffffff', res.special ? 105 : 64);
      addSparks(def.baseX, 170, res.special ? '#ffd166' : res.attacker === 0 ? '#4cc9ff' : '#ff5d73', res.special ? 46 : 26);
      addSparks(def.baseX, 206, '#90a4d4', res.special ? 14 : 7);
      addFloat(def.baseX, 122, `${res.special ? 'BAND 9 SPECIAL! ' : res.counter ? 'COUNTER! ' : ''}-${res.dmg}`, res.special ? '#ffd166' : '#fff');
      tone(res.special ? 'chapter' : 'correct', res.combo);
      if (host.speak && host.label) host.speak(`${host.label(res.q.o[0])}.`);
      const gapEl = $('.td-gap');
      if (gapEl) { gapEl.textContent = res.q.o[0]; gapEl.classList.add('is-filled'); }
      if (res.ko) {
        def.ko = true;
        tone('victory');
        showBanner(res.matchWinner >= 0 ? `KO! ${match.fighters[res.matchWinner].name.toUpperCase()} WINS!` : `KO! ${match.fighters[res.attacker].name.toUpperCase()} TAKES ROUND ${match.round}`, 2.4);
        pauseNext = 2.1;
      } else {
        pauseNext = 0.9;
      }
      syncHud(); syncPrompt();
      highlightChoices({ rightText: res.q && res.q.o ? res.q.o[0] : '' });
      if (res.matchWinner >= 0) setTimeout(showVictory, 1850);
    } else if (res.type === 'miss') {
      anim[res.player].hurt = 0.45;
      tone('wrong', 0);
      addFloat(anim[res.player].baseX, 126, 'GUARD OPEN!', '#ff8596');
      syncPrompt();
      const ci = picked && picked.player === res.player ? picked.choice : res.choice;
      if (ci !== undefined) highlightChoices({ wrong: { player: res.player, choice: ci } });
    } else if (res.type === 'both-miss') {
      tone('wrong', 0);
      const gapEl = $('.td-gap');
      if (gapEl) { gapEl.textContent = res.right; gapEl.classList.add('is-filled'); }
      showBanner(`Answer: ${res.right}`, 1.2);
      pauseNext = 1.25;
      syncPrompt();
      highlightChoices({ rightText: res.right, wrong: picked });
    }
  }

  function handlePick(player, choice) {
    if (done || pauseNext > 0 || !pickWrap.hidden) return;
    applyOutcome(match.pick(player, choice), { player, choice });
  }

  function showVictory() {
    if (done) return;
    if (!isSolo || match.winner === 0) {
      try {
        const saved = JSON.parse(host.load(CAMP_SAVE_KEY) || '{}') || {};
        saved.duelWins = (saved.duelWins || 0) + 1;
        const d = new Date();
        const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const cur = saved.daily && saved.daily.day === today ? saved.daily : { day: today, progress: { harvest: 0, chat: 0, zone: 0 }, claimed: false };
        cur.progress = { harvest: 0, chat: 0, ...(cur.progress || {}), zone: 1 };
        saved.daily = cur;
        host.save(CAMP_SAVE_KEY, JSON.stringify(saved));
      } catch (_) {}
    }
    const win = match.fighters[match.winner] || match.fighters[0];
    const [a, b] = match.fighters;
    endWrap.innerHTML = `<div class="td-card">
      <h2>${esc(win.name)} wins the IELTS Duel!</h2>
      <p>${esc(a.name)}: ${a.wins} rounds · ${a.hits} hits · best ${a.bestCombo}× combo (${a.specials} specials)<br>
      ${esc(b.name)}: ${b.wins} rounds · ${b.hits} hits · best ${b.bestCombo}× combo (${b.specials} specials)</p>
      ${match.missed.length ? `<h3>Linkers to review</h3><ul>${match.missed.slice(0, 6).map(q => `<li><b>${esc(q.o[0])}</b> — ${esc(q.q.replace('________', q.o[0]))}</li>`).join('')}</ul>` : '<p class="td-perf">Flawless Band 9 accuracy!</p>'}
      <div class="td-erow"><button type="button" class="td-go" data-again>Rematch</button><button type="button" class="td-alt" data-back>Lobby</button></div>
    </div>`;
    endWrap.hidden = false;
    endWrap.querySelector('[data-again]').addEventListener('click', () => { close(); openTowerDuel(host, { mode: isSolo ? 'solo' : '2p', rival, names }); });
    endWrap.querySelector('[data-back]').addEventListener('click', close);
  }

  function drawFighter(f, i) {
    const dir = i === 0 ? 1 : -1;
    const hp = match.fighters[i].hp;
    const armed = !f.ko && match.fighters[i].combo >= 2;
    const dmg = hp <= 35 ? 2 : hp <= 65 ? 1 : 0;
    const x = f.baseX + dir * f.lunge * 84 - dir * f.hurt * 24;
    const y = 198 + (f.ko ? 36 : Math.sin(time * 5 + i * 2) * 4);
    ctx.save(); ctx.translate(x, y);
    if (f.ko) ctx.rotate(-dir * 1.25);
    else if (dmg) ctx.rotate(-dir * dmg * 0.04);
    // Pulsing golden Band-9 Special Armed aura
    if (armed) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 7.5 + i);
      const auraR = 56 + pulse * 10;
      const ag = ctx.createRadialGradient(0, -18, 10, 0, -18, auraR);
      ag.addColorStop(0, `rgba(255,232,138,${(0.36 + pulse * 0.18).toFixed(2)})`);
      ag.addColorStop(0.55, `rgba(255,209,102,${(0.2 + pulse * 0.12).toFixed(2)})`);
      ag.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, -18, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,220,115,${(0.55 + pulse * 0.35).toFixed(2)})`;
      ctx.lineWidth = 2.5 + pulse * 1.3;
      ctx.beginPath(); ctx.arc(0, -16, 47 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff5cc';
      for (let k = 0; k < 3; k++) {
        const ang = time * 3.4 * dir + k * (Math.PI * 2 / 3);
        ctx.beginPath(); ctx.arc(Math.cos(ang) * (47 + pulse * 4), -16 + Math.sin(ang) * (47 + pulse * 4), 3 + pulse * 1.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Stone rune parapet with progressive siege fractures
    ctx.fillStyle = '#334078'; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-52, 22, 104, 24, 6); ctx.fill(); ctx.stroke();
    // Protective cohesion ward aura (flickers when damaged)
    if (!f.ko && (dmg < 2 || Math.sin(time * 18) > -0.2)) {
      ctx.strokeStyle = i === 0 ? `rgba(76,201,255,${0.48 - dmg * 0.14})` : `rgba(255,93,115,${0.48 - dmg * 0.14})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, -10, 44, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    }
    if (dmg >= 1) {
      ctx.strokeStyle = '#0a0f2c'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(dir * 16, 22); ctx.lineTo(dir * 26, 33); ctx.lineTo(dir * 14, 44); ctx.stroke();
    }
    if (dmg >= 2) {
      ctx.strokeStyle = '#ff8596'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-dir * 22, 23); ctx.lineTo(-dir * 10, 35); ctx.lineTo(-dir * 20, 45); ctx.stroke();
    }
    if (f.special > 0) {
      const w = (1 - f.special) * 410 + 48;
      const g = ctx.createLinearGradient(0, 0, dir * w, 0);
      g.addColorStop(0, 'rgba(255,209,102,.95)'); g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(dir > 0 ? 18 : -18 - w, -26, w, 40, 20); ctx.fill();
    }
    // Flowing embroidered cloak + glowing fountain-quill staff
    const capeWave = Math.sin(time * 7 + i) * 5;
    ctx.fillStyle = i === 0 ? '#ffd166' : '#3a2c6b';
    ctx.beginPath(); ctx.moveTo(-dir * 16, -20); ctx.quadraticCurveTo(-dir * 35, -14 + capeWave, -dir * 42, -2 + capeWave); ctx.lineTo(-dir * 18, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = f.hurt > 0.5 ? '#fff' : i === 0 ? '#2b82c9' : '#c7344b';
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-20, -24, 40, 48, 12); ctx.fill(); ctx.stroke();
    const tipX = dir * (32 + f.lunge * 12), tipY = -22 - f.lunge * 10;
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(dir * 16, -10); ctx.lineTo(dir * (30 + f.lunge * 12), -20 - f.lunge * 10); ctx.stroke();
    ctx.fillStyle = f.cast > 0.02 ? '#fff' : armed ? '#ffd166' : '#4cc9ff';
    ctx.beginPath(); ctx.arc(tipX, tipY, 5 + f.cast * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5d2b0'; ctx.beginPath(); ctx.arc(0, -40, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#141a45';
    ctx.beginPath(); ctx.arc(dir * 5, -41, 2.2, 0, Math.PI * 2); ctx.arc(dir * 11, -41, 2.2, 0, Math.PI * 2); ctx.fill();
    if (i === 1 && match.rival && match.rival.portrait === 'beatrice') {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(dir * 5, -41, 4.2, 0, Math.PI * 2); ctx.arc(dir * 11, -41, 4.2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#141a45'; ctx.beginPath(); ctx.roundRect(-22, -59, 44, 11, 4); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(dir * 14, -52, 4, 14);
    if (f.lunge > 0.15) {
      ctx.strokeStyle = f.special > 0 ? '#ffd166' : '#4cc9ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(dir * 26, -12, 34, dir > 0 ? -1.1 : Math.PI - 1.1, dir > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    }
    if (f.cast > 0.02) {
      const k = f.cast;
      const fr = (f.special > 0 ? 44 : 30) * (0.55 + 0.55 * (1 - k));
      ctx.save(); ctx.translate(tipX, tipY); ctx.globalAlpha = k;
      const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, fr);
      fg.addColorStop(0, 'rgba(255,255,255,0.95)');
      fg.addColorStop(0.4, f.castColor);
      fg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, fr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * k;
      const ray = (f.special > 0 ? 34 : 22) * k;
      ctx.beginPath();
      ctx.moveTo(-ray, 0); ctx.lineTo(ray, 0);
      ctx.moveTo(0, -ray); ctx.lineTo(0, ray);
      ctx.moveTo(-ray * 0.6, -ray * 0.6); ctx.lineTo(ray * 0.6, ray * 0.6);
      ctx.moveTo(-ray * 0.6, ray * 0.6); ctx.lineTo(ray * 0.6, -ray * 0.6);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawArena() {
    ctx.save();
    if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    const sky = ctx.createLinearGradient(0, 0, 0, 310);
    sky.addColorStop(0, '#0a0f2c'); sky.addColorStop(0.65, '#1d2b64'); sky.addColorStop(1, '#362e66');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 310);
    if (towerDuelBgReady) {
      ctx.save(); ctx.globalAlpha = 0.28;
      ctx.drawImage(towerDuelBg, 0, -44, 900, 506);
      ctx.restore();
      const veil = ctx.createLinearGradient(0, 0, 0, 310);
      veil.addColorStop(0, 'rgba(10,15,44,.6)'); veil.addColorStop(1, 'rgba(20,27,72,.52)');
      ctx.fillStyle = veil; ctx.fillRect(0, 0, 900, 310);
    }
    ctx.fillStyle = 'rgba(255,244,210,.78)';
    for (let i = 0; i < 28; i++) ctx.fillRect((i * 113) % 880 + 10, 12 + (i * 37) % 135, 2.2, 2.2);
    // Distant Citadel spire
    ctx.fillStyle = 'rgba(255,209,102,.16)'; ctx.beginPath(); ctx.arc(450, 88, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222f66'; ctx.fillRect(426, 92, 48, 138);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(418, 92); ctx.lineTo(450, 48); ctx.lineTo(482, 92); ctx.closePath(); ctx.fill();
    // Stone bridge floor with luminous golden seam
    ctx.fillStyle = '#263264'; ctx.fillRect(0, 232, 900, 78);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(0, 232, 900, 4);
    for (const bx of [135, 450, 765]) {
      const g = ctx.createRadialGradient(bx, 148, 4, bx, 148, 64);
      g.addColorStop(0, 'rgba(255,209,102,.4)'); g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, 148, 64, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(bx, 148, 6, 0, Math.PI * 2); ctx.fill();
    }
    for (const em of embers) {
      ctx.globalAlpha = clamp(em.life / em.max, 0, 1) * 0.65;
      ctx.fillStyle = em.color;
      ctx.beginPath(); ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawFighter(anim[0], 0); drawFighter(anim[1], 1);
    for (const b of bolts) {
      if (b.t < 0) continue;
      const p = clamp(b.t / b.dur, 0, 1);
      const px = b.sx + (b.ex - b.sx) * p;
      const py = b.sy + (b.ey - b.sy) * p - Math.sin(p * Math.PI) * b.arc;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(px, py, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(px, py, b.r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    for (const rg of rings) {
      ctx.globalAlpha = clamp(rg.life / rg.max, 0, 1);
      ctx.strokeStyle = rg.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const s of sparks) { ctx.globalAlpha = clamp(s.life / s.max, 0, 1); ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const fl of floats) { ctx.globalAlpha = clamp(fl.life / fl.max, 0, 1); ctx.fillStyle = fl.color; ctx.font = '800 22px -apple-system, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(fl.text, fl.x, fl.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function step(dt) {
    time += dt;
    if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); drawArena(); return; }
    shake = Math.max(0, shake - dt * 28);
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $('[data-banner]').hidden = true; }
    for (const a of anim) { a.lunge = Math.max(0, a.lunge - dt * 3.4); a.hurt = Math.max(0, a.hurt - dt * 2.8); a.special = Math.max(0, a.special - dt * 2.2); a.cast = Math.max(0, a.cast - dt * 4.2); }
    for (const i of [0, 1]) {
      const hp = match.fighters[i].hp;
      if (hp <= 65 && Math.random() < dt * (hp <= 35 ? 10 : 5)) {
        embers.push({ x: anim[i].baseX + (Math.random() - 0.5) * 46, y: 218, vy: -26 - Math.random() * 20, vx: (Math.random() - 0.5) * 18, r: 4 + Math.random() * 4, color: Math.random() < 0.45 ? '#ffd166' : '#8b99c4', life: 0.95, max: 0.95 });
      }
      if (!anim[i].ko && match.fighters[i].combo >= 2 && Math.random() < dt * 7) {
        embers.push({ x: anim[i].baseX + (Math.random() - 0.5) * 68, y: 216 - Math.random() * 34, vy: -36 - Math.random() * 28, vx: (Math.random() - 0.5) * 16, r: 2.6 + Math.random() * 2.4, color: Math.random() < 0.35 ? '#fff5cc' : '#ffd166', life: 0.75, max: 0.75 });
      }
    }
    for (let i = embers.length - 1; i >= 0; i--) { const em = embers[i]; em.x += em.vx * dt; em.y += em.vy * dt; em.life -= dt; if (em.life <= 0) embers.splice(i, 1); }
    for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; if (b.t >= b.dur) bolts.splice(i, 1); }
    for (let i = rings.length - 1; i >= 0; i--) { const rg = rings[i]; rg.life -= dt; rg.r = 10 + (1 - rg.life / rg.max) * rg.maxR; if (rg.life <= 0) rings.splice(i, 1); }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; s.life -= dt; if (s.life <= 0) sparks.splice(i, 1); }
    for (let i = floats.length - 1; i >= 0; i--) { const fl = floats[i]; fl.y -= 42 * dt; fl.life -= dt; if (fl.life <= 0) floats.splice(i, 1); }

    if (pauseNext > 0) {
      pauseNext -= dt;
      if (pauseNext <= 0 && !match.over) {
        if (match.roundOver) { anim[0].ko = false; anim[1].ko = false; match.startNextRound(); showBanner(`ROUND ${match.round} — FIGHT!`, 1.4); }
        else match.nextPrompt();
        syncHud(); syncPrompt();
      }
    } else if (!match.over && pickWrap.hidden) {
      const beforeLock = [match.fighters[0].lock > 0, match.fighters[1].lock > 0];
      const ev = match.tick(dt);
      const afterLock = [match.fighters[0].lock > 0, match.fighters[1].lock > 0];
      if (beforeLock[0] !== afterLock[0] || beforeLock[1] !== afterLock[1]) syncPrompt();
      $('[data-clock]').textContent = String(Math.ceil(match.clock));
      if (isSolo) {
        const aiBar = $('[data-ai-bar]'), aiState = $('[data-ai-state]');
        if (aiBar) aiBar.style.width = `${Math.round(match.aiProgress * 100)}%`;
        if (aiState) aiState.textContent = match.promptTried[1] ? 'GUARD OPEN — COUNTER!' : match.aiProgress > 0.72 ? 'CASTING SOON!' : 'Channeling linker…';
        const aiRes = match.stepAI(dt);
        if (aiRes) applyOutcome(aiRes);
      }
      if (ev) {
        if (ev.type === 'sudden-death') { showBanner('SUDDEN DEATH! +15s', 1.6); tone('chapter'); }
        else if (ev.type === 'timeout') {
          tone('victory');
          showBanner(ev.matchWinner >= 0 ? `TIME! ${match.fighters[ev.matchWinner].name.toUpperCase()} WINS!` : `TIME! ${match.fighters[ev.winner].name.toUpperCase()} TAKES ROUND ${match.round}`, 2.1);
          pauseNext = 2.0; syncHud(); syncPrompt();
          if (ev.matchWinner >= 0) setTimeout(showVictory, 1850);
        }
      }
    }
    drawArena();
  }

  function loop(t) { raf = requestAnimationFrame(loop); if (!last) { last = t; return; } const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!done) step(dt); }

  $('[data-leave]').addEventListener('click', close);

  function onKey(e) {
    if (done || e.metaKey || e.ctrlKey || e.altKey || e.repeat || !endWrap.hidden || !pickWrap.hidden) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); return close(); }
    const k = e.key.toLowerCase();
    const p1Map = isSolo ? P1_SOLO_KEYS : P1_KEYS;
    if (k in p1Map) { e.preventDefault(); handlePick(0, p1Map[k]); }
    else if (!isSolo && k in P2_KEYS) { e.preventDefault(); handlePick(1, P2_KEYS[k]); }
  }
  window.addEventListener('keydown', onKey, true);

  function close() {
    if (done) return;
    done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey, true);
    if (host.hush) host.hush();
    root.remove(); document.body.classList.remove('run-open');
    if (app) app.inert = false;
    active = null; delete window.__towerDuel;
    if (host.closed) host.closed();
    if (backTo && backTo.focus) backTo.focus({ preventScroll: true });
  }

  renderPads(); syncHud(); syncPrompt(); drawArena();
  last = performance.now(); raf = requestAnimationFrame(loop);
  active = { get match() { return match; }, handlePick, startMode, close };
  window.__towerDuel = active;
  return active;
}
