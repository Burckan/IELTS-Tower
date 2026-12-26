// Tower Run: the 3D world. Everything is drawn from code (no model or picture files), in one low-poly night style.
// The road is a staircase that winds round a giant tower. `s` is the distance along it, `lat` the distance to the
// right of its middle, `h` the height above it. Because the staircase is a perfect helix, one segment can be reused
// for ever: only its angle and height change.
import * as T from './three.js';

export const LANES = [-3.3, 0, 3.3];
export const GAP = 12;                     // length of the missing piece of stairs after each gate
export const LANE_COLORS = ['#4cc9ff', '#ffd166', '#c79bff'];
const R = 90, SEG = 12, STEPS = 10, STEP = SEG / STEPS, SLOPE = 0.16, RISE = STEP * SLOPE, HALF = 5.3;
const VISIBLE = 12;

export const groundY = s => s * SLOPE + RISE * 0.6;
const at = (s, lat, y) => { const a = s / R, r = R + lat; return [r * Math.cos(a), y, -r * Math.sin(a)]; };
export function place(obj, s, lat = 0, h = 0) {
  const p = at(s, lat, s * SLOPE + h);
  obj.position.set(p[0], p[1], p[2]);
  obj.rotation.y = s / R;
}
const rand = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const rgb = hex => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- the sky and light of the five chapters: dusk, night, aurora, deep space, sunrise ----------
const MOODS = [
  { top: '#141a45', mid: '#5a3d7c', low: '#f0916a', fog: '#5b4577', sky: '#b9a6e8', ground: '#4a3550', sun: '#ffc09a', power: 1.9, stars: 0.35, aurora: 0, cloth: '#e4574c' },
  { top: '#040a1f', mid: '#143063', low: '#4389c4', fog: '#1b3a68', sky: '#9cc4ff', ground: '#22304f', sun: '#cfe2ff', power: 1.8, stars: 0.9, aurora: 0, cloth: '#2f8fd8' },
  { top: '#03131d', mid: '#0b4150', low: '#5fd3ac', fog: '#145058', sky: '#a8f0dc', ground: '#173a3f', sun: '#d6fff0', power: 1.8, stars: 0.8, aurora: 1, cloth: '#1fa98a' },
  { top: '#0a0524', mid: '#37206e', low: '#b277ea', fog: '#3a2768', sky: '#d0b5ff', ground: '#2c1d4c', sun: '#ecdcff', power: 1.8, stars: 1, aurora: 0.35, cloth: '#8b5cf6' },
  { top: '#2b4d94', mid: '#e79a78', low: '#ffe3a3', fog: '#d99b80', sky: '#ffe6c4', ground: '#7d5560', sun: '#fff0c8', power: 2.6, stars: 0.05, aurora: 0, cloth: '#e0a21c' },
];

// ---------- small geometry kit: coloured quads, plus a glow colour for windows and lamplight ----------
class Shape {
  constructor() { this.p = []; this.c = []; this.g = []; }
  quad(a, b, c, d, color, glow = [0, 0, 0]) {
    const per = Array.isArray(glow[0]);
    [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([v, i]) => { this.p.push(...v); this.c.push(...color); this.g.push(...(per ? glow[i] : glow)); });
  }
  // A bar that follows the staircase: from s0 to s1, lat0 to lat1; heights are above the slope, or fixed when `flat`.
  bar(s0, s1, l0, l1, h0, h1, color, { glow, light, flat = false, faces = 'tfblr' } = {}) {
    const y = (s, h) => (flat ? s0 : s) * SLOPE + h;
    const v = (s, l, h) => at(s, l, y(s, h));
    const lit = (s, l, h) => light ? mul3(color, light(s, l, y(s, h) - s * SLOPE)) : (glow || [0, 0, 0]);
    const face = (list, k) => this.quad(...list.map(q => v(...q)), mul(color, k), list.map(q => lit(...q)));
    if (faces.includes('t')) face([[s0, l0, h1], [s0, l1, h1], [s1, l1, h1], [s1, l0, h1]], 1);
    if (faces.includes('f')) face([[s0, l0, h0], [s0, l1, h0], [s0, l1, h1], [s0, l0, h1]], 0.92);
    if (faces.includes('b')) face([[s1, l1, h0], [s1, l0, h0], [s1, l0, h1], [s1, l1, h1]], 0.9);
    if (faces.includes('r')) face([[s0, l1, h0], [s1, l1, h0], [s1, l1, h1], [s0, l1, h1]], 0.95);
    if (faces.includes('l')) face([[s1, l0, h0], [s0, l0, h0], [s0, l0, h1], [s1, l0, h1]], 0.95);
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('glow', new T.Float32BufferAttribute(this.g, 3));
    g.computeVertexNormals();
    return g;
  }
}
const mul3 = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];

// Lamplight is painted into the stones once, so a phone never has to calculate dozens of lamps.
const WARM = rgb('#ffb15c');
const LAMPS = [[6, HALF + 0.25, 3.0], [0, -HALF - 0.1, 4.1], [12, -HALF - 0.1, 4.1], [-6, HALF + 0.25, 3.0], [18, HALF + 0.25, 3.0]];
function lampLight(s, l, h) {
  let k = 0;
  for (const [ls, ll, lh] of LAMPS) { const d = (s - ls) ** 2 + (l - ll) ** 2 + (h - lh) ** 2; k += 1 / (1 + d * 0.13); }
  return mul(WARM, Math.min(1.5, k * k * 3));
}

function stoneMaterial(extra = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 glow; varying vec3 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };
  return m;
}

const STONE = rgb('#93a0c4'), STONE_DARK = rgb('#5d6b95'), WALL = rgb('#7887b2'), TRIM = rgb('#c3cce6'), WOOD = rgb('#5a4338'), GOLD = rgb('#e6b54a');

function stepInto(g, i, l0, l1, cuts) {
  const s0 = i * STEP, s1 = s0 + STEP, top = RISE * (i + 1) - s0 * SLOPE;
  const w = (l1 - l0) / cuts;
  for (let k = 0; k < cuts; k++) {
    const a = l0 + k * w, b = a + w;
    const c = mul(STONE, 0.86 + rand(i * 7 + k * 3.3) * 0.2);
    const o = { light: lampLight, flat: true };
    g.bar(s0, s1, a, b, top - 0.5, top, c, { ...o, faces: 't' });
    g.bar(s0, s1, a, b, top - 0.5, top, mul(c, 0.55), { ...o, faces: 'f' });
    g.bar(s0 - 0.05, s0 + 0.09, a, b, top - 0.03, top + 0.025, TRIM, { ...o, faces: 'tf' });
  }
}

function roadGeometry() {
  const g = new Shape();
  for (let i = 0; i < STEPS; i++) stepInto(g, i, -HALF, HALF, 6);
  g.bar(0, SEG, HALF - 0.02, HALF, -1.6, 0.2, STONE_DARK, { faces: 'r' });
  // Outer wall: coping, balusters, and one lamp post per segment.
  for (let i = 0; i < 4; i++) {
    const s = i * 3;
    g.bar(s, s + 3, HALF, HALF + 0.5, 0.82, 1.06, TRIM, { light: lampLight });
    g.bar(s, s + 3, HALF, HALF + 0.5, 0, 0.24, STONE_DARK, { light: lampLight, faces: 'tlr' });
    for (let k = 0; k < 4; k++) g.bar(s + 0.2 + k * 0.75, s + 0.5 + k * 0.75, HALF + 0.12, HALF + 0.38, 0.2, 0.86, STONE, { light: lampLight, faces: 'flr' });
  }
  g.bar(5.6, 6.4, HALF - 0.12, HALF + 0.62, 0, 1.5, STONE, { light: lampLight });
  g.bar(5.9, 6.1, HALF + 0.15, HALF + 0.35, 1.5, 2.6, WOOD);
  g.bar(5.72, 6.28, HALF - 0.03, HALF + 0.53, 2.6, 3.3, [0, 0, 0], { glow: mul(WARM, 1.5) });
  g.bar(5.62, 6.38, HALF - 0.13, HALF + 0.63, 3.3, 3.45, GOLD);
  g.bar(5.62, 6.38, HALF - 0.13, HALF + 0.63, 2.5, 2.6, GOLD);
  return g.build();
}

