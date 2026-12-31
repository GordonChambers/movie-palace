/* The stickman. He lives on one see-through layer over the page, so he travels with you from page to page.
   Ways of moving: acting out a pose, dangling and flying as a rag doll, turning in the air to land, and falling to the ground.
   How each costume lands and plays is in js/stick-play.js. stickman.html is a page for trying it all out. */
const STICK = (() => {
const NS = 'http://www.w3.org/2000/svg', INK = '#1d1511', PI = Math.PI;
const $ = (s, r = document) => r.querySelector(s), rnd = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.random() * l.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion:reduce)'), sin = Math.sin, cos = Math.cos;
let on = true; try { on = localStorage.getItem('argent-stick') !== 'off'; } catch {}
const EDGE = 2.6;   /* the cream outline round him, his visitors and their props: both sides together */
const fat = m => m.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + EDGE}"`);
const el = (tag, at = {}, into) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); into?.append(e); return e; };
const svg = el('svg', { id: 'stick', 'aria-hidden': 'true' }), sets = el('g', {}, svg), extras = el('g', {}, svg), lead = el('g', {}, svg), front = el('g', {}, svg), talk = el('g', {}, svg);
document.body.append(svg);
let W = innerWidth, H = innerHeight;
const unit = () => W < 620 ? 1.02 : 1.3, floor = () => H - 5;

/* ---------- a stick figure ---------- */
const LEN = { head: 13, body: 30, arm: 14, hand: 14, thigh: 17, shin: 17 };
const JOINTS = ['head', 'neck', 'hip', 'elL', 'haL', 'elR', 'haR', 'knL', 'ftL', 'knR', 'ftR'];
const REST = { rot: 0, lean: 0, head: 0, aL: -.25, fL: -.05, aR: .25, fR: .5, tL: -.14, sL: -.16, tR: .14, sR: .1, lift: 0, seat: 0, grow: 1 };
class Fig {
  constructor(into, outfit) {
    this.g = el('g', {}, into); this.x = W / 2; this.y = floor(); this.f = 1; this.pose = { ...REST }; this.clip = 'idle'; this.t = 0; this.stride = 0; this.speed = 0; this.mood = 'happy'; this.lookAt = null; this.sway = 0; this.hatUp = 0; this.p = {}; this.alpha = 1;
    const L = (g, n) => el('g', {}, g);
    this.halo = L(this.g); this.halo.setAttribute('class', 'halo');
    const parts = g => ({ back: L(g), legsE: el('path', { fill: 'none', stroke: INK }, g), farE: el('path', { fill: 'none', stroke: INK }, g), legs: el('path', { fill: 'none' }, g), farArm: el('path', { fill: 'none' }, g), spine: el('path', { fill: 'none' }, g), body: L(g), headG: L(g) });
    this.h = parts(this.halo); this.m = parts(this.g);
    for (const s of [this.h, this.m]) { s.skull = el('circle', { r: 11, 'stroke-width': s === this.h ? 2.4 + EDGE : 2.4 }, s.headG); s.look = L(s.headG); s.face = L(s.headG); s.hat = L(s.headG); }
    this.m.eyeL = el('ellipse', { rx: 1.5, ry: 2, fill: INK }, this.m.look); this.m.eyeR = el('ellipse', { rx: 1.5, ry: 2, fill: INK }, this.m.look); this.m.mouth = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, this.m.look);
    for (const s of [this.h, this.m]) { const g = s === this.h ? this.halo : this.g; s.nearE = el('path', { fill: 'none', stroke: INK }, g); s.nearArm = el('path', { fill: 'none' }, g); s.hand = L(g); }
    this.wear(outfit); this.set(this.goal());
  }
  wear(name) {
    const w = this.w = WEAR[name] || {}; this.outfit = name;
    for (const s of [this.h, this.m]) { const dress = m => s === this.h ? fat(m || '') : m || ''; for (const k of ['back', 'body', 'face', 'hat', 'hand']) s[k].innerHTML = dress(k === 'hand' && s === this.h && w.act === 'torch' ? '' : w[k]); }
    this.tint();
  }
  tint() {
    const w = this.w, th = 4.4 * (w.thick || 1), arm = w.arm || INK, leg = w.leg || INK, set = (e, c, x) => { e.setAttribute('stroke', c); e.setAttribute('stroke-width', x); };
    this.m.skull.setAttribute('fill', w.skin || '#fff6e2'); this.m.skull.setAttribute('stroke', INK);
    set(this.m.farArm, arm, th); set(this.m.nearArm, arm, th); set(this.m.legs, leg, th); set(this.m.spine, INK, 4.4);
    const rim = c => th + (c === INK || w.sheet ? 0 : 2.4) + EDGE;   /* coloured sleeves and trousers have an ink line of their own to clear */
    for (const [e, c] of [['farArm', arm], ['nearArm', arm], ['legs', leg], ['spine', INK]]) set(this.h[e], '#fff8e6', rim(c));
    for (const [e, c] of [['farE', arm], ['nearE', arm], ['legsE', leg]]) { set(this.m[e], INK, th + 2.4); this.m[e].style.display = c === INK || w.sheet ? 'none' : ''; this.h[e].style.display = 'none'; }
    const hide = w.sheet ? 'none' : ''; for (const s of [this.h, this.m]) for (const e of ['headG', 'farArm', 'nearArm', 'spine']) s[e].style.display = hide;
  }
  /* Where every joint should be for the pose, with the lowest part resting on the ground. */
  goal(pose = this.pose) {
    const q = pose, S = unit() * (this.size || 1) * q.grow, f = this.f, pts = {}, R = q.rot, at = (p, a, len) => [p[0] + sin(a) * len, p[1] + cos(a) * len];
    const turn = a => R ? a - R : a, hip = [0, 0], neck = at(hip, turn(PI - q.lean), LEN.body), head = at(neck, turn(PI - q.lean - q.head), LEN.head + 3 + (this.neckUp || 0));
    const elL = at(neck, turn(q.aL + q.lean * .3), LEN.arm), haL = at(elL, turn(q.fL), LEN.hand), elR = at(neck, turn(q.aR + q.lean * .3), LEN.arm), haR = at(elR, turn(q.fR), LEN.hand);
    const knL = at(hip, turn(q.tL), LEN.thigh), ftL = at(knL, turn(q.sL), LEN.shin), knR = at(hip, turn(q.tR), LEN.thigh), ftR = at(knR, turn(q.sR), LEN.shin);
    const all = { head, neck, hip, elL, haL, elR, haR, knL, ftL, knR, ftR }; let low = -1e9;
    for (const n of JOINTS) low = Math.max(low, all[n][1] + (n === 'head' ? 10 : n === 'hip' ? 3 : 0));
    low = mix(low, 3, q.seat);
    for (const n of JOINTS) pts[n] = [this.x + all[n][0] * S * f, this.y + (all[n][1] - low) * S - q.lift * S];
    return pts;
  }
  set(pts) { for (const n of JOINTS) this.p[n] = [...pts[n]]; }
  act(dt) {
    this.t = still.matches && this.clip === 'idle' ? 0 : this.t + dt; const to = { ...REST, ...CLIPS[this.clip]?.(this.t, this) }, r = 1 - Math.exp(-dt * (this.snap || 15));
    for (const n in REST) this.pose[n] = to['~' + n] !== undefined ? to['~' + n] : mix(this.pose[n], to[n], r);
    this.set(this.goal());
  }
  play(clip) { if (this.clip !== clip) { this.clip = clip; this.t = 0; this.pose.rot = Math.atan2(sin(this.pose.rot), cos(this.pose.rot)); } }
  draw(now) {
    const p = this.p, S = unit() * (this.size || 1) * this.pose.grow, f = this.f, n = v => v.toFixed(1), line = l => 'M' + l.map(k => n(p[k][0]) + ' ' + n(p[k][1])).join('L');
    this.S = S; this.g.setAttribute('opacity', this.alpha);
    const frame = (a, b, up) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return up ? Math.atan2(dx, -dy) : Math.atan2(-dx, dy); }, deg = r => (r * 180 / PI).toFixed(1);
    const torso = frame(p.neck, p.hip), head = frame(p.neck, p.head, 1), arm = frame(p.elR, p.haR), legs = line(['ftL', 'knL', 'hip']) + line(['hip', 'knR', 'ftR']);
    const shoes = this.w.sheet ? '' : ['L', 'R'].map(s => { const k = p['kn' + s], t = p['ft' + s], a = Math.atan2(t[1] - k[1], t[0] - k[0]), up = a - PI / 2 * f; return `M${n(t[0])} ${n(t[1])}l${n(cos(up) * 6 * S)} ${n(sin(up) * 6 * S)}`; }).join('');
    for (const s of [this.h, this.m]) {
      const far = line(['neck', 'elL', 'haL']), near = line(['neck', 'elR', 'haR']); s.legs.setAttribute('d', legs + shoes); s.farArm.setAttribute('d', far); s.nearArm.setAttribute('d', near);
      if (s === this.m) { s.legsE.setAttribute('d', legs + shoes); s.farE.setAttribute('d', far); s.nearE.setAttribute('d', near); for (const e of ['legsE', 'farE', 'nearE']) s[e].style.strokeWidth = parseFloat(s[e].getAttribute('stroke-width')) * S; } s.spine.setAttribute('d', line(['neck', 'hip']));
      for (const e of ['legs', 'farArm', 'nearArm', 'spine']) s[e].style.strokeWidth = (parseFloat(s[e].getAttribute('stroke-width')) - (s === this.h ? EDGE : 0)) * S + (s === this.h ? EDGE : 0);
      const T = `translate(${n(p.neck[0])} ${n(p.neck[1])}) rotate(${deg(torso)}) scale(${(f * S).toFixed(3)} ${S.toFixed(3)})`;
      s.body.setAttribute('transform', T); s.back.setAttribute('transform', T + ` rotate(${clamp(this.sway * f, -40, 40).toFixed(1)})`);
      s.headG.setAttribute('transform', `translate(${n(p.head[0])} ${n(p.head[1])}) rotate(${deg(head)}) scale(${(f * S).toFixed(3)} ${S.toFixed(3)})`);
      s.hat.setAttribute('transform', `translate(0 ${(-this.hatUp).toFixed(1)}) rotate(${(this.hatUp * 9).toFixed(0)})`);
      s.hand.setAttribute('transform', `translate(${n(p.haR[0])} ${n(p.haR[1])}) rotate(${deg(arm)}) scale(${(f * S).toFixed(3)} ${S.toFixed(3)})`);
    }
    /* face */
    const m = this.mood, m2 = this.m; let ex = 1.6, ey = 0;
    if (this.lookAt) { const dx = (this.lookAt[0] - p.head[0]) * f, dy = this.lookAt[1] - p.head[1], d = Math.hypot(dx, dy) || 1, a = -head * f, lx = dx / d, ly = dy / d; ex = (lx * cos(a) - ly * sin(a)) * 3.4; ey = (lx * sin(a) + ly * cos(a)) * 2.6; }
    const blink = (now + (this.seed ||= Math.random() * 3000)) % 3600 < 120 || m === 'asleep', wide = m === 'scared' || m === 'wow';
    m2.eyeL.setAttribute('cx', n(ex - 2.4)); m2.eyeR.setAttribute('cx', n(ex + 4)); for (const e of [m2.eyeL, m2.eyeR]) { e.setAttribute('cy', n(ey - 1.6)); e.setAttribute('ry', blink ? .5 : wide ? 2.9 : 2); e.setAttribute('rx', wide ? 2.1 : 1.5); }
    if (m !== this.lastMood) { this.lastMood = m; m2.mouth.setAttribute('d', { happy: 'M-1 4.6Q2.6 7.8 6 4.2', glad: 'M-2 3.6Q2.6 11 7 3.4Z', flat: 'M0 5.6H5', sad: 'M-1 7Q2.6 3.6 6 7', wow: 'M1.4 6a2 2.4 0 1 0 4 0a2 2.4 0 1 0-4 0', scared: 'M-1 7.6Q2.6 1.4 6.4 7.2Q2.6 9.8-1 7.6Z', dizzy: 'M-2 6Q0 4 1.6 6T5 6T8 5.4', asleep: 'M1.6 6a1.5 1.3 0 1 0 3 0a1.5 1.3 0 1 0-3 0' }[m]); m2.mouth.setAttribute('fill', m === 'glad' || m === 'scared' ? '#7c1d14' : 'none'); }
  }
  gone() { this.g.remove(); }
}

