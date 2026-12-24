// Tower Run: the music is played live from a few notes, so it needs no file and can follow the run:
// calm while the player reads, drums and bass when the bridge is built or the streak grows.
const CHORDS = [[57, 60, 64, 71], [53, 57, 60, 67], [60, 64, 67, 71], [55, 59, 62, 69]]; // Am9  Fadd9  Cmaj7  G
const PLUCK = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 1, 2];
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function createMusic(getContext) {
  let ctx = null, out = null, noise = null, timer = null, step = 0, next = 0, level = 0, target = 0.25, quiet = 1;

  function voice(type, freq, t, length, volume, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + length);
    o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + length + 0.03);
  }
  function hit(t, length, volume, freq, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0006, t + length);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, length + 0.02);
  }
  function kick(t, volume) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.2);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.22);
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.18) {
      level += (target - level) * 0.12;
      const bar = Math.floor(step / 16) % 4, i = step % 16, chord = CHORDS[bar], t = next;
      if (i === 0) chord.forEach((n, k) => voice('triangle', hz(n), t, 2.3, 0.02 + level * 0.006, 700 + k * 90));
      if (i % 2 === 0 || level > 0.55) voice('triangle', hz(chord[PLUCK[i]] + 12), t, 0.36, 0.034 + (i % 4 === 0 ? 0.012 : 0), 1500 + level * 1900);
      if (i % 8 === 0 || (level > 0.5 && (i % 8 === 3 || i % 8 === 6))) voice('sawtooth', hz(chord[0] - 24), t, 0.3, 0.075, 260 + level * 260);
      if (level > 0.4 && i % 4 === 0) kick(t, 0.19 * level);
      if (level > 0.3 && i % 4 === 2) hit(t, 0.05, 0.05 * level, 7600, 1.1);
      if (level > 0.62 && i % 8 === 4) hit(t, 0.13, 0.12 * level, 1900, 0.8);
      step += 1; next += 60 / 108 / 4;
    }
  }
  return {
    start() {
      if (timer) return;
      ctx = getContext();
      if (!ctx) return;
      if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
      out.gain.linearRampToValueAtTime(0.75 * quiet, ctx.currentTime + 1.2);
      next = ctx.currentTime + 0.1; step = 0;
      timer = setInterval(tick, 60);
    },
    stop() {
      clearInterval(timer); timer = null;
      if (out) { const o = out; out = null; o.gain.cancelScheduledValues(ctx.currentTime); o.gain.setTargetAtTime(0, ctx.currentTime, 0.12); setTimeout(() => o.disconnect(), 900); }
    },
    energy(v) { target = v; },
    duck(on) { quiet = on ? 0.3 : 1; if (out) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0.75 * quiet, ctx.currentTime, 0.15); } },
    sweep(up) { // stones flying in, or falling
      if (!ctx || !out) return;
      for (let i = 0; i < 9; i++) hit(ctx.currentTime + i * 0.055, 0.09, 0.16, up ? 260 + i * 70 : 620 - i * 50, 2.4);
    },
    coin(n) { if (ctx && out) voice('triangle', hz(76 + [0, 3, 5, 7, 10, 12][Math.min(5, n)]), ctx.currentTime, 0.2, 0.09, 5200); },
    jump() { if (ctx && out) hit(ctx.currentTime, 0.16, 0.12, 900, 0.7); },
    step() { if (ctx && out) hit(ctx.currentTime, 0.035, 0.05, 420, 1.6); },
  };
}