function wallGeometry(seed) {
  const g = new Shape();
  const L = -HALF - 0.05;
  g.bar(-0.1, SEG + 0.1, L - 0.6, L - 0.3, -14, 46, mul(STONE_DARK, 0.6), { faces: 'r' });
  for (let row = 0; row < 27; row++) {
    const h0 = -13 + row * 2.2, off = row % 2 ? 1.5 : 0;
    for (let k = -1; k < 4; k++) {
      const s0 = Math.max(0, k * 3 + off), s1 = Math.min(SEG, k * 3 + 3 + off);
      if (s1 <= s0) continue;
      const n = rand(row * 13 + k * 5 + seed * 101), c = mul(WALL, 0.72 + n * 0.36), d = L - n * 0.16;
      const mid = (s0 + s1) / 2;
      [[s0 + 0.04, mid], [mid, s1 - 0.04]].forEach(([a, b]) => g.bar(a, b, d - 0.3, d, h0 + 0.05, h0 + 2.15, c, { light: lampLight, faces: 'r' }));
      g.bar(s0 + 0.04, s1 - 0.04, d - 0.3, d, h0 + 0.05, h0 + 2.15, mul(c, 0.8), { faces: 't' });
    }
  }
  // Tall lit windows with a pointed head.
  const pane = (h0, h1, k) => {
    const half = 1.35, lat = L + 0.08, lead = mul(WARM, k * 0.18);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const a = 6 - half + (i * half) / 2, b = a + half / 2, y0 = h0 + (j * (h1 - h0)) / 5, y1 = y0 + (h1 - h0) / 5;
      const bright = k * (0.75 + rand(i * 3 + j * 11 + seed * 7 + h0) * 0.5);
      g.bar(a + 0.05, b - 0.05, lat - 0.1, lat, y0 + 0.05, y1 - 0.05, [0, 0, 0], { glow: mul(WARM, bright), faces: 'r' });
    }
    g.bar(6 - half, 6 + half, lat - 0.2, lat - 0.03, h0, h1, [0, 0, 0], { glow: lead, faces: 'r' });
    for (let i = 0; i < 6; i++) { // stepped point
      const w = half * (1 - (i + 1) / 7), y = h1 + i * 0.32;
      g.bar(6 - w, 6 + w, lat - 0.1, lat, y, y + 0.32, [0, 0, 0], { glow: mul(WARM, k * 0.9), faces: 'r' });
      g.bar(6 - w - 0.5, 6 - w, L - 0.1, L + 0.3, y, y + 0.34, TRIM, { light: lampLight, faces: 'rfbt' });
      g.bar(6 + w, 6 + w + 0.5, L - 0.1, L + 0.3, y, y + 0.34, TRIM, { light: lampLight, faces: 'rfbt' });
    }
    g.bar(6 - half - 0.45, 6 - half, L - 0.1, L + 0.34, h0 - 0.2, h1, TRIM, { light: lampLight, faces: 'rfbt' });
    g.bar(6 + half, 6 + half + 0.45, L - 0.1, L + 0.34, h0 - 0.2, h1, TRIM, { light: lampLight, faces: 'rfbt' });
    g.bar(6 - half - 0.7, 6 + half + 0.7, L - 0.1, L + 0.6, h0 - 0.6, h0 - 0.2, TRIM, { light: lampLight, faces: 'rfbt' });
  };
  pane(5, 9.4, 0.95); pane(18, 21.6, 0.7); pane(30.4, 33.4, 0.5);
  // Buttress with a wall lamp at each joint.
  for (const [a, b, d] of [[-0.75, 0.75, 0.42], [-0.45, 0.45, 0.72]]) g.bar(a, b, L - 0.3, L + d, -14, d > 0.5 ? 13 : 46, mul(WALL, 1.05), { light: lampLight, faces: 'rfbt' });
  g.bar(-0.95, 0.95, L - 0.3, L + 0.9, 0, 0.9, TRIM, { light: lampLight });
  g.bar(-0.25, 0.25, L + 0.7, L + 1.2, 3.7, 4.5, [0, 0, 0], { glow: mul(WARM, 1.5) });
  g.bar(-0.33, 0.33, L + 0.62, L + 1.28, 4.5, 4.65, GOLD);
  g.bar(0, SEG, L - 0.2, L + 0.3, 14.2, 14.9, TRIM, { faces: 'rtf' });
  g.bar(0, SEG, L - 0.2, L + 0.3, 26.8, 27.4, TRIM, { faces: 'rtf' });
  g.bar(0, SEG, L - 0.1, L + 0.12, 0.1, 0.7, STONE_DARK, { light: lampLight, faces: 'rt' });
  return g.build();
}

// A flying rib over the road: it rushes past overhead and gives the climb its speed.
function ribGeometry() {
  const g = new Shape(), n = 12;
  const x = i => -HALF - 0.3 + ((HALF * 2 + 1.1) * i) / n, y = i => 8.6 + Math.sin((i / n) * Math.PI) * 2.6;
  for (let i = 0; i < n; i++) {
    const v = (s, l, h) => at(s, l, h);
    const c = mul(TRIM, 0.75 + (i % 2) * 0.14), [a, b, ya, yb] = [x(i), x(i + 1), y(i), y(i + 1)];
    g.quad(v(-0.5, a, ya), v(-0.5, b, yb), v(-0.5, b, yb + 0.9), v(-0.5, a, ya + 0.9), c);
    g.quad(v(0.5, a, ya), v(0.5, b, yb), v(-0.5, b, yb), v(-0.5, a, ya), mul(c, 0.7), mul(WARM, 0.1));
    g.quad(v(0.5, b, yb), v(0.5, a, ya), v(0.5, a, ya + 0.9), v(0.5, b, yb + 0.9), c);
  }
  g.bar(-0.55, 0.55, HALF + 0.05, HALF + 0.95, 0, 9.6, mul(TRIM, 0.8), { light: lampLight, flat: true });
  g.bar(-0.75, 0.75, HALF - 0.1, HALF + 1.1, 0, 1.2, TRIM, { light: lampLight, flat: true });
  return g.build();
}

function clothGeometry() {
  const g = new Shape(), L = -HALF + 0.35, white = [1, 1, 1];
  for (let j = 0; j < 6; j++) {
    const h1 = 12.4 - j * 1.05, h0 = h1 - 1.05, b1 = L + Math.sin(j * 0.9) * 0.12, b0 = L + Math.sin((j + 1) * 0.9) * 0.12;
    const v = (s, l, h) => at(s, l, s * SLOPE + h), k = 1 - j * 0.07;
    const [m0, m1] = [-0.62, 0.62];
    if (j < 5) g.quad(v(m0, b0, h0), v(m1, b0, h0), v(m1, b1, h1), v(m0, b1, h1), mul(white, k), mul(white, 0.05));
    else { g.quad(v(m0, b0, h0 - 0.2), v(0, b0, h0 + 0.7), v(0, b1, h1), v(m0, b1, h1), mul(white, k)); g.quad(v(0, b0, h0 + 0.7), v(m1, b0, h0 - 0.2), v(m1, b1, h1), v(0, b1, h1), mul(white, k)); }
  }
  return g.build();
}

function slabGeometry() {
  const g = new Shape(), w = (HALF * 2) / 3, cut = { light: () => mul(WARM, 0.55), flat: true };
  g.bar(0.03, STEP - 0.03, -w / 2 + 0.04, w / 2 - 0.04, -0.5, 0, STONE, { ...cut, faces: 'tfblr' });
  g.bar(-0.05, 0.09, -w / 2 + 0.04, w / 2 - 0.04, -0.03, 0.025, TRIM, { ...cut, faces: 'tf' });
  return g.build();
}

