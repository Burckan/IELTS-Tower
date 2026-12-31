// Tests for the shared 3D visuals workshop: bundle whitelist, painted maps, baked occlusion, shaders, builders, camera.
//   node --test build/visuals3d.test.mjs
// Node has no WebGL, so the GLSL is checked as text here. A real compile needs a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../run/three.js';
import * as V from '../run/visuals3d.js';

const source = fs.readFileSync(new URL('../run/visuals3d.js', import.meta.url), 'utf8');
const bundle = fs.readFileSync(new URL('../run/three.js', import.meta.url), 'utf8');
const MAPS = ['ashlar', 'obsidian', 'goldTrim', 'parchment', 'stainedCaustic', 'contactShadow', 'godRay', 'bloomHalo'];
const TILES = MAPS.slice(0, 4), MASKS = MAPS.slice(5);

// Any name the bundle does not export fails at once instead of quietly giving undefined.
const T = new Proxy(THREE, {
  get(target, name) {
    if (typeof name === 'string' && !(name in target)) throw new Error('Not in run/three.js: T.' + name);
    return target[name];
  },
});
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not close to ${b}`);
const disposals = thing => { let n = 0; thing.addEventListener('dispose', () => { n++; }); return () => n; };
const colors = geo => Array.from(geo.attributes.color.array);

// Just enough of a 2D canvas to keep the painted pixels.
function withCanvas(run) {
  globalThis.document = {
    createElement() {
      const canvas = { pixels: null };
      canvas.getContext = () => ({
        createImageData: (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
        putImageData(image) { canvas.pixels = image; },
      });
      return canvas;
    },
  };
  try { return run(); } finally { delete globalThis.document; }
}

test('bundle: every T.* name and every import exists in the live run/three.js', () => {
  const live = new Set(Object.keys(THREE));
  assert.equal(live.size, 41);
  const used = new Set([...source.matchAll(/\bT\.([A-Za-z_$][\w$]*)/g)].map(m => m[1]));
  for (const [, names] of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\/three\.js'/g)) names.split(',').forEach(n => used.add(n.trim()));
  assert.ok(used.size >= 12, 'the scan found the names');
  assert.deepEqual([...used].filter(name => !live.has(name)), []);
  assert.deepEqual([...source.matchAll(/from\s*'([^']+)'/g)].map(m => m[1]), ['./three.js'], 'no other module is loaded');
});

test('house rules: no browser speech, no network address, no Turkish letters, no random or timer', () => {
  assert.ok(!/speechSynthesis/i.test(source));
  assert.ok(!/https?:\/\//i.test(source));
  assert.ok(!/[\u0130\u0131]/.test(source));
  assert.ok(!/Math\.random|requestAnimationFrame|setTimeout|setInterval|Date\.now/.test(source));
});

test('applyFilmicRenderer: tone curve, colour space and soft shadows', () => {
  const r = { shadowMap: { enabled: false, type: null } };
  assert.equal(V.applyFilmicRenderer(T, r), r);
  assert.equal(r.toneMapping, THREE.ACESFilmicToneMapping);
  assert.equal(r.toneMappingExposure, 1.08);
  assert.equal(r.outputColorSpace, THREE.SRGBColorSpace);
  assert.deepEqual(r.shadowMap, { enabled: true, type: THREE.PCFShadowMap });

  const plain = { shadowMap: { enabled: false, type: null } };
  V.applyFilmicRenderer(T, plain, { exposure: 1.3, shadows: false });
  assert.equal(plain.toneMappingExposure, 1.3);
  assert.equal(plain.shadowMap.enabled, false);
  assert.doesNotThrow(() => V.applyFilmicRenderer(T, {}));
});

test('textures: without a 2D canvas every map is null and dispose is safe', () => {
  const none = V.createGothicTextures(T);
  assert.deepEqual(Object.keys(none), [...MAPS, 'dispose']);
  for (const name of MAPS) assert.equal(none[name], null, name);
  none.dispose();

  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  try { assert.equal(V.createGothicTextures(T).ashlar, null, 'a refused context counts as no canvas'); } finally { delete globalThis.document; }
});

test('textures: painted maps tile, keep their colour space, fade to nothing and are freed once', () => {
  const tex = withCanvas(() => V.createGothicTextures(T));
  const at = (name, x, y, c) => { const { data, width } = tex[name].image.pixels; return data[(y * width + x) * 4 + c]; };
  for (const name of MAPS) {
    const { wrapS, wrapT, colorSpace, image } = tex[name], tiled = TILES.includes(name);
    assert.ok(tex[name].isCanvasTexture, name);
    assert.equal(Math.log2(image.pixels.width) % 1, 0, `${name}: power of two`);
    assert.equal(wrapS === 1000 && wrapT === 1000, tiled, `${name}: wrapping`);
    assert.equal(colorSpace === THREE.SRGBColorSpace, !MASKS.includes(name), `${name}: colour space`);
  }

  // Crossing the border must not be a bigger step than crossing the pixels inside the tile.
  for (const name of TILES) {
    const n = tex[name].image.pixels.width;
    const step = (a, b, vertical) => {
      let sum = 0;
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) sum += Math.abs(vertical ? at(name, i, a, c) - at(name, i, b, c) : at(name, a, i, c) - at(name, b, i, c));
      return sum / n / 3;
    };
    for (const vertical of [false, true]) {
      const inside = Array.from({ length: n - 1 }, (_, i) => step(i, i + 1, vertical)).sort((a, b) => a - b);
      const border = step(n - 1, 0, vertical), limit = inside[Math.floor(inside.length * 0.97)] * 1.1;
      assert.ok(border <= limit, `${name} ${vertical ? 'top to bottom' : 'left to right'}: border step ${border.toFixed(2)}, limit ${limit.toFixed(2)}`);
    }
    for (let i = 3; i < tex[name].image.pixels.data.length; i += 4) if (tex[name].image.pixels.data[i] !== 255) assert.fail(`${name}: not opaque`);
  }

  for (const name of ['stainedCaustic', ...MASKS]) {
    const n = tex[name].image.pixels.width;
    for (let i = 0; i < n; i++) for (const [x, y] of [[i, 0], [i, n - 1], [0, i], [n - 1, i]]) assert.equal(at(name, x, y, 3), 0, `${name}: visible border at ${x},${y}`);
  }
  for (const name of ['contactShadow', 'bloomHalo']) {
    const n = tex[name].image.pixels.width, mid = n / 2;
    assert.ok(at(name, mid, mid, 3) >= 250, `${name}: full strength in the middle`);
    for (let x = mid + 1; x < n; x++) assert.ok(at(name, x, mid, 3) <= at(name, x - 1, mid, 3) + 1, `${name}: only fades outwards`);
  }
  assert.equal(at('contactShadow', 64, 64, 0), 0);
  assert.equal(at('bloomHalo', 64, 64, 0), 255);

  const counts = MAPS.map(name => disposals(tex[name]));
  tex.dispose();
  tex.dispose();
  assert.deepEqual(counts.map(count => count()), MAPS.map(() => 1));
});

test('bakeVertexAO: fresh geometry gets valid colours, darker at the foot and underneath', () => {
  for (const geo of [new T.BoxGeometry(1, 2, 1), new T.SphereGeometry(1, 16, 12), new T.CylinderGeometry(0.4, 0.6, 3, 12, 6), new T.TorusGeometry(1, 0.3), new T.ConeGeometry(1, 2), new T.IcosahedronGeometry(1), new T.PlaneGeometry(1, 1)]) {
    assert.equal(V.bakeVertexAO(geo), geo);
    const { color, position } = geo.attributes;
    assert.ok(color.array instanceof Float32Array);
    assert.equal(color.count, position.count);
    assert.equal(color.itemSize, 3);
    assert.ok(colors(geo).every(c => c >= 0.54 - 1e-6 && c <= 1), geo.type);
  }
  const column = V.bakeVertexAO(new T.CylinderGeometry(1, 1, 4, 8, 4, true)), { color, position } = column.attributes;
  const byHeight = [-2, -1, 0, 1, 2].map(y => { for (let i = 0; i < position.count; i++) if (position.getY(i) === y) return color.getX(i); return NaN; });
  near(byHeight[0], 0.54);
  near(byHeight[4], 1);
  for (let i = 1; i < 5; i++) assert.ok(byHeight[i] > byHeight[i - 1], 'lighter with height');

  // The same height, turned down instead of up.
  const pair = new T.BufferGeometry();
  pair.setAttribute('position', new T.Float32BufferAttribute([1, 1, 0, -1, 1, 0, 1, 0, 0, -1, 2, 0], 3));
  pair.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, -1, 0, 1, 0, 0, 1, 0, 0], 3));
  V.bakeVertexAO(pair);
  assert.ok(pair.attributes.color.getX(1) < pair.attributes.color.getX(0));
});

test('bakeVertexAO: existing colours are multiplied, alpha and byte colours survive, odd input is safe', () => {
  const plain = V.bakeVertexAO(new T.BoxGeometry(1, 1, 1)), painted = new T.BoxGeometry(1, 1, 1), n = painted.attributes.position.count;
  const before = new T.Float32BufferAttribute(Array.from({ length: n }, () => [0.8, 0.5, 0.2]).flat(), 3);
  painted.setAttribute('color', before);
  const version = before.version;
  V.bakeVertexAO(painted);
  assert.equal(painted.attributes.color, before, 'the same attribute is reused');
  assert.ok(before.version > version, 'and sent to the GPU again');
  for (let i = 0; i < n; i++) {
    const ao = plain.attributes.color.getX(i);
    near(before.getX(i), 0.8 * ao); near(before.getY(i), 0.5 * ao); near(before.getZ(i), 0.2 * ao);
  }

  const bytes = new T.BoxGeometry(1, 1, 1);
  bytes.setAttribute('color', new T.BufferAttribute(new Uint8Array(n * 4).fill(255).map((_, i) => (i % 4 === 3 ? 51 : 255)), 4, true));
  V.bakeVertexAO(bytes);
  assert.ok(bytes.attributes.color.array instanceof Float32Array);
  for (let i = 0; i < n; i++) { near(bytes.attributes.color.getX(i), plain.attributes.color.getX(i)); near(bytes.attributes.color.getW(i), 0.2); }

  const hot = new T.BoxGeometry(1, 1, 1);
  hot.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n }, () => [9, -3, 1]).flat(), 3));
  V.bakeVertexAO(hot, { min: 0.2, max: 1.4, floorY: 0.1, height: 0, radialWeight: 1 });
  assert.ok(colors(hot).every(c => c >= 0 && c <= 1), 'always inside 0 to 1');

  const bare = new T.BufferGeometry();
  assert.equal(V.bakeVertexAO(bare), bare);
  bare.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); // no size, no normals
  assert.ok(colors(V.bakeVertexAO(bare)).every(c => c === 1));
});

test('contact shadow: a flat decal that stays under everything else and never shows as a black square', () => {
  const tex = new T.CanvasTexture(null), shadow = V.createContactShadow(T, tex, { radius: 1.5, opacity: 0.4, y: 0.02 }), m = shadow.material;
  assert.ok(m.isMeshBasicMaterial);
  assert.equal(m.map, tex);
  assert.deepEqual([m.transparent, m.depthWrite, m.polygonOffset, m.polygonOffsetFactor, m.opacity], [true, false, true, -1, 0.4]);
  near(shadow.rotation.x, -Math.PI / 2);
  near(shadow.position.y, 0.02);
  assert.equal(shadow.geometry.parameters.width, 3);
  assert.equal(shadow.visible, true);
  assert.equal(V.createContactShadow(T, null).visible, false);
});

const builders = {
  floor: () => V.createReflectiveFloorShader(T),
  'round floor': () => V.createReflectiveFloorShader(T, { radius: 3, opacity: 1, warmPos1: new THREE.Vector3(1, 2, 3) }),
  banner: () => V.createWindBannerShader(T),
  pennant: () => V.createWindBannerShader(T, { anchor: 'left' }),
  tuft: () => V.createWindBannerShader(T, { anchor: 'bottom' }),
  shaft: () => V.createVolumetricShaft(T, null).material,
  'painted shaft': () => V.createVolumetricShaft(T, new T.CanvasTexture(null)).material,
  halo: () => V.createBloomHalo(T, null).material,
  'painted halo': () => V.createBloomHalo(T, new T.CanvasTexture(null)).material,
  motes: () => V.createFireflyField(T).points.material,
};

test('shaders: uniforms, varyings and chunks match, and no undefined GLSL maths', () => {
  const list = (code, kind) => [...code.matchAll(new RegExp(`\\b${kind}\\s+\\w+\\s+([^;]+);`, 'g'))].flatMap(m => m[1].split(',').map(s => s.trim()));
  for (const [name, build] of Object.entries(builders)) {
    const m = build(), both = m.vertexShader + m.fragmentShader;
    assert.ok(m.isShaderMaterial, name);
    const given = Object.keys(m.uniforms).filter(u => !/^fog/.test(u)).sort();
    assert.deepEqual([...new Set(list(both, 'uniform'))].sort(), given, `${name}: declared and supplied uniforms`);
    assert.ok(Object.values(m.uniforms).every(u => u.value !== undefined), `${name}: values`);
    for (const u of given) assert.ok(both.split(new RegExp(`\\b${u}\\b`)).length > 2, `${name}: ${u} is used`);
    const sent = list(m.vertexShader, 'varying');
    for (const v of list(m.fragmentShader, 'varying')) assert.ok(sent.includes(v), `${name}: varying ${v}`);
    for (const [, chunk] of both.matchAll(/#include <(\w+)>/g)) assert.ok(bundle.includes(chunk), `${name}: chunk ${chunk}`);
    assert.equal(m.fog, /fog_fragment/.test(both), `${name}: fog flag`);
    if (m.fog) for (const u of ['fogColor', 'fogNear', 'fogFar']) assert.ok(m.uniforms[u], `${name}: ${u}`);
    for (const [, base] of both.matchAll(/\bpow\s*\(\s*(.{0,6})/g)) assert.ok(base.startsWith('max('), `${name}: unguarded pow(${base}`);
    for (const [, a, b] of both.matchAll(/smoothstep\(\s*([\d.]+),\s*([\d.]+),/g)) assert.ok(+a < +b, `${name}: reversed smoothstep(${a}, ${b})`);
    assert.equal(both.split('{').length, both.split('}').length, `${name}: braces`);
    assert.ok(!/\$\{|undefined|NaN/.test(both), `${name}: template left-overs`);
    const freed = disposals(m);
    m.dispose();
    assert.equal(freed(), 1);
  }
});

test('floor: options reach the uniforms, and only a see-through floor joins the transparent pass', () => {
  const see = V.createReflectiveFloorShader(T), u = see.uniforms;
  assert.deepEqual([see.transparent, see.depthWrite], [true, false]);
  assert.deepEqual(u.uWarmPos1.value.toArray(), [-4.2, 1.8, -1.5]);
  assert.deepEqual([u.uReflectivity.value, u.uOpacity.value, u.uRadius.value, u.uTime.value], [0.42, 0.94, 0, 0]);
  assert.equal(u.uBaseColor.value.getHex(), 0x101830);
  assert.match(see.fragmentShader, /pow\(max\(1\.0 - max\(dot\(N, V\), 0\.0\), 0\.0001\), 3\.0\)/);
  const solid = V.createReflectiveFloorShader(T, { opacity: 1 });
  assert.deepEqual([solid.transparent, solid.depthWrite], [false, true]);
  assert.equal(V.createReflectiveFloorShader(T, { opacity: 1, radius: 2 }).transparent, true);
});

test('banner: one material serves a Mesh and an InstancedMesh, held at the chosen edge', () => {
  const m = V.createWindBannerShader(T);
  assert.match(m.vertexShader, /#ifdef USE_INSTANCING\s+place = modelMatrix \* instanceMatrix;/);
  assert.match(m.vertexShader, /#ifdef USE_INSTANCING_COLOR/);
  assert.equal(m.side, THREE.DoubleSide);
  const geo = new T.PlaneGeometry(1, 2, 4, 8), many = new T.InstancedMesh(geo, m, 3);
  assert.equal(new T.Mesh(geo, m).material, many.material);
  many.dispose();
  for (const [anchor, free] of [['top', '1.0 - uv.y'], ['left', 'uv.x'], ['bottom', 'uv.y'], ['nonsense', '1.0 - uv.y']]) {
    assert.ok(V.createWindBannerShader(T, { anchor }).vertexShader.includes(`vFree = clamp(${free}, 0.0, 1.0)`), anchor);
  }
});

test('shaft and halo: additive, never write depth, use the map only when there is one', () => {
  const tex = new T.CanvasTexture(null);
  for (const build of [V.createVolumetricShaft, V.createBloomHalo]) {
    const lit = build(T, tex, { opacity: 0.3 }), bare = build(T, null);
    for (const mesh of [lit, bare]) {
      assert.ok(mesh.isMesh);
      assert.deepEqual([mesh.material.blending, mesh.material.depthWrite, mesh.material.transparent], [THREE.AdditiveBlending, false, true]);
      assert.ok(mesh.renderOrder > 1, 'drawn over the contact shadows');
    }
    assert.equal(lit.material.uniforms.uMap.value, tex);
    assert.equal(lit.material.uniforms.uOpacity.value, 0.3);
    assert.equal(Object.keys(lit.material.defines).length, 1);
    assert.equal(Object.keys(bare.material.defines).length, 0);
  }
  const shaft = V.createVolumetricShaft(T, null, { radiusTop: 1, radiusBottom: 2, height: 5 });
  assert.equal(shaft.material.side, THREE.DoubleSide);
  assert.deepEqual([shaft.geometry.parameters.radiusTop, shaft.geometry.parameters.radiusBottom, shaft.geometry.parameters.height, shaft.geometry.parameters.openEnded], [1, 2, 5, true]);
});

test('fireflies: inside the box, moved by the clock, still for reduced motion, freed on dispose', () => {
  const field = V.createFireflyField(T, { count: 40, bounds: [4, 2, 6], center: [1, 5, -2] }), { points } = field, u = points.material.uniforms;
  const { position, aSeed } = points.geometry.attributes;
  assert.ok(points.isPoints);
  assert.equal(position.count, 40);
  assert.equal(aSeed.count, 40);
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(position.getX(i) - 1) <= 2 && Math.abs(position.getY(i) - 5) <= 1 && Math.abs(position.getZ(i) + 2) <= 3);
  }
  assert.deepEqual([u.uFloor.value, u.uHeight.value], [4, 2]);
  field.update(0.016, 3.5, false);
  assert.equal(u.uTime.value, 3.5);
  field.update(0.016, 4, true);
  assert.equal(u.uTime.value, 3.5, 'nothing moves');
  field.update(0.5);
  assert.equal(u.uTime.value, 4, 'without a clock it counts by itself');
  const held = u.uColor.value;
  field.setColors(0xff0000, '#00ff00');
  assert.equal(u.uColor.value, held, 'the colour object is reused');
  assert.deepEqual([u.uColor.value.getHex(), u.uAltColor.value.getHex()], [0xff0000, 0x00ff00]);
  field.setColors(0x0000ff);
  assert.equal(u.uAltColor.value.getHex(), 0x00ff00);
  points.onBeforeRender({ getPixelRatio: () => 2 });
  assert.equal(u.uPixelRatio.value, 2);

  const scene = new T.Scene(), freed = [disposals(points.geometry), disposals(points.material)];
  scene.add(points);
  field.dispose();
  assert.equal(scene.children.length, 0);
  assert.deepEqual(freed.map(f => f()), [1, 1]);
  assert.deepEqual(Array.from(V.createFireflyField(T).points.geometry.attributes.position.array), Array.from(V.createFireflyField(T).points.geometry.attributes.position.array), 'the same on every visit');
});

test('camera rig: glides at the same speed on every frame rate, then rests on its target', () => {
  const run = fps => {
    const camera = new T.PerspectiveCamera(), rig = V.createDampedCameraRig(camera, { reducedMotion: true });
    const goal = new THREE.Vector3(8, 3, 1);
    rig.setTarget(goal, [0, 1, 0]);
    goal.set(99, 99, 99); // the rig keeps its own copy
    for (let i = 0; i < fps / 2; i++) rig.update(1 / fps, i / fps);
    const half = camera.position.x;
    for (let i = 0; i < fps * 4; i++) rig.update(1 / fps, i / fps);
    return { half, camera };
  };
  const slow = run(30), fast = run(120);
  near(slow.half, fast.half, 1e-6);
  assert.ok(slow.half > 6 && slow.half < 8);
  near(fast.camera.position.distanceTo(new THREE.Vector3(8, 3, 1)), 0, 1e-6);
  const facing = new THREE.Vector3(0, 0, -1).applyQuaternion(fast.camera.quaternion), wanted = new THREE.Vector3(-8, -2, -1).normalize();
  near(facing.distanceTo(wanted), 0, 1e-6);
});

test('camera rig: starts where the camera is; breathing and knocks stop for reduced motion', () => {
  const at = new THREE.Vector3(0, 2, 10), place = () => { const c = new T.PerspectiveCamera(); c.position.copy(at); c.lookAt(0, 2, 0); return c; };
  const still = place(), calm = V.createDampedCameraRig(still, { reducedMotion: true });
  const turn = still.quaternion.clone();
  calm.impulse(5, 5, 5);
  calm.update(0.016, 3);
  near(still.position.distanceTo(at), 0, 1e-9);
  near(Math.abs(still.quaternion.dot(turn)), 1, 1e-9);

  const alive = place(), rig = V.createDampedCameraRig(alive);
  let widest = 0;
  for (let i = 0; i < 1200; i++) { rig.update(1 / 60, i / 60); widest = Math.max(widest, alive.position.distanceTo(at)); }
  assert.ok(widest > 0.05 && widest < 0.2, `breathing of ${widest}`);
  const rest = alive.position.clone();
  rig.impulse(0, 1, 0);
  rig.update(0, 1199 / 60);
  near(alive.position.y - rest.y, 1, 1e-6);
  rig.update(1, 1199 / 60);
  near(alive.position.distanceTo(rest), 0, 1e-3);

  rig.setTarget([20, 4, 0], [0, 0, 0]);
  rig.snap();
  assert.ok(alive.position.distanceTo(new THREE.Vector3(20, 4, 0)) < 0.2, 'a cut, not a glide');
  rig.setTarget(null, [1, 0, 0]);
  rig.snap();
  assert.ok(alive.position.distanceTo(new THREE.Vector3(20, 4, 0)) < 0.2, 'a missing position keeps the old one');
  for (const dt of [NaN, -1, undefined]) rig.update(dt);
  assert.ok(alive.position.toArray().every(Number.isFinite));
});

test('per frame: the update functions build no new objects', () => {
  const field = V.createFireflyField(T), rig = V.createDampedCameraRig(new T.PerspectiveCamera());
  const pose = source.slice(source.indexOf('function pose()'), source.indexOf('return {', source.indexOf('function pose()')));
  assert.ok(pose.length > 200);
  for (const code of [String(field.update), String(rig.update), String(rig.setTarget), String(rig.impulse), String(rig.snap), pose]) {
    assert.ok(!/\bnew\b|\.clone\(|\.toArray\(|\.map\(|=>|\.\.\./.test(code), code);
  }
});