/* ---------- poses that move ---------- */
const tri = t => Math.abs((t % 1) * 2 - 1);
const CLIPS = {
  idle: t => ({ aL: -.24 + sin(t * 1.7) * .05, aR: .22 - sin(t * 1.7) * .05, fR: .45, head: sin(t * .7) * .07, lean: sin(t * .9) * .025 }),
  walk: (t, m) => { const s = m.stride; return { lean: .07, tL: sin(s) * .52, sL: sin(s) * .52 - Math.max(0, cos(s)) * .85, tR: -sin(s) * .52, sR: -sin(s) * .52 - Math.max(0, -cos(s)) * .85, aL: -sin(s) * .5, fL: -sin(s) * .5 + .35, aR: sin(s) * .5, fR: sin(s) * .5 + .35, head: sin(s * 2) * .04 }; },
  run: (t, m) => { const s = m.stride; return { lean: .3, tL: sin(s) * .95, sL: sin(s) * .7 - Math.max(0, cos(s)) * 1.5, tR: -sin(s) * .95, sR: -sin(s) * .7 - Math.max(0, -cos(s)) * 1.5, aL: -sin(s) * .9, fL: -sin(s) * .9 + 1.4, aR: sin(s) * .9, fR: sin(s) * .9 + 1.4, lift: Math.abs(sin(s)) * 5 }; },
  panic: (t, m) => { const s = m.stride; return { ...CLIPS.run(t, m), lean: .1, aL: 2.6 + sin(t * 26) * .3, fL: 2.9 + sin(t * 23) * .5, aR: 2.9 + sin(t * 24) * .3, fR: 2.6 + sin(t * 27) * .5 }; },
  tiptoe: (t, m) => { const s = m.stride; return { lean: .34, head: -.2, tL: sin(s) * .5 + .3, sL: sin(s) * .3 - .5 - Math.max(0, cos(s)) * .7, tR: -sin(s) * .5 + .3, sR: -sin(s) * .3 - .5 - Math.max(0, -cos(s)) * .7, aL: .9, fL: 2 + sin(s) * .2, aR: 1.1, fR: 2.2 - sin(s) * .2 }; },
  zombie: (t, m) => { const s = m.stride; return { ...CLIPS.walk(t, m), lean: .1, head: .25 + sin(s) * .2, aL: 1.5 + sin(t * 3) * .1, fL: 1.6, aR: 1.65 + sin(t * 3.4) * .1, fR: 1.5 }; },
  wave: t => ({ aR: 2.6, fR: 2.9 + sin(t * 13) * .55, head: .08, lean: -.04, aL: -.3 }),
  point: t => ({ aR: 1.55, fR: 1.6 + sin(t * 9) * .06, lean: .1 }),
  shrug: t => ({ aL: -.9, fL: -2.1, aR: .9, fR: 2.1, head: .2, lift: Math.max(0, sin(t * 5)) * 1.5 }),
  sit: t => ({ lean: -.12, tL: 1.42, sL: 1.5, tR: 1.6, sR: 1.45, aL: -.5, fL: -.3, aR: .5, fR: .9 + sin(t * 2) * .05, head: sin(t * .8) * .1 }),
  perch: t => ({ seat: 1, lean: .02, tL: 1.35, sL: .1 + sin(t * 3) * .4, tR: 1.45, sR: .1 - sin(t * 3) * .4, aL: -.45, fL: -.15, aR: .4, fR: .7, head: sin(t * .8) * .12 }),
  snack: t => { const u = tri(t * .55); return { ...CLIPS.sit(t), aR: 1 + u * .5, fR: 1.5 + u * 1.3, head: -u * .15 }; },
  sleep: t => ({ '~rot': -PI / 2 * clamp(t * 2.4, 0, 1), aL: .1, fL: .1, aR: 1.1, fR: 1.9, tL: .1, sL: -.1, tR: .5 + sin(t * 1.5) * .04, sR: -.4, head: .1 }),
  disco: t => { const b = Math.floor(t * 2.2) % 2, k = sin(t * 13.8); return { lean: k * .1, aR: b ? 2.5 : .6, fR: b ? 2.5 : -.6, aL: b ? -.7 : -.9, fL: b ? .5 : 1, tL: -.25 + k * .12, sL: -.1 - k * .2, tR: .25 + k * .12, sR: .1 - k * .2, head: k * .14 }; },
  tap: t => { const k = sin(t * 17), j = sin(t * 8.5); return { lean: j * .12, aL: -1.2, fL: -1.7 - j * .3, aR: .9 + j * .4, fR: 1.1 + j * .4, tL: -.1 + Math.max(0, k) * .7, sL: -.2 - Math.max(0, k) * .1, tR: .1 + Math.max(0, -k) * .7, sR: Math.max(0, -k) * .2, lift: Math.abs(k) * 2 }; },
  kick: t => { const u = t * 2.4 % 2, a = u < 1 ? sin(u * PI) : 0, b = u >= 1 ? sin((u - 1) * PI) : 0; return { lean: -a * .12 - b * .12, tR: .1 + a * 1.7, sR: .1 + a * 1.6, tL: -.1 + b * 1.7, sL: -.1 + b * 1.6, aL: -1.3, fL: -2.2, aR: 1.3, fR: 2.2, lift: (a + b) * 1.5 }; },
  waltz: t => { const k = sin(t * 3); return { aL: 1.4, fL: 1.9, aR: 1.25, fR: 1.5, lean: k * .1, tL: -.1 + k * .3, sL: -.1 + k * .2, tR: .1 - k * .3, sR: .1 - k * .2, head: -k * .1, lift: Math.abs(k) * 2 }; },
  jacks: t => { const u = tri(t * 1.5); return { aL: -.3 - u * 2.4, fL: -.3 - u * 2.5, aR: .3 + u * 2.4, fR: .3 + u * 2.5, tL: -.1 - u * .5, sL: -.1 - u * .4, tR: .1 + u * .5, sR: .1 + u * .4, lift: sin(u * PI) * 7 }; },
  handstand: t => ({ '~rot': PI * clamp(t * 2.6, 0, 1), aL: PI - .15, fL: PI - .05, aR: PI + .15, fR: PI + .05, tL: -.25 + sin(t * 5) * .35, sL: -.2 + sin(t * 5) * .6, tR: .25 + sin(t * 4.3) * .35, sR: .3 + sin(t * 4.3) * .6, head: -.3 }),
  flip: t => { const u = clamp(t / .75, 0, 1), k = sin(u * PI); return { '~rot': u * 2 * PI, '~lift': k * 62, tL: k * 1.7, sL: -k * .8, tR: k * 1.8, sR: -k * .7, aL: k * 1.2, fL: k * 1.6, aR: .2 + k * 1.2, fR: .4 + k * 1.4 }; },
  hop: t => { const u = clamp(t / .55, 0, 1); return { '~lift': sin(u * PI) * 26, aL: -1.8, fL: -2.4, aR: 1.8, fR: 2.4, tL: -.4, sL: -.7, tR: .4, sR: .1 }; },
  trip: t => { const u = clamp(t * 3.4, 0, 1); return { '~rot': PI / 2 * u * u, aL: 2.4, fL: 2.8, aR: 2.6, fR: 2.9, tL: -.2, sL: -.9 * u, tR: .1, sR: -.6 * u, head: -.3 }; },
  slip: t => { const u = clamp(t * 2.6, 0, 1); return { '~rot': -PI / 2 * u, '~lift': sin(u * PI) * 30, aL: -2.4, fL: -2.2 + sin(t * 30) * .3, aR: 2.3, fR: 2.5 + sin(t * 28) * .3, tL: .9, sL: .7, tR: 1.3, sR: 1.1 }; },
  spin: t => ({ aL: -1.3, fL: -1.5, aR: 1.3, fR: 1.5, lift: sin(clamp(t / .45, 0, 1) * PI) * 16, tL: -.1, sL: -.4, tR: .3, sR: -.5 }),
  dangle: t => ({ aL: -2.7, fL: -2.9, aR: 2.7, fR: 2.9, tL: -.2 + sin(t * 9) * .5, sL: -.4 + sin(t * 9) * .6, tR: .2 - sin(t * 9) * .5, sR: -.1 - sin(t * 9) * .6 }),
  fall: t => ({ aL: -2.3 + sin(t * 22) * .5, fL: -2.6 + sin(t * 19) * .6, aR: 2.3 + sin(t * 21) * .5, fR: 2.6 + sin(t * 24) * .6, tL: -.5 + sin(t * 15) * .4, sL: -.8, tR: .5 - sin(t * 15) * .4, sR: .1 }),
  hug: () => ({ aR: 1.2, fR: 1.9, aL: 1, fL: 1.7, lean: .16 }),
  carried: t => ({ '~rot': -PI / 2, '~lift': 15 + sin(t * 18) * 2, aL: -.7 + sin(t * 18) * .2, fL: -.4, aR: .9 + sin(t * 18) * .2, fR: .5, tL: -.2, sL: -.4 + sin(t * 18) * .2, tR: .3, sR: .5 }),
  shiver: t => ({ lean: .12 + sin(t * 60) * .03, aL: .6, fL: 1.9 + sin(t * 55) * .1, aR: .7, fR: 2 + sin(t * 58) * .1, tL: -.03, sL: -.1 + sin(t * 57) * .08, tR: .05, sR: -.05 }),
  cower: t => ({ lean: .5, aL: 2.4, fL: 3.6, aR: 2.7, fR: 3.8, tL: 1, sL: -.8 + sin(t * 40) * .05, tR: 1.15, sR: -.7, head: .4 }),
  peer: t => ({ grow: 1.75, lean: .05, aL: -1.9, fL: -2.6, aR: 1.9, fR: 2.4 + (t % 1.4 < .7 ? sin(t * 26) * .22 : 0), head: sin(t * 2) * .08 }),
  moonwalk: (t, m) => { const s = -m.stride * 1.1; return { lean: -.08, tL: sin(s) * .45, sL: sin(s) * .45 - Math.max(0, cos(s)) * .5, tR: -sin(s) * .45, sR: -sin(s) * .45 - Math.max(0, -cos(s)) * .5, aL: .3, fL: 1, aR: 2.4, fR: 3.7, head: .15 }; },
  /* one for each kind of costume */
  torch: t => ({ aR: 1.1 + sin(t * 2) * .5, fR: 1.3 + sin(t * 2) * .5, head: sin(t * 2) * .2, lean: .06 }),
  inspect: t => ({ lean: .62, head: -.05, tL: .5, sL: -.4, tR: .75, sR: -.2, aR: 1.2 + sin(t * 2.4) * .14, fR: 1.3 + sin(t * 2.4) * .14, aL: -.6, fL: .6 }),
  spy: t => ({ aR: 1.1, fR: 1.65 - (t % 2.4 > 1.7 ? .7 : 0), aL: 1, fL: 1.8, head: t % 2.4 > 1.7 ? -.12 : .1 }),
  scrub: t => ({ aR: 2.6, fR: 3.8 + sin(t * 14) * .4, aL: -.7, fL: .9, lean: sin(t * 7) * .06, tL: -.1 + sin(t * 7) * .05 }),
  toast: t => { const u = clamp(sin(t * 1.6), 0, 1); return { aR: 1.3 + u * .4, fR: 1.9 + u * .9, lean: -.05 - u * .12, aL: -.9, fL: .8, head: -u * .2 }; },
  bowman: t => { const u = t % 1.8; return { aR: 1.55, fR: 1.57, aL: 1.1 - clamp(u, 0, 1) * 1.5, fL: 1.6, lean: -.08, tL: -.35, sL: -.3, tR: .35, sR: .3 }; },
  cape: t => { const u = tri(t * .5); return { aL: -1.4 - u, fL: -1.9 - u * .9, aR: 1.4 + u * .7, fR: 2 + u * 1.3, lean: .08 + u * .08, tL: -.25, sL: -.2 }; },
  boo: t => { const u = tri(t * .7); return { aL: -1 - u, aR: 1 + u, lift: 8 + sin(t * 3) * 6, lean: u * .2 }; },
  lasso: t => ({ aR: 2.7 + sin(t * 12) * .25, fR: 3 + cos(t * 12) * .4, aL: -.7, fL: .7, lean: .05, tL: -.3, sL: -.2, tR: .3, sR: .2 }),
  cactus: t => t % 3.4 > 2.8 ? { aL: -1.55, fL: -3, aR: 1.55, fR: 3.1, lean: sin(t * 40) * .04 } : { aL: -1.55, fL: -3.1, aR: 1.55, fR: 3.1, tL: -.02, sL: 0, tR: .02, sR: 0 },
  robot: t => { const b = Math.floor(t * 2.5), a = [.2, 1.5, 1.5, 2.8][b % 4], c = [1.5, .1, 2.9, 1.5][b % 4]; return { aL: -a, fL: -c, aR: c, fR: a, lean: [0, .12, 0, -.12][b % 4], head: [.2, 0, -.2, 0][b % 4], tL: -.12, tR: .12 }; },
  lost: t => ({ aR: 1, fR: 1.7, aL: 1, fL: 2.5 + (t % 2 > 1 ? sin(t * 20) * .3 : 0), head: .25 + sin(t * 1.4) * .22 }),
  fence: t => { const u = t * 2.2 % 1, a = sin(u * PI); return { lean: .1 + a * .22, aR: 1.2 + a * .4, fR: 1.3 + a * .3, aL: -1.6, fL: -2.6, tR: .4 + a * .6, sR: .1 + a * .1, tL: -.45 - a * .3, sL: -.5 - a * .3 }; },
  flex: t => { const u = t * 1.3 % 2 < 1; return u ? { aL: -1.6, fL: -2.9, aR: 1.6, fR: 2.9, lean: -.08 } : { aL: -.7, fL: .8, aR: .9, fR: -.6, lean: .16 }; },
  magic: t => { const u = tri(t * .8); return { aR: 1.2 + u * 1.2, fR: 1.4 + u * 1.5 + sin(t * 9) * .2, aL: -.8, fL: -1.5, lean: -.06 }; },
  umbrella: t => ({ aR: 1.5, fR: 2.9 + sin(t * 2) * .1, aL: -.9, fL: -1.5, tL: -.1 + sin(t * 3) * .3, sL: -.2, tR: .1 - sin(t * 3) * .3, sR: 0, lift: 6 + sin(t * 2) * 6 }),
  sob: t => ({ ...CLIPS.sit(t), head: .35 + sin(t * 20) * .05, lean: .22, aL: 1.2, fL: 2.6, aR: 1.1, fR: 1.5 }),
  juggle: t => ({ aL: -.5 + sin(t * 11) * .2, fL: 1.3 + sin(t * 11) * .5, aR: .5, fR: 1.6 - sin(t * 11) * .5, head: -.2, lean: -.05 }),
  sneak: t => ({ lean: .3, head: sin(t * 3) * .4, tL: .5, sL: -.5, tR: .7, sR: -.3, aL: .9, fL: 2.1, aR: 1, fR: .4 }),
  shout: t => ({ aR: 1.4, fR: 2.3, lean: .1 + Math.max(0, sin(t * 6)) * .1, aL: -.9, fL: .8 }),
  popcorn: t => CLIPS.snack(t),
  lecture: t => ({ aL: 1.9, fL: 2.6 + sin(t * 8) * .25, aR: .7, fR: 1.5, head: -.05 }),
  swim: t => ({ lean: 1.05, head: -.7, aL: sin(t * 7) * 2.4 + 1.5, fL: sin(t * 7) * 2.4 + 1.6, aR: -sin(t * 7) * 2.4 + 1.5, fR: -sin(t * 7) * 2.4 + 1.6, tL: -.2, sL: -.7, tR: .5, sR: -.2 }),
};
Object.assign(CLIPS, STICK_PLAY.clips);
/* ---------- the layer's clock: tasks, extras, sparks ---------- */
const CUT = {}, tasks = [], things = [], bits = [];
let job = null, mouse = null, last = 0;
const calm = p => { p.catch(() => {}); return p; };   /* a cut act leaves promises nobody is waiting for */
const run = (j, ms, step) => calm(new Promise((ok, no) => tasks.push({ j, t: 0, ms, step, ok, no })));
class Thing {
  constructor(name, x, y, into = extras) { this.g = el('g', {}, into); this.halo = el('g', { class: 'halo' }, this.g); this.halo.innerHTML = fat(CAST[name]).replace(/<path class="(beam|glow)".*?\/>|<circle class="glow".*?\/>/g, ''); this.art = el('g', {}, this.g); this.art.innerHTML = CAST[name]; Object.assign(this, { name, x, y, f: 1, s: 1, r: 0, a: 1 }); things.push(this); this.draw(); }
  draw() { const S = unit() * .92 * this.s; this.g.setAttribute('transform', `translate(${this.x.toFixed(1)} ${this.y.toFixed(1)}) rotate(${this.r.toFixed(1)}) scale(${(S * this.f).toFixed(3)} ${S.toFixed(3)})`); this.g.setAttribute('opacity', clamp(this.a, 0, 1)); }
  gone() { this.dead = true; }
}
const puff = (x, y, n = 9, r = 34) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + Math.random(); bits.push({ e: el('circle', { r: 9, fill: '#fff8e6', stroke: INK, 'stroke-width': 1.6 }, front), x, y, vx: cos(a) * r * 3, vy: sin(a) * r * 3 - 20, life: .55, t: 0, g: 0, size: 1 }); } };
const spark = (what, x, y, o = {}) => { const e = el('g', {}, front); e.innerHTML = CAST[what] ? `<g class="halo">${fat(CAST[what])}</g>${CAST[what]}` : what; bits.push({ e, x, y, vx: 0, vy: -46, life: 1.3, t: 0, g: 0, size: unit(), svg: 1, ...o }); };
const word = s => `<text text-anchor="middle" font-family="Limelight,serif" font-size="25" fill="#c9270f" stroke="#fff8e6" stroke-width="6" paint-order="stroke" stroke-linejoin="round">${s}</text>`;
const star = '<path d="M0-9L2.6-2.8L9-2.4L4 1.8L5.6 8L0 4.4L-5.6 8L-4 1.8L-9-2.4L-2.6-2.8Z" fill="#f9d65c" stroke="#1d1511" stroke-width="1.5" stroke-linejoin="round"/>';