// ---------- the climber ----------
function buildClimber({ reducedMotion = false } = {}) {
  const mat = c => new T.MeshLambertMaterial({ color: c });
  const M = { coat: mat('#ff6f4e'), coatDark: mat('#d9502f'), trousers: mat('#3d4c8f'), boot: mat('#8a5a3c'), sole: mat('#2a1d18'), skin: mat('#f2c09a'), hat: mat('#2f4bb0'), gold: mat('#ffc83d'), pack: mat('#a9713f'), packDark: mat('#84532d'), roll: mat('#e9dcc0'), glove: mat('#2f4bb0') };
  const lamp = new T.MeshBasicMaterial({ color: '#ffd98a' });
  const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const joint = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const root = new T.Group(), body = joint(root, 0, 0, 0), hips = joint(body, 0, 1.02, 0), chest = joint(hips, 0, 0.06, 0);
  mesh(new T.CapsuleGeometry(0.25, 0.12, 4, 10), M.trousers, hips, 0, 0, 0).scale.set(1.1, 1, 0.85);
  mesh(new T.CylinderGeometry(0.3, 0.36, 0.72, 12), M.coat, chest, 0, 0.36, 0).scale.z = 0.8;
  mesh(new T.SphereGeometry(0.31, 12, 8), M.coat, chest, 0, 0.7, 0).scale.set(1.12, 0.62, 0.82);
  mesh(new T.CylinderGeometry(0.375, 0.385, 0.12, 12), M.coatDark, chest, 0, 0.02, 0).scale.z = 0.82;
  mesh(new T.TorusGeometry(0.2, 0.085, 8, 14), M.gold, chest, 0, 0.86, 0).rotation.x = Math.PI / 2;
  const head = joint(chest, 0, 0.94, 0);
  mesh(new T.SphereGeometry(0.29, 16, 12), M.skin, head, 0, 0.24, 0);
  const cap = mesh(new T.SphereGeometry(0.325, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), M.hat, head, 0, 0.27, 0.02); cap.rotation.x = 0.22;
  const band = mesh(new T.TorusGeometry(0.315, 0.055, 8, 20), M.gold, head, 0, 0.23, 0.02); band.rotation.x = Math.PI / 2 + 0.22;
  mesh(new T.SphereGeometry(0.1, 8, 6), M.gold, head, 0, 0.62, 0.1);
  // Backpack with a rolled map and a small lamp: this is what the player sees most.
  const pack = joint(chest, 0, 0.42, 0.36);
  mesh(new T.BoxGeometry(0.56, 0.62, 0.28), M.pack, pack);
  mesh(new T.BoxGeometry(0.6, 0.2, 0.32), M.packDark, pack, 0, 0.24, 0);
  mesh(new T.BoxGeometry(0.4, 0.24, 0.1), M.packDark, pack, 0, -0.14, 0.17);
  mesh(new T.BoxGeometry(0.07, 0.12, 0.03), M.gold, pack, 0, 0.13, 0.17);
  const roll = mesh(new T.CylinderGeometry(0.12, 0.12, 0.78, 10), M.roll, pack, 0, 0.45, 0); roll.rotation.z = Math.PI / 2;
  for (const x of [-0.24, 0.24]) { const r = mesh(new T.TorusGeometry(0.125, 0.025, 6, 12), M.gold, pack, x, 0.45, 0); r.rotation.y = Math.PI / 2; }
  const lampHang = joint(pack, 0.34, 0.06, 0.05);
  mesh(new T.BoxGeometry(0.13, 0.19, 0.13), lamp, lampHang, 0, -0.16, 0).castShadow = false;
  mesh(new T.ConeGeometry(0.12, 0.09, 6), M.gold, lampHang, 0, -0.03, 0);

  const leg = x => {
    const hip = joint(hips, x, -0.04, 0);
    mesh(new T.CapsuleGeometry(0.135, 0.3, 4, 8), M.trousers, hip, 0, -0.23, 0);
    const knee = joint(hip, 0, -0.48, 0);
    mesh(new T.CapsuleGeometry(0.115, 0.26, 4, 8), M.trousers, knee, 0, -0.16, 0);
    mesh(new T.CylinderGeometry(0.14, 0.15, 0.2, 10), M.boot, knee, 0, -0.32, 0);
    mesh(new T.BoxGeometry(0.22, 0.14, 0.4), M.boot, knee, 0, -0.42, -0.07);
    mesh(new T.BoxGeometry(0.24, 0.05, 0.42), M.sole, knee, 0, -0.5, -0.07);
    return { hip, knee };
  };
  const arm = x => {
    const sh = joint(chest, x, 0.68, 0);
    mesh(new T.CapsuleGeometry(0.105, 0.24, 4, 8), M.coat, sh, 0, -0.17, 0);
    const el = joint(sh, 0, -0.36, 0);
    mesh(new T.CapsuleGeometry(0.095, 0.2, 4, 8), M.coat, el, 0, -0.13, 0);
    mesh(new T.SphereGeometry(0.12, 8, 6), M.glove, el, 0, -0.32, 0);
    return { sh, el };
  };
  const [legL, legR, armL, armR] = [leg(-0.16), leg(0.16), arm(-0.42), arm(0.42)];

  // The gold scarf is a ribbon that is reshaped every frame.
  const N = 9, scarfGeo = new T.BufferGeometry(), pos = new Float32Array(N * 2 * 3), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  scarfGeo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
  scarfGeo.setIndex(idx);
  const scarfBase = new T.Color('#8a5a00'), scarfHot = new T.Color('#ffd95c');
  const scarfMat = new T.MeshLambertMaterial({ color: '#ffc83d', side: T.DoubleSide, emissive: '#8a5a00' });
  const scarf = new T.Mesh(scarfGeo, scarfMat);
  scarf.frustumCulled = false;
  chest.add(scarf);

  let phase = 0, roll2 = 0, squash = 0, duck = 0, sy = 1, sv = 0, wasAir = false;
  function pose(dt, { speed, pull = 0, air = 0, vy = 0, slide = 0, fever = 0, mode = 'run', time = 0 }) {
    const k = Math.min(1, speed / 11), run = mode === 'run' ? k : 0;
    duck += ((mode === 'run' && air <= 0 ? slide : 0) - duck) * Math.min(1, dt * 16);
    phase += dt * (mode === 'run' ? (3.2 + speed * 0.72) * (1 - duck * 0.75) : 0);
    const sw = Math.sin(phase), co = Math.cos(phase), calm = 1 - run, breathe = Math.sin(time * 2.2) * 0.03 * calm;
    const amp = run * (air > 0 ? 0.35 : 1) * (1 - duck);
    const set = (L, sgn) => {
      L.hip.rotation.x = (sgn * sw * 0.98 * amp + 0.12 * run + (air > 0 ? (sgn > 0 ? 0.9 : -0.25) : 0)) * (1 - duck) + (sgn > 0 ? -1.15 : -0.45) * duck;
      L.knee.rotation.x = -(0.12 + 1.45 * Math.max(0, sgn * co * 0.9 + 0.2) * amp + (air > 0 ? (sgn > 0 ? 1.15 : 0.7) : 0)) * (1 - duck) - (sgn > 0 ? 0.15 : 1.55) * duck;
    };
    set(legL, 1); set(legR, -1);
    const armPose = (A, sgn) => {
      A.sh.rotation.x = (-sgn * sw * 0.85 * amp + breathe) * (1 - duck) + 0.45 * duck;
      A.sh.rotation.z = sgn * (-0.14 - 0.05 * calm) * (1 - duck) + sgn * (-0.95) * duck;
      A.el.rotation.x = (0.25 + 1.15 * run) * (1 - duck) + 0.7 * duck;
    };
    armPose(armL, 1); armPose(armR, -1);
    if (air > 0) { armL.sh.rotation.z = -1.0; armR.sh.rotation.z = 1.0; }
    if (mode === 'teeter') { // on the edge of the gap, arms going round
      const w = time * 11;
      armL.sh.rotation.set(Math.sin(w) * 1.5, 0, -1.35 + Math.cos(w) * 0.5);
      armR.sh.rotation.set(Math.cos(w) * 1.5, 0, 1.35 + Math.sin(w) * 0.5);
      armL.el.rotation.x = armR.el.rotation.x = 0.2;
      legL.hip.rotation.x = 0.25; legR.hip.rotation.x = -0.15;
    }
    if (mode === 'cheer') { armL.sh.rotation.set(0, 0, -2.7 + Math.sin(time * 9) * 0.2); armR.sh.rotation.set(0, 0, 2.7 - Math.sin(time * 9) * 0.2); }
    roll2 += (pull - roll2) * Math.min(1, dt * 12);
    squash = Math.max(0, squash - dt * 5);
    if (!reducedMotion) {
      if (air > 0 && !wasAir) { sy = Math.max(sy, 1.08); sv = Math.max(sv, 0.7); }
      wasAir = air > 0;
      const ty = air > 0 ? 1 + Math.max(-0.03, Math.min(0.08, vy * 0.0075)) : 1;
      const steps = dt > 0.02 ? 2 : 1, hdt = dt / steps;
      for (let i = 0; i < steps; i++) {
        sv += ((ty - sy) * 260 - sv * 16.5) * hdt;
        sy += sv * hdt;
      }
      sy = Math.max(0.68, Math.min(1.18, sy));
      const sxz = 1 + (1 - sy) * 0.75;
      root.scale.set(sxz, sy, sxz);
    } else {
      wasAir = air > 0;
      root.scale.set(1, 1, 1);
    }
    body.position.y = Math.abs(co) * 0.11 * amp - squash * 0.07 - duck * 0.56 + breathe * 0.4;
    body.rotation.set((-0.2 * run) * (1 - duck) + duck * 0.78 + (mode === 'teeter' ? 0.16 + Math.sin(time * 7) * 0.12 : 0), -roll2 * 0.35, -roll2 * 0.3);
    chest.rotation.y = sw * 0.16 * amp;
    head.rotation.x = (0.14 * run - 0.05) * (1 - duck) - 0.58 * duck; head.rotation.y = -sw * 0.1 * amp + (calm > 0.6 && mode === 'run' ? Math.sin(time * 0.8) * 0.5 : 0);
    lampHang.rotation.x = Math.sin(phase * 1 + 1) * 0.5 * amp;
    const wind = 0.25 + run * 0.95;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), wave = Math.sin(time * (5 + run * 6) - t * 5.5) * t;
      const z = 0.2 + t * (0.28 + 1.35 * wind), y = 0.88 - t * (0.95 - 0.95 * wind) + wave * 0.16, x = wave * 0.2 - roll2 * t * 0.7 - 0.12;
      const w = 0.17 - t * 0.05;
      pos.set([x - w, y + 0.03, z, x + w, y - 0.03, z], i * 6);
    }
    scarfGeo.attributes.position.needsUpdate = true;
    scarfGeo.computeVertexNormals();
    scarfMat.emissive.copy(scarfBase).lerp(scarfHot, fever);
    scarfMat.emissiveIntensity = 1 + fever * 0.75;
  }
  return {
    root, pose,
    jump() { if (!reducedMotion) { sy = 1.08; sv = 0.75; wasAir = true; } },
    land() { squash = 1; wasAir = false; if (!reducedMotion) { sy = 0.76; sv = -0.35; } },
  };
}

