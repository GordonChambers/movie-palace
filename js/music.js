/* Lift music and the bell, made in code. An original tune for walking bass, brushes and two soft horns. Silent until asked. */
const MUSIC = (() => {
  const CH = [[43, 46, 50, 53], [36, 40, 43, 46], [41, 45, 48, 50], [38, 42, 45, 48], [43, 46, 50, 53], [36, 40, 43, 46], [41, 45, 48, 52], [41, 45, 48, 50]];
  const LEAD = [[0, 74, 1], [1.67, 77, .3], [2, 79, 1.4], [4, 76, .6], [5, 74, .6], [6, 72, 1.5], [8.67, 69, .3], [9, 72, .9], [10, 74, .6], [11, 77, .9], [12, 78, 1.4], [14, 74, 1.2], [16, 82, 1], [17.67, 81, .3], [18, 79, 1.3], [20, 76, .6], [21, 79, .6], [22, 74, 1.4], [24, 77, 2.6]];
  const hz = m => 440 * 2 ** ((m - 69) / 12), under = (m, c) => { let n = m - 3; while (!c.some(x => (x - n) % 12 === 0)) n--; return n; };
  let C, out, noise, timer, on = false;
  const tone = (type, m, t, len, v, cut, to = out) => { const o = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter(); o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(f).connect(g).connect(to); o.start(t); o.stop(t + len + .05); };
  const hit = (t, len, v, cut) => { const s = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = cut; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len + .05); };
  function start() {
    C ||= new (self.AudioContext || self.webkitAudioContext)(); C.resume(); out = C.createGain(); out.gain.value = .3; out.connect(C.destination);
    if (!noise) { noise = C.createBuffer(1, C.sampleRate * .4, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const beat = 60 / 132; let b = 0, next = C.currentTime + .08; on = true;
    timer = setInterval(() => { while (next < C.currentTime + .25) { const n = b % 32, c = CH[n >> 2], q = n % 4; tone('triangle', c[q], next, beat * .95, .55, 700); hit(next, .05, .04, 7000); if (q % 2) { hit(next, .12, .07, 3000); hit(next + beat * .67, .05, .03, 7000); c.slice(1).forEach(m => tone('triangle', m + 24, next, .3, .05, 1800)); }
      for (const [at, m, len] of LEAD) if (Math.floor(at) === n) { const t = next + (at % 1) * beat; tone('triangle', m, t, len * beat + .2, .16, 1500); if (b % 64 > 31) tone('sine', under(m, c), t, len * beat + .2, .1, 1200); } next += beat; b++; } }, 60);
  }
  const stop = () => { clearInterval(timer); on = false; try { out.gain.linearRampToValueAtTime(0, C.currentTime + .15); } catch {} };
  return { toggle() { on ? stop() : start(); return on; }, get on() { return on; }, whoosh() { if (!on) return; const t = C.currentTime, s = C.createBufferSource(), f = C.createBiquadFilter(), v = C.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(240, t); f.frequency.exponentialRampToValueAtTime(3600, t + 1.3); f.frequency.exponentialRampToValueAtTime(300, t + 2.1); v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(.9, t + 1.2); v.gain.exponentialRampToValueAtTime(.001, t + 2.2); s.connect(f).connect(v).connect(C.destination); s.start(t); s.stop(t + 2.3); }, bell(up = true) { if (!on) return; const t = C.currentTime; tone('sine', up ? 88 : 81, t, 1.4, .3, 6000); tone('sine', up ? 100 : 93, t, .8, .1, 9000); if (!up) tone('sine', 76, t + .35, 1.4, .3, 6000); } };
})();