/* ---------- the man himself ---------- */
const man = new Fig(lead, 'usher'), zone = el('circle', { class: 'zone', r: 0 }, lead), hit = el('path', { class: 'hit', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, lead);
man.x = W * .8; man.mode = 'act'; let doll, hold, perch = null, lines = [], restT = 0, hurt = 0, air = 0, riseFrom, riseT = 0, trail = [], owed = 0;
const BONES = [['head', 'neck', 16], ['neck', 'hip', 30], ['head', 'hip', 45], ['neck', 'elL', 14], ['elL', 'haL', 14], ['neck', 'elR', 14], ['elR', 'haR', 14], ['hip', 'knL', 17], ['knL', 'ftL', 17], ['hip', 'knR', 17], ['knR', 'ftR', 17]];
const SHELF = '.card .poster,.film figure>.poster,.word .in>.poster,.way,.hall,.sign';
function shelves() { lines = []; for (const e of document.querySelectorAll(SHELF)) { const r = e.getBoundingClientRect(); if (r.width > 84 && r.top > 100 && r.top < H - 60 && r.right > 0 && r.left < W) lines.push({ e, l: r.left, r: r.right, t: r.top + 2 }); } }
function limp(vx = 0, vy = 0) { doll = {}; for (const n of JOINTS) doll[n] = { x: man.p[n][0], y: man.p[n][1], px: man.p[n][0] - vx / 180, py: man.p[n][1] - vy / 180 }; man.mode = 'doll'; restT = 0; air = 0; perch = null; man.pose = { ...REST }; shelves(); }
function flop(dt) {
  const S = unit(), G = 2300 * (man.w.float || 1), h = 1 / 180, steps = Math.min(8, Math.floor((owed += dt) / h)), drag = man.w.float ? .985 : .998, FL = floor(); let bang = 0; owed = Math.min(owed - steps * h, h);
  air += dt;
  for (let s = 0; s < steps; s++) {
    for (const n of JOINTS) { const p = doll[n]; if (hold?.n === n) { p.px = p.x; p.py = p.y; p.x = mix(p.x, hold.x, .55); p.y = mix(p.y, hold.y, .55); continue; } const vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag; p.px = p.x; p.py = p.y; p.x += clamp(vx, -26, 26); p.y += clamp(vy, -26, 26) + G * h * h; }
    for (let i = 0; i < 6; i++) for (const [a, b, len] of BONES) { const A = doll[a], B = doll[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, k = (d - len * S) / d / 2, wa = hold?.n === a ? 0 : hold?.n === b ? 2 : 1, wb = 2 - wa; A.x += dx * k * wa; A.y += dy * k * wa; B.x -= dx * k * wb; B.y -= dy * k * wb; }
    for (const n of JOINTS) {
      const p = doll[n], r = (n === 'head' ? 11 : 2.5) * S; if (hold?.n === n) continue;
      const vx = p.x - p.px, vy = p.y - p.py;
      const land = y => { bang = Math.max(bang, vy * 180); if (vy * 180 > 900 && !hold) doll.hard = true; p.y = y; p.py = y + vy * .34; p.px = p.x - vx * .72; };
      if (p.y > FL - r) land(FL - r);
      else if (!hold && vy > 0 && !/ha|el/.test(n)) for (const q of lines) if (p.py + r <= q.t + 1 && p.y + r > q.t && p.x > q.l - 4 && p.x < q.r + 4) { land(q.t - r); doll.on = q; break; }
      if (p.x < r) { bang = Math.max(bang, -vx * 180); p.x = r; p.px = r + vx * .55; } else if (p.x > W - r) { bang = Math.max(bang, vx * 180); p.x = W - r; p.px = W - r + vx * .55; }
      if (p.y < r) { p.y = r; p.py = r + vy * .4; }
    }
  }
  for (const n of JOINTS) man.p[n] = [doll[n].x, doll[n].y];
  const vx = (doll.neck.x - doll.neck.px) * 180, vy = (doll.neck.y - doll.neck.py) * 180, v = Math.hypot(vx, vy) + Math.hypot(doll.ftL.x - doll.ftL.px, doll.ftL.y - doll.ftL.py) * 60; man.sway = mix(man.sway, clamp(-vx * .05, -60, 60), .2);
  if (bang > 1000 && !hold && air > .1 && performance.now() - (doll.said || 0) > 420) { doll.said = performance.now(); hurt += bang / 1900; const at = doll.neck; spark(word(pick(['bonk', 'boing', 'oof', 'thud', 'splat'])), clamp(at.x, 60, W - 60), clamp(at.y - 40, 40, H - 60), { vy: -70, life: .8 }); for (let i = 0; i < 4; i++) spark(star, at.x, at.y, { vx: rnd(-160, 160), vy: rnd(-220, -60), g: 500, life: .8, spin: rnd(-400, 400) }); if (man.w.hat) popHat(); }
  man.mood = hold ? 'wow' : v > 420 ? 'scared' : hurt > .9 ? 'dizzy' : 'flat';
  if (!hold && !doll.hard) { const a = ahead(); if (a) return level(a); }
  if (!hold) { restT = v < 60 ? restT + dt : 0; if (restT > .22 || air > 7) getUp(); }
}
/* ---------- landing: on his feet if he's slow enough, in his own way if he's quicker, in a heap if he's quicker still ---------- */
let fl = null, eager = false;
const pull = () => 2300 * (man.w.float || 1), slow = () => (man.w.float ? .985 : .998) ** 180;   /* the same as in flop */
const drift = () => { let x = 0, y = 0; for (const n of JOINTS) { x += doll[n].x - doll[n].px; y += doll[n].y - doll[n].py; } return [x * 180 / 11, y * 180 / 11]; };
/* If he's about to come down, where, how soon and how hard. */
function ahead() {
  const L = 34 * unit(), k = slow() ** (1 / 60); let [vx, vy] = drift(), { x, y } = doll.hip; if (y + L < floor() - 1400) return null;
  for (let t = 0; t < .45; t += 1 / 60) {
    vx *= k; vy = vy * k + pull() / 60; const ny = y + vy / 60; x = clamp(x + vx / 60, 12, W - 12);
    const q = vy > 0 && lines.find(q => y + L <= q.t + 8 && ny + L > q.t && x > q.l + 4 && x < q.r - 4);
    if (vy > 0 && (q || ny + L >= floor())) return { t, q, vx, v: Math.hypot(vy, vx * .35) }; y = ny;
  }
  return null;
}
const wrap = a => Math.atan2(sin(a), cos(a));
/* Reads his pose off the rag doll, so he can carry on from it. */
function posed() {
  const P = man.p, ang = (a, b) => Math.atan2((P[b][0] - P[a][0]) * man.f, P[b][1] - P[a][1]), rot = wrap(PI - ang('hip', 'neck')), l = (a, b) => wrap(ang(a, b) + rot);
  return { ...REST, rot, head: clamp(wrap(PI - rot - ang('neck', 'head')), -.8, .8), aL: l('neck', 'elL'), fL: l('elL', 'haL'), aR: l('neck', 'elR'), fR: l('elR', 'haR'), tL: l('hip', 'knL'), sL: l('knL', 'ftL'), tR: l('hip', 'knR'), sR: l('knR', 'ftR') };
}
function level(a) {
  const own = STICK_PLAY.falls[man.outfit] || { feet: 1100, most: 1850, how: 'roll', fly: 'dive' }, how = still.matches || a.v < own.feet ? 'feet' : a.v < own.most ? own.how : '';
  if (!how) { doll.hard = true; return; }
  const [vx, vy] = drift(); if (Math.abs(vx) > 50) man.f = Math.sign(vx); man.pose = posed(); const fly = how === 'feet' || a.q ? 'brace' : own.fly, r0 = man.pose.rot, near = r => [r - 2 * PI, r, r + 2 * PI].reduce((p, q) => Math.abs(q - r0) < Math.abs(p - r0) ? q : p);
  const left = Math.max(.1, a.t), r1 = fly === 'dive' ? near(1.9) : fly === 'tuck' ? (left > .22 ? 2 * PI : near(0)) : fly === 'bum' ? near(-.35) : fly === 'back' ? near(-PI / 2) : near(0);
  fl = { x: doll.hip.x, y: doll.hip.y, vx, vy, q: a.q, how, v: a.v, left, t: 0, r0, r1 }; man.turn = r0; man.clip = ''; man.play(fly === 'back' ? 'stiff' : fly); man.pose.rot = r0; man.mode = 'flight'; man.mood = how === 'feet' ? 'flat' : 'wow'; glide(0);
}
function glide(dt) {
  const k = slow() ** dt; fl.t += dt; fl.vx *= k; fl.vy = fl.vy * k + pull() * dt; fl.x += fl.vx * dt; fl.y += fl.vy * dt; if (fl.x < 12 || fl.x > W - 12) { fl.x = clamp(fl.x, 12, W - 12); fl.vx *= -.45; }
  const u = clamp(fl.t / (fl.left * .92), 0, 1); man.turn = mix(fl.r0, fl.r1, u * (2 - u)); man.act(dt); if (still.matches) man.turn = 0;
  man.x = fl.x; const g = man.goal(); man.y += fl.y - g.hip[1]; man.set(man.goal()); man.sway = mix(man.sway, clamp(-fl.vx * .05, -60, 60), .2);
  const r = fl.q?.e.isConnected && fl.q.e.getBoundingClientRect(), y = r ? r.top + 2 : floor(); if (man.y >= y && fl.vy >= 0) touch(r, y);
}
function touch(r, y) {
  const f = fl; fl = null; api.last = f; man.mode = 'act'; hurt = 0; owed = 0; man.y = y; perch = r ? { e: f.q.e, dx: man.x - r.left, l: r.left, r: r.right } : null;
  direct(async c => { Object.assign(c, { v: f.v, vx: f.vx, r: man.turn }); if (still.matches) return; await STICK_PLAY.land[f.how](c); if (eager) { eager = false; setTimeout(poke, 60); } });
}
let hatT = -1; const popHat = () => { if (hatT < 0) hatT = 0; };
function getUp() {
  const hip = doll.hip; man.x = clamp(hip.x, 30, W - 30); man.y = floor(); perch = null;
  shelves(); const q = lines.find(q => hip.y < q.t + 6 && hip.y > q.t - 62 * unit() && hip.x > q.l && hip.x < q.r);
  if (q) { perch = { e: q.e, dx: hip.x - q.l }; man.y = q.t; } else if (hip.y < floor() - 70 * unit()) { man.mode = 'fall'; man.vy = 0; man.play('fall'); man.y = Math.min(floor(), hip.y + 34 * unit()); return; }
  man.f = Math.random() < .5 ? 1 : -1; riseFrom = JSON.parse(JSON.stringify(man.p)); riseT = 0; man.mode = 'rise'; man.play('idle'); man.pose = { ...REST };
}
function drop() { perch = null; man.mode = 'fall'; man.vy = 0; man.play('fall'); man.mood = 'wow'; cut(); }
function mind(dt, now) {
  if (perch) { const r = perch.e.isConnected ? perch.e.getBoundingClientRect() : null; if (!r || r.top < 64 || r.top > H - 30 || !r.width) drop(); else { perch.l = r.left; perch.r = r.right; man.y = r.top + 2; if (man.mode === 'rise' || !man.goalX) man.x = r.left + clamp(perch.dx, 6, r.width - 6); } }
  else if (man.mode !== 'fall' && man.mode !== 'flight' && !man.hung) man.y = floor();
  if (man.mode === 'doll') return flop(dt); if (man.mode === 'flight') return glide(dt);
  if (man.mode === 'fall') { man.vy += 2100 * (man.w.float || 1) * dt; man.y += man.vy * dt; man.act(dt); if (man.y >= floor()) { fl = { how: 'feet', v: man.vy, vx: 0 }; man.turn = 0; touch(null, floor()); } return; }
  if (man.mode === 'rise') {
    riseT += dt; const wait = hurt > .9 ? 1.5 : .25, u = clamp((riseT - wait) / .55, 0, 1), e = u * u * (3 - 2 * u), to = man.goal();
    if (riseT < wait) { man.mood = hurt > .9 ? 'dizzy' : 'flat'; if (hurt > .9 && Math.random() < dt * 7) spark(star, man.p.head[0] + rnd(-20, 20), man.p.head[1] - 14, { vy: -30, life: .7, spin: 200 }); }
    for (const n of JOINTS) man.p[n] = [mix(riseFrom[n][0], to[n][0], e), mix(riseFrom[n][1], to[n][1], e)];
    man.t += dt; if (u === 1) { const was = hurt; hurt = 0; eager = false; man.mode = 'act'; man.mood = 'happy'; wake(was > 1.6 ? .1 : rnd(.6, 1.4), was > 1.6 ? 'huff' : ''); } return;
  }
  if (man.goalX) {
    const g = man.goalX, d = g.x - man.x, st = Math.min(Math.abs(d), g.v * unit() * dt); man.x += Math.sign(d) * st; man.stride += st / unit() / (g.gait === 'run' || g.gait === 'panic' ? 19 : 13); if (!g.back) man.f = Math.sign(d) || man.f; else man.f = -Math.sign(d) || man.f;
    if (perch) perch.dx = man.x - perch.l; man.sway = mix(man.sway, -g.v * .1 * man.f, .1);
    if (Math.abs(d) < .6) { man.goalX = null; g.ok(); }
  } else man.sway = mix(man.sway, still.matches ? 0 : sin(now / 700) * 3, .08);
  man.act(dt);
}
function frame(now) {
  requestAnimationFrame(frame); if (on && !document.hidden && !api.frozen) tick(Math.min(.04, (now - last) / 1000 || .016) * api.rate, now); last = now;
}
function tick(dt, now) {
  for (let i = tasks.length; i--;) { const t = tasks[i]; if (t.j.dead) { tasks.splice(i, 1); t.no(CUT); continue; } t.t += dt * 1000; const u = t.ms ? clamp(t.t / t.ms, 0, 1) : 1; t.step?.(u, dt); if (u === 1) { tasks.splice(i, 1); t.ok(); } }
  if (hatT >= 0) { hatT += dt; man.hatUp = Math.max(0, sin(clamp(hatT / .9, 0, 1) * PI) * 58); if (hatT > .9) { hatT = -1; man.hatUp = 0; } }
  mind(dt, now); man.lookAt = man.eyes || (mouse && now - mouse.t < 4000 ? mouse.p : null); man.draw(now);
  const S = man.S, P = man.p, j = l => 'M' + l.map(k => P[k].map(v => v.toFixed(0)).join(' ')).join('L'); hit.setAttribute('d', j(['haL', 'elL', 'neck', 'elR', 'haR']) + j(['ftL', 'knL', 'hip', 'knR', 'ftR']) + j(['head', 'hip']) + (man.mode === 'act' ? `M${(P.ftL[0] - 10).toFixed(0)} ${P.ftL[1].toFixed(0)}H${(P.ftR[0] + 10).toFixed(0)}` : '')); hit.setAttribute('stroke-width', 26 * S);
  const open = listening() && now - job.last < 3500 ? job.reach * S : 0; if (open !== zone.was) { zone.was = open; zone.setAttribute('r', open); zone.style.display = open ? '' : 'none'; } if (open) { zone.setAttribute('cx', P.hip[0].toFixed(0)); zone.setAttribute('cy', (P.hip[1] - 12 * S).toFixed(0)); }
  if (bub) { bub.t += dt; const w = bub.w, a = bub.who.p ? bub.who.p.head : [bub.who.x, bub.who.y - 20], x = clamp(a[0], w / 2 + 8, (document.documentElement.clientWidth || W) - w / 2 - 8), y = clamp(a[1] - 40 * S - (bub.who.w?.hat ? 8 : 0), 96, H - 84 * S); bub.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); bub.tail.setAttribute('transform', `translate(${clamp(a[0] - x, -w / 2 + 16, w / 2 - 16).toFixed(1)} 0)`); bub.g.setAttribute('opacity', clamp(Math.min(bub.t * 9, (bub.life - bub.t) * 5), 0, 1).toFixed(2)); if (bub.t > bub.life) hush(); }
  for (const a of cast) { a.act(dt); a.draw(now); }
  for (let i = things.length; i--;) { const t = things[i]; if (t.dead) { t.a -= dt * 4; if (t.a <= 0) { t.g.remove(); things.splice(i, 1); continue; } } else if (t.vx) { t.x += t.vx * dt; if (t.x < -140 || t.x > W + 140) t.dead = true; } t.draw(); }
  for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; if (b.t > b.life) { b.e.remove(); bits.splice(i, 1); continue; } b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const u = b.t / b.life; if (!b.svg) { b.vx *= .94; b.vy *= .94; } b.e.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${((b.spin || 0) * b.t).toFixed(0)}) scale(${(b.size * (b.svg ? 1 : 1 + u * 1.2)).toFixed(2)})`); b.e.setAttribute('opacity', (u > .6 ? (1 - u) / .4 : 1).toFixed(2)); }
}
/* what he says, in a bubble that follows him */
let bub = null; const hush = () => { bub?.g.remove(); bub = null; };
function note(s, ms = 2000, who = man) {
  hush(); const g = el('g', { class: 'bub', opacity: 0 }, talk), box = el('rect', { rx: 11, fill: '#fff8e6', stroke: INK, 'stroke-width': 1.8 }, g), tail = el('path', { d: 'M-7-1L0 10L7-1', fill: '#fff8e6', stroke: INK, 'stroke-width': 1.8 }, g), t = el('text', { 'text-anchor': 'middle', y: -11, 'font-family': 'Jost,sans-serif', 'font-size': 17, 'font-weight': 600, fill: INK }, g);
  t.textContent = s; const w = (t.getComputedTextLength?.() || s.length * 8.4) + 26; for (const [k, v] of [['x', -w / 2], ['y', -32], ['width', w], ['height', 32]]) box.setAttribute(k, v); bub = { g, tail, who, w, t: 0, life: ms / 1000 };
}

/* ---------- taps ----------
   While he's playing, a click or a touch near him, or on an empty part of the page, is part of the game. Links and buttons always come first. */
const BUSY = 'a,button,input,select,textarea,label,summary,dialog,iframe,video,canvas,[role=button],[contenteditable],.bar,#hotel .foyer,#details,#step,.atlas,.manor,.chart,.safe,.train,.dial';
const listening = () => !!job?.game && !job.dead, empty = t => t instanceof Element && !svg.contains(t) && !t.closest(BUSY);
let press = null, used = 0;
function tap(x, y, him) {
  const now = performance.now(), t = { x, y, him, t: now }; let best = 1e9; if (him) for (const n of JOINTS) { const d = Math.hypot(man.p[n][0] - x, man.p[n][1] - y); if (d < best) { best = d; t.at = n; } }
  mouse = { p: [x, y], t: now }; if (!listening()) return poke(t); job.last = now; job.taps.push(t); if (job.taps.length > 6) job.taps.shift(); job.ear?.();
}
const wanted = e => e.target === zone || empty(e.target) && (listening() || on && man.mode === 'act' && !perch && !still.matches && STICK_PLAY.near.includes(man.outfit) && Math.abs(e.clientX - man.x) < 62 * unit() && e.clientY > floor() - 40 * unit());
addEventListener('pointerdown', e => { press = null; if (!e.isPrimary || e.button || !wanted(e)) return; if (e.pointerType === 'mouse') { used = performance.now(); tap(e.clientX, e.clientY); } else press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
addEventListener('pointerup', e => { const p = press; press = null; if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 14 && performance.now() - p.t < 700) tap(p.x, p.y); }, true);
addEventListener('pointercancel', () => { press = null; }, true);
addEventListener('mousedown', e => { if (performance.now() - used < 80) e.preventDefault(); }, true);   /* quick clicks shouldn't select the words underneath */
addEventListener('keydown', e => { if (e.key === 'Escape' && listening()) { cut(); man.play('idle'); man.mood = 'happy'; wake(); } });

/* ---------- picking him up ---------- */
hit.addEventListener('pointerdown', e => {
  if (e.button) return; e.preventDefault(); try { hit.setPointerCapture(e.pointerId); } catch {} if (!listening()) cut(); eager = false; let best = 1e9, n = 'neck';
  for (const k of JOINTS) { const d = Math.hypot(man.p[k][0] - e.clientX, man.p[k][1] - e.clientY); if (d < best) { best = d; n = k; } }
  hold = { n, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), id: e.pointerId, far: 0, slack: e.pointerType === 'mouse' ? 7 : 12 }; hurt = 0;
});
hit.addEventListener('pointermove', e => {
  if (!hold) return; hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0));
  if (hold.far > hold.slack && man.mode !== 'doll') { const h = hold; hold = null; cut(); limp(); hold = h; svg.classList.add('held'); }
  hold.x = e.clientX; hold.y = e.clientY; trail.push([e.clientX, e.clientY, performance.now()]); if (trail.length > 6) trail.shift();
});
const letGo = e => {
  if (!hold) return; const h = hold; hold = null; svg.classList.remove('held');
  if (man.mode === 'doll') { const now = performance.now(), t = trail.find(p => now - p[2] < 90), dt = t ? Math.max(16, now - t[2]) / 1000 : 1, vx = t ? clamp((h.x - t[0]) / dt, -2600, 2600) : 0, vy = t ? clamp((h.y - t[1]) / dt, -2600, 2600) : 0; for (const n of JOINTS) { const p = doll[n], w = n === h.n ? 1 : .82; p.px = p.x - vx * w / 180; p.py = p.y - vy * w / 180; } shelves(); air = 0; restT = 0; }
  else if (e.type === 'pointerup') tap(h.x0, h.y0, true); else if (!job) wake(1);
  trail = [];
};
hit.addEventListener('pointerup', letGo); hit.addEventListener('pointercancel', letGo);
hit.addEventListener('contextmenu', e => { if (hold) e.preventDefault(); });
addEventListener('pointermove', e => { mouse = { p: [e.clientX, e.clientY], t: performance.now() }; }, { passive: true });
addEventListener('resize', () => { W = innerWidth; H = innerHeight; man.x = clamp(man.x, 20, W - 20); });
let scrolls; addEventListener('scroll', () => { if (man.mode === 'doll' && !scrolls) scrolls = setTimeout(() => { scrolls = 0; if (man.mode === 'doll') shelves(); }, 90); }, { passive: true });

/* ---------- directing ---------- */
const cast = [];
const reset = () => { man.goalX = null; man.eyes = null; man.hung = false; man.g.style.display = ''; man.alpha = 1; man.size = 1; man.snap = 0; man.neckUp = 0; man.jig = 1; };
function cut() { if (job) { job.dead = true; job.clean(); job = null; } hush(); reset(); }
function direct(script, then = true, game = false) {
  cut(); const j = job = { dead: false, made: [], game, taps: [], reach: 78, last: performance.now(), clean() { for (const t of j.made) t.gone(); j.made = []; } };
  const c = {
    man, W, H, floor: man.y, perch: () => perch, S: unit(),
    wait: ms => run(j, ms), tick: (ms, f) => run(j, ms, f),
    play: (clip, ms = 0, mood) => { man.play(clip); if (mood) man.mood = mood; return run(j, ms); },
    go: (x, gait = 'walk', v = { walk: 78, run: 235, panic: 260, tiptoe: 52, zombie: 40, moonwalk: 74 }[gait]) => calm(new Promise((ok, no) => { const lo = perch ? perch.l + 8 : 24, hi = perch ? perch.r - 8 : W - 24; man.play(gait); man.goalX = { x: clamp(x, lo, hi), v, gait, back: gait === 'moonwalk', ok: () => { if (j.dead) return no(CUT); man.play('idle'); ok(); } }; run(j, 14000).catch(no); })),
    thing: (n, x, y = c.floor, into) => { const t = new Thing(n, x, y, into); j.made.push(t); return t; }, back: (n, x, y = c.floor) => c.thing(n, x, y, sets), ahead: (n, x, y = c.floor) => c.thing(n, x, y, front),
    ease: (t, to, ms, kind = 'io') => { const from = {}; for (const k in to) from[k] = t[k]; return run(j, ms, u => { const e = kind === 'in' ? u * u : kind === 'out' ? 1 - (1 - u) ** 2 : kind === 'line' ? u : u * u * (3 - 2 * u); for (const k in to) t[k] = mix(from[k], to[k], e); }); },
    friend: (outfit, x) => { const f = new Fig(extras, outfit); f.x = x; f.y = c.floor; cast.push(f); j.made.push({ gone() { puff(f.x, f.y - 40 * unit(), 6, 22); f.gone(); cast.splice(cast.indexOf(f), 1); } }); return f; },
    stroll: (f, x, v = 78, gait = 'walk') => { f.play(gait); f.f = Math.sign(x - f.x) || 1; const from = f.x, ms = Math.abs(x - from) / v / unit() * 1000; return run(j, ms, u => { f.x = mix(from, x, u); f.stride += v * unit() * .016 / 13 / unit(); }).then(() => f.play('idle')); },
    until: (f, max = 2e4) => calm(new Promise((ok, no) => { const t = { j, t: 0, ms: max, step: (u, dt) => { if (u < 1 && f(dt)) t.ms = t.t; }, ok, no }; tasks.push(t); })),
    /* the visitor's next click or touch, or null if none comes in time */
    tap: ms => { while (j.taps.length && performance.now() - j.taps[0].t > 500) j.taps.shift(); if (j.taps.length) return run(j, 1).then(() => j.taps.shift() || null); return calm(new Promise((ok, no) => { const t = { j, t: 0, ms, ok: () => { j.ear = null; ok(j.taps.shift() || null); }, no }; j.ear = () => { t.ms = Math.max(1, t.t); }; tasks.push(t); })); },
    taps: () => j.taps.splice(0), reach: r => { j.reach = r; }, pointer: () => mouse ? { x: mouse.p[0], y: mouse.p[1], ago: performance.now() - mouse.t } : { x: W / 2, y: H * .4, ago: 1e9 },
    loose: (t, vx) => { j.made.splice(j.made.indexOf(t), 1); t.vx = vx; },   /* runs off by itself, even once the act is over */
    note, deal: (name, l) => l.includes(api.force) ? api.force : draw1(name, l), dress: name => { if (!j.was) { const was = j.was = man.outfit; j.made.push({ gone() { if (man.outfit !== was) man.wear(was); } }); } man.wear(name); },
    hurl: (n, a, b, ms = 500, h = 60, spin = 360, keep) => { const t = c.ahead(n, a[0], a[1]); return run(j, ms, u => { const q = typeof b === 'function' ? b() : b; t.x = mix(a[0], q[0], u); t.y = mix(a[1], q[1], u) - 4 * h * u * (1 - u); t.r = spin * u; }).then(() => { if (!keep) t.gone(); return t; }); },
    leave: f => { const i = j.made.findIndex(m => m === f); if (f.gone) f.gone(); }, spark, puff, star, word, above: () => man.p.head[1] - 26 * unit(), popHat, limp: (vx, vy, dy = 0) => { reset(); if (dy) for (const n of JOINTS) man.p[n][1] += dy; hush(); limp(vx, vy); j.dead = true; j.clean(); job = null; throw CUT; }, other: () => man.x < W / 2 ? 1 : -1, room: () => here,
  };
  script(c).then(() => 1, e => { if (e !== CUT) console.error(e); return 0; }).then(done => { if (j !== job) return; j.clean(); job = null; reset(); man.play('idle'); man.mood = 'happy'; if (then && done) wake(); });
}
let nextT, asked = 0, lastShow = 0, here = 'home', turn = 0; const bag = {};
const draw1 = (name, l) => { let b = bag[name]; if (!b?.length) b = bag[name] = [...l].sort(() => Math.random() - .5); return b.pop(); };
function wake(s = rnd(2.2, 5.5), mode = '') { clearTimeout(nextT); if (still.matches || !on) return; nextT = setTimeout(() => { if (document.hidden || man.mode !== 'act' || job || hold) return wake(1.5); perform(mode); }, s * 1000); }
function perform(mode) {
  const acts = STICK_ACTS, now = performance.now();
  if (mode === 'huff') return direct(acts.huff);
  if (perch) return direct(Math.random() < .3 ? acts.jumpDown : pick(acts.shelf));
  if (asked < 2 && STICK_PLAY.play[man.outfit] && Math.random() < .4) { asked++; return direct(async c => { note(STICK_PLAY.invite[man.outfit] || 'Tap me.', 2600); await c.play('wave', 2200, 'glad'); }); }   /* says once or twice a visit that there's a game */
  if (mode === 'show' || now - lastShow > 38000 && Math.random() < .5) { lastShow = now; const l = [...(acts.rooms[here] || []), ...(Math.random() < .4 || !acts.rooms[here] ? acts.anywhere : [])]; return direct(draw1('show-' + here, l)); }
  direct(Math.random() < .34 ? acts.costume : draw1('solo', acts.solo));
}
/* Someone touched him: each costume has its own game. On a shelf he hops down first. */
function poke(t) {
  if (!on || man.mode !== 'act') return; man.mood = 'glad'; if (still.matches) { note('Hello', 1600); return; }
  t ||= { x: man.x, y: man.p.hip[1], him: true, at: 'hip', t: performance.now() }; const p = STICK_PLAY.play[man.outfit];
  if (perch) return direct(async c => { asked = 9; eager = !!p; note('Coming down', 900); await STICK_ACTS.jumpDown(c); });
  asked = 9; direct(p ? c => p(c, t) : draw1('poke', STICK_ACTS.poke), true, !!p);
}

/* ---------- a new page, a new outfit ---------- */
function page(at, room) {
  here = RAIL[at] && !room ? at : room || 'home'; if (!on) return;
  const next = pick((RAIL[here] || RAIL.home).filter(n => n !== man.outfit)), first = !turn++;
  if (perch) { perch = null; if (man.mode === 'act' || man.mode === 'rise') { cut(); man.mode = 'fall'; man.vy = 0; man.play('fall'); } }
  if (first || still.matches) { man.wear(next); if (first && !still.matches) direct(STICK_ACTS.enter); return; }
  if (man.mode !== 'act') { puff(man.p.neck[0], man.p.neck[1]); man.wear(next); return; }
  direct(async c => { c.play('spin', 0, 'glad'); let k = 0; await c.tick(230, () => { if (++k % 3 === 0) man.f *= -1; }); puff(man.x, man.p.neck[1] + 10); man.wear(next); await c.tick(260, () => { if (++k % 3 === 0) man.f *= -1; }); await c.play('idle', 350); }, false);
  eager = false; clearTimeout(nextT); wake(turn % 2 ? rnd(1.6, 3) : rnd(2.4, 4), turn % 2 ? 'show' : 'costume');
}
function power(v) { on = v; try { localStorage.setItem('argent-stick', v ? 'on' : 'off'); } catch {} cut(); svg.style.display = v ? '' : 'none'; if (v) { man.mode = 'act'; man.x = W * .7; perch = null; man.wear(pick(RAIL[here] || RAIL.home)); puff(man.x, floor() - 40); man.play(still.matches ? 'idle' : 'wave'); man.mood = 'glad'; wake(2); } else clearTimeout(nextT); }
svg.style.display = on ? '' : 'none'; requestAnimationFrame(frame);
const api = { frozen: false, rate: 1, tick, page, power, poke, tap, note, force: null, last: null, throwTo: (x, y, vx, vy) => { cut(); hold = null; const dx = x - man.p.hip[0], dy = y - man.p.hip[1]; for (const n of JOINTS) { man.p[n][0] += dx; man.p[n][1] += dy; } limp(vx, vy); }, get on() { return on; }, man, direct, cut, limp, get perch() { return perch; }, get job() { return job; }, things, cast, wake, stop: () => clearTimeout(nextT) };
return api;
})();