// ---------- gates ----------
function veilMaterial(color) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new T.Color(color) }, uPower: { value: 0.6 }, uAlpha: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform float uTime, uPower, uAlpha; uniform vec3 uColor;
      void main(){
        float edge = smoothstep(0.5, 0.12, abs(vUv.x - 0.5));
        float rim = 1.0 - smoothstep(0.0, 0.16, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y + 0.1, 1.0 - vUv.y)));
        float w = sin(vUv.y * 22.0 - uTime * 3.4 + sin(vUv.x * 9.0 + uTime) * 1.3) * 0.5 + 0.5;
        float body = (0.16 + 0.34 * pow(w, 3.0)) * mix(0.55, 1.0, 1.0 - vUv.y) * (0.5 + 0.5 * edge);
        gl_FragColor = vec4(uColor * (body + rim * 0.75) * uPower * uAlpha, 1.0);
      }`,
  });
}
function signTexture() {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 400;
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return { cv, tex };
}
function drawSign({ cv, tex }, text, color) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  c.fillStyle = '#0c1531'; c.strokeStyle = color; c.lineWidth = 16;
  c.beginPath(); c.roundRect(12, 12, W - 24, H - 24, 60); c.fill(); c.stroke();
  const font = px => `700 ${px}px Fraunces, "Iowan Old Style", Georgia, serif`;
  const words = text.split(' ');
  let lines = [text], px = 176;
  const widest = list => Math.max(...list.map(l => c.measureText(l).width));
  c.font = font(px);
  if (widest(lines) > W - 110 && words.length > 1) {
    let best = null;
    for (let i = 1; i < words.length; i++) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')]; const w = widest(l); if (!best || w < best.w) best = { l, w }; }
    lines = best.l; px = 146;
  }
  c.font = font(px);
  while (widest(lines) > W - 110 && px > 60) { px -= 4; c.font = font(px); }
  c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, W / 2, H / 2 + 6 + (i - (lines.length - 1) / 2) * px * 1.08));
  tex.needsUpdate = true;
}
function buildGates(renderer) {
  const group = new T.Group(), frame = new Shape(), lanes = [];
  const box = (x0, x1, y0, y1, z0, z1, c, glow = [0, 0, 0]) => {
    const v = (x, y, z) => [x, y, z];
    frame.quad(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1), c, glow);
    frame.quad(v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0), c, glow);
    frame.quad(v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), mul(c, 0.8), glow);
    frame.quad(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0), mul(c, 0.8), glow);
    frame.quad(v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0), mul(c, 1.1), glow);
  };
  for (const x of [-4.95, -1.65, 1.65, 4.95]) {
    box(x - 0.27, x + 0.27, -1, 4.5, -0.3, 0.3, TRIM); box(x - 0.42, x + 0.42, -1, 0.75, -0.45, 0.45, STONE); box(x - 0.42, x + 0.42, 4.3, 4.65, -0.45, 0.45, GOLD);
    box(x - 0.13, x + 0.13, 6.5, 7.1, -0.13, 0.13, GOLD);
  }
  box(-5.35, 5.35, 4.65, 5.0, -0.4, 0.4, TRIM); box(-5.2, 5.2, 6.35, 6.55, -0.3, 0.3, TRIM);
  const stone = new T.Mesh(frame.build(), stoneMaterial());
  stone.castShadow = true;
  group.add(stone);
  const archGeo = (() => {
    const pos = [], norm = [], idx = [];
    const addBox = (x, y, z, w, h, d) => {
      const b = new T.BoxGeometry(w, h, d);
      b.translate(x, y, z);
      const base = pos.length / 3, pa = b.attributes.position, na = b.attributes.normal, ia = b.index;
      for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); norm.push(na.getX(i), na.getY(i), na.getZ(i)); }
      for (let i = 0; i < ia.count; i++) idx.push(base + ia.getX(i));
      b.dispose();
    };
    // Inner glowing jambs, portal header, keystone, and threshold framing each lane opening cleanly.
    addBox(-1.34, 0.175, 0.02, 0.14, 3.55, 0.68);
    addBox(1.34, 0.175, 0.02, 0.14, 3.55, 0.68);
    addBox(0, 2.47, 0.04, 2.84, 0.3, 0.86);
    addBox(0, 2.52, 0.14, 0.54, 0.22, 0.72);
    addBox(0, -2.28, 0.02, 2.46, 0.1, 0.54);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    g.setIndex(idx);
    return g;
  })();
  LANES.forEach((x, i) => {
    const veil = new T.Mesh(new T.PlaneGeometry(2.76, 4.4), veilMaterial(LANE_COLORS[i]));
    veil.position.set(x, 2.35, 0); group.add(veil);
    const arch = new T.Mesh(archGeo, new T.MeshLambertMaterial({ color: '#d8e2fa', emissive: LANE_COLORS[i], emissiveIntensity: 0.12 }));
    arch.position.set(x, 2.35, 0); group.add(arch);
    const sign = signTexture();
    sign.tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const board = new T.Mesh(new T.PlaneGeometry(3.2, 1.25), new T.MeshBasicMaterial({ map: sign.tex, transparent: true, fog: false }));
    board.position.set(x, 5.68, 0.42); group.add(board);
    lanes.push({ veil, arch, archColor: new T.Color(LANE_COLORS[i]), board, sign, pick: 0, wantPick: 0, warmMix: 1, x });
  });
  group.visible = false;
  return { group, lanes };
}

// ---------- particles, halos ----------
const DOT = `float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2);`;
class Sparks {
  constructor(max) {
    this.max = max; this.i = 0; this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.span = new Float32Array(max).fill(1); this.g = new Float32Array(max);
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.base = new Float32Array(max);
    const geo = new T.BufferGeometry();
    for (const [n, a, k] of [['position', this.pos, 3], ['color', this.col, 3], ['size', this.size, 1]]) geo.setAttribute(n, new T.BufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
    this.uScale = { value: 400 };
    this.points = new T.Points(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uScale: this.uScale },
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC = color; vec4 m = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(140.0, size * uScale / -m.z); }',
      fragmentShader: `varying vec3 vC; void main(){ ${DOT} gl_FragColor = vec4(vC * a, 1.0); }`,
    }));
    this.points.frustumCulled = false;
  }
  add(p, v, color, size, span, gravity = 0) {
    const i = this.i; this.i = (i + 1) % this.max;
    this.pos.set([p.x, p.y, p.z], i * 3); this.v.set([v.x, v.y, v.z], i * 3); this.col.set([color.r, color.g, color.b], i * 3);
    this.base[i] = size; this.life[i] = this.span[i] = span; this.g[i] = gravity;
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.size[i] = 0; continue; }
      this.life[i] -= dt; this.v[i * 3 + 1] -= this.g[i] * dt;
      for (let k = 0; k < 3; k++) this.pos[i * 3 + k] += this.v[i * 3 + k] * dt;
      this.size[i] = this.base[i] * Math.max(0, this.life[i] / this.span[i]);
    }
    for (const n of ['position', 'color', 'size']) this.points.geometry.attributes[n].needsUpdate = true;
  }
}

function skyMaterial() {
  const u = {}; ['uTop', 'uMid', 'uLow', 'uSun'].forEach(k => { u[k] = { value: new T.Color() }; });
  Object.assign(u, { uStars: { value: 0 }, uAurora: { value: 0 }, uTime: { value: 0 }, uMoon: { value: new T.Vector3(0.42, 0.3, -0.85).normalize() } });
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uTop,uMid,uLow,uSun,uMoon; uniform float uStars,uAurora,uTime;
      float hash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1,0.7,0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 d = normalize(vD); float h = d.y;
        vec3 c = mix(uLow, uMid, smoothstep(-0.12, 0.26, h)); c = mix(c, uTop, smoothstep(0.16, 0.72, h));
        vec3 g = floor(d * 95.0); float r = hash(g); vec3 f = fract(d * 95.0) - 0.5;
        float tw = 0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 40.0);
        c += vec3(0.95,0.97,1.0) * step(0.985, r) * smoothstep(0.34, 0.0, length(f)) * uStars * tw * smoothstep(0.02, 0.35, h) * 1.6;
        float m = dot(d, uMoon);
        c += uSun * (smoothstep(0.9968, 0.9976, m) * 1.05 + pow(max(m, 0.0), 220.0) * 0.4 + pow(max(m, 0.0), 14.0) * 0.16);
        float a = atan(d.x, -d.z), band = sin(a * 5.0 + sin(a * 11.0 + uTime * 0.25) * 0.7 + uTime * 0.12);
        float cur = exp(-pow((h - 0.34 - band * 0.07) * 7.0, 2.0)) * (0.6 + 0.4 * sin(a * 46.0 + uTime));
        c += (vec3(0.18,0.95,0.62) * cur + vec3(0.45,0.3,0.95) * exp(-pow((h - 0.5 - band * 0.08) * 6.0, 2.0)) * 0.5) * uAurora * 0.55;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ==================== THE WORLD ====================
export function createWorld(canvas, { reducedMotion = false } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.1, 700);
  scene.fog = new T.Fog('#000', 34, 128);
  const hemi = new T.HemisphereLight('#fff', '#444', 1.5), sun = new T.DirectionalLight('#fff', 1.8);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 16, bottom: -9, near: 1, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(hemi, sun, sun.target);

  const sky = new T.Mesh(new T.SphereGeometry(500, 32, 20), skyMaterial());
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // Mountains sink and clouds stay below: both show how high the climber is.
  const hills = (() => {
    const g = new Shape(), n = 46;
    for (const [rad, top, k, seed] of [[330, 74, 0.55, 1], [270, 46, 0.38, 9]]) for (let i = 0; i < n; i++) {
      const a = i => (i / n) * Math.PI * 2, p = (i, y) => [Math.cos(a(i)) * rad, y, Math.sin(a(i)) * rad];
      const y = i => top * (0.35 + 0.65 * rand((i % n) * 3.7 + seed)) * (i % 2 ? 1 : 0.45);
      g.quad(p(i, -160), p(i + 1, -160), p(i + 1, y(i + 1)), p(i, y(i)), [k, k, k + 0.04]);
    }
    const m = new T.Mesh(g.build(), new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = -9; scene.add(m);
    return m;
  })();
  const CLOUDS = 130, puff = (() => {
    const g = new Shape();
    for (const [x, y, z, r] of [[0, 0, 0, 1], [0.85, -0.18, 0.2, 0.68], [-0.88, -0.14, -0.12, 0.74], [0.25, 0.3, -0.5, 0.62], [-0.3, 0.1, 0.62, 0.6]]) {
      const ball = new T.IcosahedronGeometry(r, 1).toNonIndexed().attributes.position;
      for (let i = 0; i < ball.count; i++) { const v = Math.max(-0.42 * r, ball.getY(i)); g.p.push(ball.getX(i) + x, v + y, ball.getZ(i) + z); g.c.push(1, 1, 1); g.g.push(0, 0, 0); }
    }
    return g.build();
  })();
  const clouds = new T.InstancedMesh(puff, new T.MeshLambertMaterial({ flatShading: true, fog: false }), CLOUDS);
  clouds.frustumCulled = false; scene.add(clouds);
  const cloudData = Array.from({ length: CLOUDS }, (_, i) => ({ a: rand(i) * Math.PI * 2, r: R + 24 + rand(i + 50) ** 1.4 * 190, d: 17 + rand(i + 99) * 15, w: 4 + rand(i + 7) * 11, t: rand(i + 3) * 9 }));

  const stone = stoneMaterial();
  const inst = (geo, n, mat = stone, shadow = true) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.receiveShadow = shadow; m.count = 0; scene.add(m); return m; };
  const road = inst(roadGeometry(), VISIBLE + 2);
  const walls = [inst(wallGeometry(1), VISIBLE), inst(wallGeometry(2), VISIBLE)];
  const ribs = inst(ribGeometry(), VISIBLE);
  const clothMat = stoneMaterial({ color: '#e4574c', side: T.DoubleSide });
  const cloth = inst(clothGeometry(), VISIBLE, clothMat);
  const slabs = inst(slabGeometry(), STEPS * 3, stoneMaterial()); slabs.castShadow = true;
  for (let i = 0; i < STEPS * 3; i++) slabs.setColorAt(i, new T.Color(1, 1, 1));

  // Soft halos round the lamps, sparks, and floating golden-cyan arcane runes beside the high-altitude stairs.
  const halos = new Sparks(VISIBLE * 2 + 8), HALO = new T.Color('#ff9d3f').multiplyScalar(0.55);
  scene.add(halos.points);
  const sparks = new Sparks(520); scene.add(sparks.points);
  const MOTES = 48, MOTE_SPAN = 88;
  const moteGeo = new T.IcosahedronGeometry(0.16, 0);
  const moteMat = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.82, blending: T.AdditiveBlending, depthWrite: false });
  const motes = new T.InstancedMesh(moteGeo, moteMat, MOTES);
  motes.frustumCulled = false; scene.add(motes);
  const moteGold = new T.Color('#ffd970'), moteCyan = new T.Color('#5ce1ff'), moteHot = new T.Color('#fff1a6'), moteCol = new T.Color(), moteScale = new T.Vector3();
  const warmGateGold = new T.Color('#ffd87a');
  const moteData = Array.from({ length: MOTES }, (_, i) => {
    const outer = i % 3 !== 0, baseCol = i % 2 === 0 ? moteGold : moteCyan;
    motes.setColorAt(i, baseCol);
    return {
      offset: (i / MOTES) * MOTE_SPAN,
      lat: outer ? HALF + 1.0 + rand(i * 11 + 3) * 6.5 : -HALF + 0.55 + rand(i * 13 + 7) * 1.9,
      h: outer ? 1.2 + rand(i * 17 + 5) * 6.4 : 4.2 + rand(i * 19 + 9) * 5.6,
      phase: rand(i * 23 + 1) * 6.283,
      spin: (0.7 + rand(i * 29 + 2) * 1.4) * (i % 2 ? 1 : -1),
      size: 0.65 + rand(i * 31 + 4) * 0.85,
      r: baseCol.r, g: baseCol.g, b: baseCol.b,
    };
  });

  const gates = buildGates(renderer); scene.add(gates.group);
  const climber = buildClimber({ reducedMotion }); scene.add(climber.root);
  const glow = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShaderMaterial({ // the climber's own pool of light on the stairs
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uFever: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uFever; void main(){ float d = length(vUv - 0.5) * 2.0; vec3 col = mix(vec3(1.0,0.72,0.38), vec3(1.0,0.88,0.48), uFever); gl_FragColor = vec4(col * pow(max(0.0, 1.0 - d), mix(2.0, 1.65, uFever)) * mix(0.32, 0.58, uFever), 1.0); }',
  }));
  const glowHold = new T.Group(); glow.rotation.x = -Math.PI / 2 + Math.atan(SLOPE); glowHold.add(glow); scene.add(glowHold);

  // Glowing ground landing guide ring: shrinks and brightens cleanly as the climber descends toward touchdown.
  const landingGuide = new T.Group();
  const landingTilt = new T.Group();
  landingTilt.rotation.x = Math.atan(SLOPE);
  const landingRingGeo = new T.TorusGeometry(0.62, 0.045, 8, 28);
  const landingRingMat = new T.MeshBasicMaterial({ color: '#5ce1ff', transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
  const landingRing = new T.Mesh(landingRingGeo, landingRingMat);
  landingRing.rotation.x = Math.PI / 2;
  const landingDiscGeo = new T.CylinderGeometry(0.56, 0.56, 0.02, 20);
  const landingDiscMat = new T.MeshBasicMaterial({ color: '#ffd87a', transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false });
  const landingDisc = new T.Mesh(landingDiscGeo, landingDiscMat);
  landingTilt.add(landingRing, landingDisc);
  landingGuide.add(landingTilt);
  landingGuide.visible = false;
  scene.add(landingGuide);
  const guideCyan = new T.Color('#5ce1ff'), guideGold = new T.Color('#ffe07a');

  // Preallocated 3D rain streaks around the climber + cool storm fog / distant lightning colors.
  const RAIN_COUNT = 92;
  const rainGeo = new T.BoxGeometry(0.022, 0.75, 0.022);
  const rainMat = new T.MeshBasicMaterial({ color: '#c0e0ff', transparent: true, opacity: 0.44, blending: T.AdditiveBlending, depthWrite: false });
  const rainMesh = new T.InstancedMesh(rainGeo, rainMat, RAIN_COUNT);
  rainMesh.frustumCulled = false; rainMesh.visible = false; rainMesh.count = RAIN_COUNT;
  scene.add(rainMesh);
  const rainData = Array.from({ length: RAIN_COUNT }, (_, i) => ({
    ds: -6 + rand(i * 13 + 1) * 40,
    lat: -8.5 + rand(i * 17 + 3) * 17,
    h: rand(i * 19 + 5) * 16,
    speed: 19 + rand(i * 23 + 7) * 10,
    len: 0.75 + rand(i * 29 + 11) * 0.55,
  }));
  const rainScale = new T.Vector3();
  const stormTop = new T.Color('#091126'), stormMid = new T.Color('#1c2d4d'), stormLow = new T.Color('#425a7a');
  const stormFog = new T.Color('#1a2946'), stormSky = new T.Color('#7898c8'), lightningCol = new T.Color('#d8eeff');
  const CAM_VIEWS = {
    chase: { back: [7.6, 8.6], high: [4.2, 4.9], ahead: 8.0, lookY: [0.9, 0.4], lat: [0.55, 0.72], fov: 0 },
    close: { back: [4.9, 5.7], high: [2.6, 3.1], ahead: 10.5, lookY: [1.7, 1.4], lat: [0.78, 0.86], fov: 6 },
    high:  { back: [10.4, 11.4], high: [7.4, 8.4], ahead: 12.5, lookY: [0.1, -0.2], lat: [0.36, 0.5], fov: -4 },
  };

  // Coins and things to jump over.
  const coinGeo = new T.CylinderGeometry(0.42, 0.42, 0.12, 14); coinGeo.rotateX(Math.PI / 2);
  const coinMesh = new T.InstancedMesh(coinGeo, new T.MeshLambertMaterial({ color: '#ffc42e', emissive: '#a86400' }), 60);
  coinMesh.frustumCulled = false; coinMesh.castShadow = true; coinMesh.count = 0; scene.add(coinMesh);
  let coins = [], books = [], arches = [];
  const bookGeo = new T.BoxGeometry(1, 1, 1), pageMat = new T.MeshLambertMaterial({ color: '#f3e8cf' });
  const covers = ['#c2453d', '#2f6db5', '#2f8f6b', '#d99a2b', '#7a54b8'].map(c => new T.MeshLambertMaterial({ color: c }));
  const archPostMat = new T.MeshLambertMaterial({ color: '#454e75' });
  const archBeamMat = new T.MeshLambertMaterial({ color: '#b83244', emissive: '#380b12' });
  const archTrimMat = new T.MeshLambertMaterial({ color: '#ffd166', emissive: '#6e4a00' });
  const archChevronGeo = (() => {
    const pos = [], norm = [], idx = [];
    const tm = new T.Matrix4(), tq = new T.Quaternion(), ts = new T.Vector3(1, 1, 1), tp = new T.Vector3(), zAxis = new T.Vector3(0, 0, 1);
    const addStrip = (x, y, z, w, h, d, rz) => {
      const box = new T.BoxGeometry(w, h, d);
      tm.compose(tp.set(x, y, z), tq.setFromAxisAngle(zAxis, rz), ts);
      box.applyMatrix4(tm);
      const base = pos.length / 3, pa = box.attributes.position, na = box.attributes.normal, ia = box.index;
      for (let i = 0; i < pa.count; i++) { pos.push(pa.getX(i), pa.getY(i), pa.getZ(i)); norm.push(na.getX(i), na.getY(i), na.getZ(i)); }
      for (let i = 0; i < ia.count; i++) idx.push(base + ia.getX(i));
      box.dispose();
    };
    const addV = (x, y, L, t, ang) => {
      const cx = (L * 0.5) * Math.cos(ang) - (t * 0.5) * Math.sin(ang);
      addStrip(x - cx, y, 0.21, L, t, 0.05, -ang);
      addStrip(x + cx, y, 0.21, L, t, 0.05, ang);
    };
    addV(0, 0.13, 0.44, 0.095, 0.62);
    addV(0, -0.13, 0.44, 0.095, 0.62);
    addV(-0.82, 0, 0.4, 0.1, 0.65);
    addV(0.82, 0, 0.4, 0.1, 0.65);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
    g.setIndex(idx);
    return g;
  })();
  function bookStack(s, lane, seed) {
    const g = new T.Group();
    let y = 0;
    for (let i = 0; i < 3; i++) {
      const w = 2.5 - rand(seed + i) * 0.5, h = 0.3 + rand(seed + i * 5) * 0.08, one = new T.Group();
      const cover = new T.Mesh(bookGeo, covers[Math.floor(rand(seed * 3 + i * 7) * 5)]); cover.scale.set(w, h, 1.25);
      const pages = new T.Mesh(bookGeo, pageMat); pages.scale.set(w - 0.1, h - 0.12, 1.3);
      cover.castShadow = true; one.add(cover, pages);
      one.position.y = y + h / 2; one.rotation.y = (rand(seed + i * 11) - 0.5) * 0.3; y += h; g.add(one);
    }
    place(g, s, LANES[lane], RISE);
    scene.add(g);
    return { s, lane, g, hit: false, cleared: false };
  }
  function archBeam(s, lane) {
    const g = new T.Group();
    for (const sx of [-1.32, 1.32]) {
      const post = new T.Mesh(bookGeo, archPostMat);
      post.scale.set(0.22, 2.45, 0.24);
      post.position.set(sx, 1.225, 0);
      post.castShadow = true;
      g.add(post);
    }
    const bar = new T.Group();
    const beam = new T.Mesh(bookGeo, archBeamMat);
    beam.scale.set(2.84, 0.78, 0.38);
    beam.castShadow = true;
    const trimTop = new T.Mesh(bookGeo, archTrimMat);
    trimTop.scale.set(2.94, 0.13, 0.44);
    trimTop.position.y = 0.42;
    const trimBot = new T.Mesh(bookGeo, archTrimMat);
    trimBot.scale.set(2.94, 0.13, 0.44);
    trimBot.position.y = -0.42;
    const chevron = new T.Mesh(archChevronGeo, archTrimMat);
    bar.add(beam, trimTop, trimBot, chevron);
    bar.position.y = 1.9;
    g.add(bar);
    place(g, s, LANES[lane], RISE);
    scene.add(g);
    return { s, lane, g, bar, hit: false, cleared: false };
  }

  // ---------- state ----------
  const cur = {}, want = {}, C = k => [k, new T.Color()];
  for (const k of ['top', 'mid', 'low', 'fog', 'sky', 'ground', 'sun', 'cloth']) { cur[k] = C(k)[1]; want[k] = C(k)[1]; }
  function setMood(n, now = false) {
    const m = MOODS[Math.max(1, Math.min(5, n)) - 1];
    for (const k in want) if (want[k].isColor) want[k].set(m[k]);
    for (const k of ['power', 'stars', 'aurora']) want[k] = m[k];
    if (now) for (const k in want) { if (want[k].isColor) cur[k].copy(want[k]); else cur[k] = want[k]; }
  }
  setMood(1, true);

  const gaps = new Map();                 // segment number -> { build: null | time, fall: null | time }
  let time = 0, camS = 0, camLat = 0, shake = 0, fov = 60, feverGlow = 0, moteDrift = 0, lastSeg = null, dirty = true, inset = { top: 0, bottom: 0 }, W = 1, H = 1, ratio = 1, orbit = 0, gateAt = 0;
  let weatherMode = 'clear', rainMix = 0, lightning = 0, lightningTimer = 4.5, justLanded = false;
  let cameraView = 'chase', camReady = false, camBack = 7.6, camHigh = 4.2, camAhead = 8, camLookY = 0.9, camLatMix = 0.55, camFovOff = 0;
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), one = new T.Vector3(1, 1, 1), up = new T.Vector3(0, 1, 0), e3 = new T.Euler(), cloudScale = new T.Vector3();
  const segMatrix = k => m4.compose(v3.set(0, k * SEG * SLOPE, 0), q4.setFromAxisAngle(up, (k * SEG) / R), one);

  function layRoad(s) {
    const k0 = Math.floor((s - 13) / SEG);
    if (k0 === lastSeg && !dirty) return;
    lastSeg = k0; dirty = false;
    let r = 0, rib = 0, cl = 0, halo = 0;
    const w = [0, 0];
    for (let k = k0; k < k0 + VISIBLE; k++) {
      segMatrix(k);
      if (!gaps.has(k)) road.setMatrixAt(r++, m4);
      const v = ((k % 2) + 2) % 2; walls[v].setMatrixAt(w[v]++, m4);
      if (((k % 3) + 3) % 3 === 0 && !gaps.has(k) && !gaps.has(k - 1)) ribs.setMatrixAt(rib++, m4);
      if (((k % 2) + 2) % 2 === 0) cloth.setMatrixAt(cl++, m4);
      const put = (ls, ll, lh) => { const p = at(k * SEG + ls, ll, (k * SEG + ls) * SLOPE + lh); halos.pos.set(p, halo * 3); halos.col.set([HALO.r, HALO.g, HALO.b], halo * 3); halos.size[halo++] = 3.4; };
      if (!gaps.has(k)) put(6, HALF + 0.25, 2.95);
      put(0, -HALF + 0.9, 4.1);
    }
    for (; halo < halos.max; halo++) halos.size[halo] = 0;
    for (const n of ['position', 'color', 'size']) halos.points.geometry.attributes[n].needsUpdate = true;
    [[road, r], [walls[0], w[0]], [walls[1], w[1]], [ribs, rib], [cloth, cl]].forEach(([m, n]) => { m.count = n; m.instanceMatrix.needsUpdate = true; });
  }

  // The missing stairs: 30 stones that fly in (right linker) or rise a little and drop (wrong linker).
  const ease = t => 1 - (1 - t) ** 3, tint = new T.Color();
  function moveSlabs() {
    let n = 0;
    for (const [k, gap] of gaps) {
      if (!gap.build && !gap.fall) continue;
      for (let i = 0; i < STEPS; i++) for (let j = 0; j < 3; j++) {
        const id = i * 3 + j, a = rand(id + k), b = rand(id * 2.3 + k), late = i * 0.055 + a * 0.12;
        let t, dy, dx, tilt, hot = 0;
        if (gap.build) {
          // Every stone is in place just before the climber's foot needs it (15 to 19 units a second from the gate).
          const lands = 0.13 + i * 0.066 + a * 0.03, leaves = Math.max(0, lands - 0.5);
          t = Math.max(0, Math.min(1, (time - gap.build - leaves) / (lands - leaves)));
          if (t <= 0) continue;
          const o = 1 - ease(t);
          dy = -o * (3 + a * 6) + Math.sin(t * Math.PI) * 2.4 * b; dx = o * ((b > 0.5 ? 5 : -5) + (b - 0.5) * 12); tilt = o * (a - 0.5) * 7; hot = o;
        } else {
          if (i > 4) continue;
          t = time - gap.fall - late;
          if (t <= 0 || t > 2.2) continue;
          const rise = ease(Math.min(1, t / 0.35)), drop = Math.max(0, t - 0.5);
          dy = -(1 - rise) * 7 - drop * drop * 16; dx = (b - 0.5) * (1 - rise) * 6; tilt = (a - 0.5) * (drop * 5 + (1 - rise) * 3);
        }
        const s = k * SEG + i * STEP, p = at(s, (j - 1) * ((HALF * 2) / 3) + dx, k * SEG * SLOPE + (i + 1) * RISE + dy);
        // Slab geometry is built at the road's zero angle, so take that offset out before turning it.
        q4.setFromAxisAngle(up, s / R); v3.set(R, 0, 0).applyQuaternion(q4);
        const turn = new T.Quaternion().setFromEuler(e3.set(tilt, 0, tilt * 0.6));
        m4.makeTranslation(-R, 0, 0).premultiply(new T.Matrix4().makeRotationFromQuaternion(turn)).premultiply(new T.Matrix4().makeRotationFromQuaternion(q4));
        m4.setPosition(v3.set(m4.elements[12] + p[0], m4.elements[13] + p[1], m4.elements[14] + p[2]));
        slabs.setColorAt(n, tint.setRGB(1 + hot * 2.2, 1 + hot * 1.1, 1 - hot * 0.4)); // golden while it flies, plain stone once it lies still
        slabs.setMatrixAt(n++, m4);
      }
    }
    slabs.count = n; slabs.instanceMatrix.needsUpdate = true;
    if (slabs.instanceColor) slabs.instanceColor.needsUpdate = true;
  }

  // A phone needs a moment to prepare each kind of material the first time it is drawn. Bridge stones, coins and books
  // are drawn once, invisibly small, behind the title, so the first right answer does not freeze the run.
  let warm = false;
  function prepare(s) {
    warm = true;
    const had = [slabs.count, coinMesh.count], b = bookStack(s + 8, 1, 1), a = archBeam(s + 11, 1);
    m4.makeScale(0, 0, 0); slabs.setMatrixAt(0, m4); coinMesh.setMatrixAt(0, m4);
    slabs.count = Math.max(1, had[0]); coinMesh.count = Math.max(1, had[1]);
    slabs.instanceMatrix.needsUpdate = coinMesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
    [slabs.count, coinMesh.count] = had; scene.remove(b.g); scene.remove(a.g);
  }

  const world = {
    renderer, camera, LANES,
    get time() { return time; },
    // Gates always stand just before a segment that is taken out.
    gateSpot: s => (Math.floor(s / SEG) + 1) * SEG - 3,
    setMood,
    setGates(s, texts) {
      gateAt = s;
      place(gates.group, s, 0, RISE * 0.6);
      gates.group.visible = true;
      gates.lanes.forEach((l, i) => {
        drawSign(l.sign, texts[i], LANE_COLORS[i]);
        l.veil.material.uniforms.uColor.value.set(LANE_COLORS[i]);
        l.archColor.set(LANE_COLORS[i]);
        l.arch.material.emissive.set(LANE_COLORS[i]);
        l.arch.material.emissiveIntensity = 0.12;
        l.arch.scale.set(1, 1, 1);
        l.power = 0.6; l.want = 0.6; l.pick = 0; l.wantPick = 0; l.warmMix = 1; l.faded = false;
      });
    },
    hideGates() { gates.group.visible = false; },
    pickGate(i) {
      gates.lanes.forEach((l, k) => {
        l.want = i < 0 ? 0.6 : k === i ? 1.75 : 0.3;
        l.wantPick = i < 0 ? 0 : k === i ? 1 : 0;
      });
    },
    openGap(s) { gaps.set(Math.floor(s / SEG) + 1, { build: null, fall: null }); dirty = true; },
    bridge(s) { const g = gaps.get(Math.floor(s / SEG) + 1); if (g) { g.build = time; g.fall = null; } },
    crumble(s) { const g = gaps.get(Math.floor(s / SEG) + 1); if (g) g.fall = time; },
    // Once the climber is well past, the loose stones become ordinary stairs again.
    closeGaps(s) { for (const k of [...gaps.keys()]) if ((k + 1) * SEG < s - 1) { gaps.delete(k); dirty = true; } },
    verdict(lane, right) {
      gates.lanes.forEach((l, i) => {
        l.warmMix = 0;
        if (i === right) {
          l.want = 1.9; l.wantPick = 1;
          l.veil.material.uniforms.uColor.value.set('#ffd76a');
          l.archColor.set('#ffd76a');
        } else {
          l.want = i === lane ? 1.3 : 0;
          l.wantPick = i === lane ? 0.65 : 0;
          if (i === lane) { l.veil.material.uniforms.uColor.value.set('#ff3d4f'); l.archColor.set('#ff3d4f'); }
          else l.faded = true;
        }
      });
    },
    setCoins(list) { coins = list.map(c => ({ ...c, taken: false })); },
    setBooks(list) { books.forEach(b => scene.remove(b.g)); books = list.map((b, i) => bookStack(b.s, b.lane, b.s + i)); },
    setArches(list) { arches.forEach(a => scene.remove(a.g)); arches = list.map(a => archBeam(a.s, a.lane)); },
    get coins() { return coins; }, get books() { return books; }, get arches() { return arches; },
    kick(b) { b.hit = true; b.v = [(rand(b.s) - 0.5) * 5, 6, 0]; b.t = 0; },
    knockArch(a) { a.hit = true; a.t = 0; },
    jump: () => climber.jump(),
    land() { climber.land(); justLanded = true; },
    setWeather(mode) { weatherMode = mode === 'rain' ? 'rain' : 'clear'; },
    get weather() { return weatherMode; },
    setCameraView(mode) { cameraView = mode === 'close' || mode === 'high' ? mode : 'chase'; },
    get cameraView() { return cameraView; },
    burst(s, lat, h, color, n, power = 5, size = 0.7, gravity = 7) {
      const c = new T.Color(color), p = new T.Vector3(...at(s, lat, s * SLOPE + h)), v = new T.Vector3();
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), k = power * (0.35 + Math.random() * 0.8);
        sparks.add(p, v.set(Math.cos(a) * r * k, z * k + power * 0.4, Math.sin(a) * r * k), c, size * (0.5 + Math.random()), 0.5 + Math.random() * 0.6, gravity);
      }
    },
    shake(k) { if (!reducedMotion) shake = Math.max(shake, k); },
    setInset(top, bottom) { inset = { top, bottom }; },
    resize(w, h, dpr) {
      W = w; H = h; ratio = dpr;
      renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
      camera.aspect = w / h;
    },
    lowerQuality() {
      if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); return true; }
      if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); return true; }
      return false;
    },
    // view: { s, lat, h, vy, speed, pull, mode, title, sprint, fever }
    update(dt, view) {
      time += dt;
      for (const k in want) { if (want[k].isColor) cur[k].lerp(want[k], Math.min(1, dt * 0.9)); else cur[k] += (want[k] - cur[k]) * Math.min(1, dt * 0.9); }
      rainMix += ((weatherMode === 'rain' ? 1 : 0) - rainMix) * Math.min(1, dt * (reducedMotion ? 8 : 2.4));
      if (weatherMode === 'rain' && !reducedMotion) {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightning = 0.25 + rand(Math.floor(time * 13) + 19) * 0.14;
          lightningTimer = 7.5 + rand(Math.floor(time * 7) + 41) * 7.5;
        }
      }
      lightning = Math.max(0, lightning - dt * 1.15);
      const gleam = lightning * rainMix;

      const su = sky.material.uniforms;
      su.uTop.value.copy(cur.top); su.uMid.value.copy(cur.mid); su.uLow.value.copy(cur.low); su.uSun.value.copy(cur.sun);
      su.uStars.value = cur.stars; su.uAurora.value = cur.aurora; su.uTime.value = time;
      scene.fog.color.copy(cur.fog); hemi.color.copy(cur.sky); hemi.intensity = 2.1; hemi.groundColor.copy(cur.ground); sun.color.copy(cur.sun); sun.intensity = cur.power;
      if (rainMix > 0.001) {
        su.uTop.value.lerp(stormTop, rainMix * 0.58);
        su.uMid.value.lerp(stormMid, rainMix * 0.55);
        su.uLow.value.lerp(stormLow, rainMix * 0.48);
        su.uStars.value *= 1 - rainMix * 0.72;
        scene.fog.color.lerp(stormFog, rainMix * 0.58);
        hemi.color.lerp(stormSky, rainMix * 0.42);
        sun.intensity = cur.power * (1 - rainMix * 0.26);
        if (gleam > 0.001) {
          su.uMid.value.lerp(lightningCol, gleam * 0.52);
          su.uLow.value.lerp(lightningCol, gleam * 0.45);
          scene.fog.color.lerp(lightningCol, gleam * 0.35);
          hemi.intensity += gleam * 0.9;
        }
      }
      scene.fog.near = 34 - rainMix * 8;
      scene.fog.far = 128 - rainMix * 26;
      clothMat.color.copy(cur.cloth);
      hills.material.color.copy(su.uMid.value).lerp(su.uLow.value, 0.45);
      clouds.material.color.copy(hemi.color).lerp(su.uLow.value, 0.3); clouds.material.emissive.copy(su.uMid.value).multiplyScalar(0.35);

      const { s, lat } = view;
      layRoad(s); moveSlabs();
      feverGlow += ((view.fever ? 1 : 0) - feverGlow) * Math.min(1, dt * 4);
      const feverPulse = feverGlow * (reducedMotion ? 1 : 0.92 + Math.sin(time * 6) * 0.08);
      place(climber.root, s, lat, RISE * 0.6 + view.h);
      climber.pose(dt, { speed: view.speed, pull: view.pull, air: view.h, vy: view.vy || 0, slide: view.slide || 0, fever: feverPulse, mode: view.mode, time });
      if (justLanded) {
        justLanded = false;
        if (!reducedMotion) this.burst(s, lat, 0.18, view.fever ? '#ffe07a' : '#d6e4ff', 6, 2.2, 0.42, 4);
      }
      place(glowHold, s + 0.6, lat, RISE + 0.12); glow.visible = view.mode !== 'teeter';
      glow.material.uniforms.uFever.value = feverPulse; glow.scale.setScalar(1 + feverPulse * 0.22);

      // Glowing ground landing guide ring whenever airborne
      if (view.h > 0.06 && !view.title && view.mode !== 'teeter') {
        landingGuide.visible = true;
        place(landingGuide, s, lat, RISE + 0.06);
        const hNorm = Math.min(1, view.h / 1.75), near = 1 - hNorm;
        const ringScale = 0.72 + hNorm * 0.64;
        landingTilt.scale.set(ringScale, 1, ringScale);
        landingRingMat.opacity = 0.38 + near * 0.57;
        landingDiscMat.opacity = 0.11 + near * 0.27;
        landingRingMat.color.copy(guideCyan).lerp(guideGold, Math.min(1, near * 0.65 + feverGlow * 0.5));
        landingDiscMat.color.copy(guideCyan).lerp(guideGold, Math.min(1, 0.35 + near * 0.55 + feverGlow * 0.5));
      } else {
        landingGuide.visible = false;
      }

      // Sleek 3D diagonal raindrop streaks around the climber
      if (rainMix > 0.01) {
        rainMesh.visible = true;
        rainMat.opacity = 0.46 * rainMix * (reducedMotion ? 0.6 : 1);
        const rainStep = reducedMotion ? dt * 0.08 : dt;
        const driftS = 3.2 + view.speed * 0.22;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const d = rainData[i];
          if (rainStep > 0) {
            d.h -= d.speed * rainStep;
            d.ds -= driftS * rainStep;
            d.lat -= 1.8 * rainStep;
            if (d.h < 0) d.h += 16;
            if (d.ds < -6) d.ds += 40;
            if (d.lat < -8.5) d.lat += 17;
          }
          const rs = s + d.ds, ang = rs / R, rad = R + d.lat;
          v3.set(rad * Math.cos(ang), rs * SLOPE + d.h, -rad * Math.sin(ang));
          e3.set(-0.14, ang, -0.16);
          q4.setFromEuler(e3);
          rainScale.set(1, d.len * (0.5 + 0.5 * rainMix), 1);
          m4.compose(v3, q4, rainScale);
          rainMesh.setMatrixAt(i, m4);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      } else {
        rainMesh.visible = false;
      }
      if (view.speed > 6 && view.h === 0 && Math.random() < dt * (view.slide > 0.1 || view.fever ? 28 : 14)) this.burst(s - 0.3, lat, 0.25, view.slide > 0.1 || view.fever ? '#ffd76a' : '#8f7f6a', 1, 0.9, 0.5, 1);
      if ((view.sprint || view.fever || view.speed > 17) && !reducedMotion && Math.random() < dt * (view.fever ? 26 : 18)) this.burst(s + 9, lat + (Math.random() - 0.5) * 5.2, 0.7 + Math.random() * 2.6, view.fever ? '#ffea80' : '#ffd76a', 1, 2.0, 0.48, 0);
      if (Math.random() < dt * 3) this.burst(s + 8 + Math.random() * 26, (Math.random() - 0.5) * 12, 1 + Math.random() * 5, '#ffb45a', 1, 0.5, 0.35, -0.4);

      // gates (gone before a pillar can fill the picture)
      if (s > gateAt + 5.2 && !view.title) gates.group.visible = false;
      if (gates.group.visible) gates.lanes.forEach(l => {
        l.power += (l.want - l.power) * Math.min(1, dt * 9);
        l.pick += (l.wantPick - l.pick) * Math.min(1, dt * 10);
        const u = l.veil.material.uniforms; u.uTime.value = time; u.uPower.value = l.power;
        const breath = reducedMotion ? 0 : Math.sin(time * 5.2) * 0.022 * l.pick;
        const big = 1 + Math.max(0, l.power - 0.6) * 0.12 + breath * 0.7; l.board.scale.setScalar(big);
        l.arch.material.emissive.copy(l.archColor).lerp(warmGateGold, l.warmMix * l.pick * 0.42);
        l.arch.material.emissiveIntensity = (l.faded ? 0.03 : 0.12) + l.pick * (1.18 + (reducedMotion ? 0 : Math.sin(time * 5.2) * 0.18));
        l.arch.scale.set(1 + l.pick * 0.035 + breath, 1 + l.pick * 0.02 + breath * 0.5, 1 + l.pick * 0.14 + breath * 1.4);
        const near = Math.max(0, Math.min(1, (gateAt - s - 5) / 7));
        l.board.material.opacity = view.title ? 1 : near * (l.faded ? 0.35 : 1); l.board.visible = view.title || near > 0.01;
        if (s > gateAt + 0.4 && view.mode !== 'teeter') { l.want = 0; l.wantPick = 0; l.power *= Math.max(0, 1 - dt * 9); }
      });
      // floating golden-cyan arcane runes / star motes beside the staircase (accelerate into golden speed-sparks in Fever)
      moteDrift += reducedMotion ? 0 : dt * (1.1 + feverGlow * 14.5);
      for (let i = 0; i < MOTES; i++) {
        const m = moteData[i];
        const rel = (((m.offset - moteDrift - (s - 10)) % MOTE_SPAN) + MOTE_SPAN) % MOTE_SPAN;
        const ms = s - 10 + rel;
        const edge = Math.min(1, rel / 6, (MOTE_SPAN - rel) / 10);
        const bob = reducedMotion ? 0 : Math.sin(time * 1.45 + m.phase) * 0.45 * (1 - feverGlow * 0.55);
        const sway = reducedMotion ? 0 : Math.cos(time * 0.95 + m.phase) * 0.35 * (1 - feverGlow * 0.65);
        const ang = ms / R, rad = R + m.lat + sway;
        v3.set(rad * Math.cos(ang), ms * SLOPE + m.h + bob, -rad * Math.sin(ang));
        const spinX = reducedMotion ? m.phase : time * m.spin * 0.6 + m.phase;
        const spinY = reducedMotion ? 0 : time * m.spin * 0.7;
        const spinZ = reducedMotion ? m.phase : time * m.spin * 0.8 + m.phase;
        e3.set((1 - feverGlow) * spinX, ang + (1 - feverGlow) * spinY, spinZ);
        q4.setFromEuler(e3);
        const sz = m.size * edge;
        moteScale.set(sz * (1 - feverGlow * 0.35), sz * (1.35 - feverGlow * 0.68), sz * (1 + (reducedMotion ? feverGlow * 0.6 : feverGlow * 5.2)));
        m4.compose(v3, q4, moteScale);
        motes.setMatrixAt(i, m4);
        const tw = reducedMotion ? 0.92 : 0.74 + 0.26 * Math.sin(time * 2.8 + m.phase);
        moteCol.setRGB(m.r, m.g, m.b).lerp(moteHot, feverGlow * 0.88).multiplyScalar(tw * (1 + feverGlow * 0.45));
        motes.setColorAt(i, moteCol);
      }
      motes.instanceMatrix.needsUpdate = true;
      if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
      // coins and books
      let n = 0;
      for (const c of coins) {
        if (c.taken || c.s < s - 8 || c.s > s + 110) continue;
        const p = at(c.s, c.lat, c.s * SLOPE + RISE + 1.05 + (c.h || 0) + Math.sin(time * 3 + c.s) * 0.1);
        m4.compose(v3.set(p[0], p[1], p[2]), q4.setFromAxisAngle(up, time * 3.2 + c.s * 0.3), one);
        if (n < 60) coinMesh.setMatrixAt(n++, m4);
      }
      coinMesh.count = n; coinMesh.instanceMatrix.needsUpdate = true;
      for (const b of books) if (b.hit) { b.t += dt; b.g.position.y += (6 - b.t * 20) * dt; b.g.rotation.x += dt * 5; b.g.rotation.z += dt * 3 * (b.v[0] > 0 ? 1 : -1); b.g.visible = b.t < 1.2; }
      for (const a of arches) if (a.hit) { a.t += dt; a.bar.position.y += (7 - a.t * 14) * dt; a.bar.rotation.x -= dt * 6; a.bar.visible = a.t < 1.1; }
      sparks.update(dt);

      // clouds and hills
      const y = s * SLOPE;
      cloudData.forEach((c, i) => {
        const a = c.a + time * 0.004;
        m4.compose(v3.set(Math.cos(a) * c.r, y - c.d + Math.sin(time * 0.3 + c.t) * 0.6, -Math.sin(a) * c.r), q4.setFromAxisAngle(up, c.t), cloudScale.set(c.w, c.w * 0.62, c.w * 0.85));
        clouds.setMatrixAt(i, m4);
      });
      clouds.instanceMatrix.needsUpdate = true;

      // camera: behind and above the climber (chase / close / high views); on the title screen it drifts round in front of the gates
      const tall = camera.aspect < 0.8, ti = tall ? 1 : 0, k = Math.min(1, dt * 7);
      camS = view.title ? s : camS + (s - camS) * Math.min(1, dt * 14);
      if (Math.abs(s - camS) > 6) camS = s;
      camLat += (lat - camLat) * k;
      orbit += dt;
      const preset = CAM_VIEWS[cameraView] || CAM_VIEWS.chase;
      const wantBack = view.title ? (tall ? 8.2 : 7.4) : preset.back[ti];
      const wantHigh = view.title ? 2.5 : preset.high[ti];
      const wantAhead = view.title ? 8 : preset.ahead;
      const wantLookY = view.title ? 3.0 : preset.lookY[ti];
      const wantLatMix = view.title ? (tall ? 0.72 : 0.55) : preset.lat[ti];
      const wantFovOff = view.title ? 0 : preset.fov;
      const cl = !camReady || reducedMotion ? 1 : Math.min(1, dt * 5.5);
      camReady = true;
      camBack += (wantBack - camBack) * cl;
      camHigh += (wantHigh - camHigh) * cl;
      camAhead += (wantAhead - camAhead) * cl;
      camLookY += (wantLookY - camLookY) * cl;
      camLatMix += (wantLatMix - camLatMix) * cl;
      camFovOff += (wantFovOff - camFovOff) * cl;

      const back = camBack, high = camHigh - (view.slide || 0) * 0.45;
      const side = view.title && !reducedMotion ? Math.sin(orbit * 0.22) * 1.6 + 1.3 : 0;
      const eye = at(camS - back, camLat * camLatMix + side, (camS - back) * SLOPE + high + view.h * 0.25);
      const look = at(camS + camAhead, camLat * 0.45 + (view.title ? -0.6 : 0), (camS + camAhead) * SLOPE + camLookY);
      shake = Math.max(0, shake - dt * 1.6);
      const j = shake * shake * 0.5;
      camera.position.set(eye[0] + (Math.random() - 0.5) * j, eye[1] + (Math.random() - 0.5) * j, eye[2] + (Math.random() - 0.5) * j);
      camera.lookAt(look[0], look[1], look[2]);
      const wantFov = (tall ? 72 : 56) + camFovOff + (reducedMotion ? 0 : view.sprint ? 16 : (view.fever ? 5 : 0) + Math.max(0, view.speed - 11) * 0.85);
      fov += (wantFov - fov) * Math.min(1, dt * 5);
      camera.fov = fov;
      // Shift the picture so the climber stays in the free space between the sentence and the buttons.
      camera.setViewOffset(W, H, 0, -(inset.top - inset.bottom) * 0.5, W, H);
      camera.updateProjectionMatrix();
      sky.position.copy(camera.position); sky.rotation.y = (s / R) * 0.985;
      hills.position.set(camera.position.x, camera.position.y - 34 - Math.min(70, y * 0.22), camera.position.z);
      sparks.uScale.value = halos.uScale.value = (H * ratio) / (2 * Math.tan((fov * Math.PI) / 360));
      const a = s / R, c = climber.root.position;
      sun.position.set(c.x + Math.cos(a) * 9 + Math.sin(a) * 10, c.y + 19, c.z - Math.sin(a) * 9 + Math.cos(a) * 10); // from behind on the right: it lights the climber's back and the front of the steps
      const ahead = at(s + 3, lat * 0.5, (s + 3) * SLOPE); sun.target.position.set(...ahead);
      if (!warm) prepare(s);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map) m.map.dispose(); m.dispose(); } });
      bookGeo.dispose(); archChevronGeo.dispose(); moteGeo.dispose(); moteMat.dispose(); pageMat.dispose(); archPostMat.dispose(); archBeamMat.dispose(); archTrimMat.dispose();
      landingRingGeo.dispose(); landingRingMat.dispose(); landingDiscGeo.dispose(); landingDiscMat.dispose(); rainGeo.dispose(); rainMat.dispose();
      covers.forEach(m => m.dispose());
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
  return world;
}
