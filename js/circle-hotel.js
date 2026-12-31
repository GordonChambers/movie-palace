/* The Argent in three dimensions: a lobby, a lift, twelve floors and the moon.
   The world is measured in metres. The lobby floor is y 0, floor n is at n * FH, and you walk towards minus z. */
const HOTEL = (() => {
const FH = 8.6, ROOF = 13 * FH, GOLD = '#f2c56a', T = self.THREE, sin = Math.sin, cos = Math.cos, PI = Math.PI;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), glide = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
let R, scene, cam, mats = {}, W = 1, H = 1, small, calm, on = false, box = null, last = 0, dead = false;
let lobby, doorL, doorR, needle, car, gateL, gateR, shaft, flats = [], room = null, sky, moon, land, prize, cases = [], glows = [], motes, carLamp, roomDust, shards;
const S = { y: 0, z: 0, out: 0, view: 1, doors: 0, gate: 0, pan: 0, panTo: 0, shake: 0, lights: 0, place: 'lobby', lift: 0, fly: 0, words: 0, walk: 0 };   /* where everything is right now */

/* ---------- time ---------- */
const tasks = []; let hurry = 1;
let halted = false;   /* set when a ride is called off halfway: every step left of it gives up */
const run = (ms, f, e = glide) => { const p = new Promise((ok, no) => { if (halted) return no(halted); if (calm) { f(1); return ok(); } tasks.push({ t: 0, ms, f: u => f(e(u)), ok, no }); }); p.catch(() => {}); return p; };
const go = (key, to, ms, e) => { const from = S[key]; return run(ms, u => { S[key] = mix(from, to, u); }, e); };

/* ---------- making things ---------- */
const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
class Pile {   /* many small shapes, drawn as one */
  constructor() { this.l = {}; }
  add(m, g, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))); (this.l[m] ||= []).push(g); return this; }
  box(m, w, h, d, x, y, z, rz) { return this.add(m, new T.BoxGeometry(w, h, d), x, y, z, rz); }
  into(group) {
    for (const m in this.l) { const gs = this.l[m], out = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new T.BufferAttribute(a, n)); } gs.forEach(g => g.dispose()); const mesh = new T.Mesh(out, mats[m]); mesh.name = m; group.add(mesh); }
    return group;
  }
}
const slab = (pts, d, bevel = .012) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); };
const ring = (r0, r1, d, a0 = 0, a1 = PI) => { const s = new T.Shape(); s.absarc(0, 0, r1, a0, a1); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 40 }); };
const disc = (r1, d, a0, a1) => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(cos(a0) * r1, sin(a0) * r1); s.absarc(0, 0, r1, a0, a1); s.lineTo(0, 0); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 40 }); };
const plane = (w, h, m, x = 0, y = 0, z = 0) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); return p; };
let puff; const glow = (into, x, y, z, w, h, c, o) => { const m = new T.SpriteMaterial({ map: puff, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), s = new T.Sprite(m); s.position.set(x, y, z); s.scale.set(w, h, 1); s.userData.o = o; into.add(s); return s; };

function materials() {
  const e = new T.Scene(), strip = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .1), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.background = new T.Color('#0b0806'); strip(9, 1.2, 0, 7, 5, '#ffe2a8', 7); strip(9, .8, 0, 5, -8, '#ffcf80', 4); strip(1.1, 9, -8, 1, 3, '#ffdca0', 6); strip(1.1, 9, 8, 1, 3, '#ffdca0', 6); strip(.5, 8, -3, 0, 9, '#fff2d6', 8); strip(.5, 8, 4, 0, 9, '#fff2d6', 5); strip(14, 4, 0, -7, 2, '#3a1c10', 1.5); strip(3, 5, -7, 2, -6, '#1f6a5c', 2.4); strip(3, 5, 7, 2, -6, '#1f6a5c', 2.4);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(e, .015).texture; pm.dispose();
  const q = small ? 512 : 1024, wall = tex(PAINT.marble(q, '#0b1613', ['#c8a45c', '#4f7d6d', '#1f4438'], 90)); wall.wrapS = wall.wrapT = T.RepeatWrapping; wall.repeat.set(.22, .22);
  const oxide = tex(PAINT.marble(q, '#3a0b12', ['#a8472f', '#7a1c22', '#d9a45a'], 60, 21));
  const M = o => new T.MeshStandardMaterial(o);
  mats = { wall: M({ map: wall, roughness: .2, metalness: .12, envMapIntensity: .7 }), brass: M({ color: GOLD, metalness: 1, roughness: .22, envMapIntensity: 1.6 }), satin: M({ color: '#cf9440', metalness: 1, roughness: .38, envMapIntensity: 1.35 }), pale: M({ color: '#ffe6ad', metalness: 1, roughness: .2, envMapIntensity: 1.6 }), ink: M({ color: '#08090a', metalness: .2, roughness: .14, envMapIntensity: .75 }), ox: M({ map: oxide, roughness: .22, metalness: .1, envMapIntensity: .8 }), lit: new T.MeshBasicMaterial({ color: new T.Color('#ffe3ab').multiplyScalar(1.5) }), dim: new T.MeshBasicMaterial({ color: '#c98a3c' }) };
  puff = tex(PAINT.words(128, 128, g => { const h = g.createRadialGradient(64, 64, 0, 64, 64, 64); h.addColorStop(0, '#ffffff'); h.addColorStop(.25, '#ffffff88'); h.addColorStop(1, '#ffffff00'); g.fillStyle = h; g.fillRect(0, 0, 128, 128); }));
}
const gilt = (w, h, draw, metal = true) => { const t = tex(PAINT.words(w, h, draw), false); return new T.MeshStandardMaterial({ color: '#ffd98c', alphaMap: null, map: null, transparent: true, metalness: metal ? 1 : 0, roughness: .22, envMapIntensity: 1.5, emissive: '#7a4a12', emissiveIntensity: .55, alphaTest: .02, onBeforeCompile: s => { s.uniforms.cut = { value: t }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D cut;varying vec2 vCut;').replace('#include <alphatest_fragment>', 'diffuseColor.a *= texture2D(cut, vCut).a;\n#include <alphatest_fragment>'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = uv;'); } }); };

/* ---------- the lobby ---------- */
function buildLobby() {
  lobby = new T.Group(); const p = new Pile(), D = 1.3, DH = 3.5;
  /* walls around the opening, with a skirting and three gold bands */
  p.box('wall', 9, 10, .3, -4.5 - D, 5, -.15).box('wall', 9, 10, .3, 4.5 + D, 5, -.15).box('wall', D * 2, 6.5, .3, 0, DH + 3.25, -.15);
  for (const s of [-1, 1]) { p.box('ink', 8.6, .42, .16, s * (4.3 + D + .2), .21, .06).box('brass', 8.6, .035, .2, s * (4.3 + D + .2), .43, .07); for (const [y, h] of [[4.62, .07], [4.76, .025], [4.84, .025]]) p.box('brass', 6.4, h, .06, s * (3.2 + 2.86), y, .03); }
  /* stepped frame round the doors */
  [[0, .13, .42, 'brass'], [.13, .16, .3, 'ink'], [.29, .06, .34, 'pale'], [.35, .2, .18, 'satin']].forEach(([o, w, d, m]) => { for (const s of [-1, 1]) p.box(m, w, DH + o + w, d, s * (D + o + w / 2), (DH + o + w) / 2, d / 2); p.box(m, (D + o) * 2, w, d, 0, DH + o + w / 2, d / 2); });
  /* the crown: a skyscraper made of rays, over the dial */
  const cy = DH + .55; for (let i = 0; i <= 32; i++) { const a = PI * (i / 32), k = Math.abs(i - 16), L = [3.7, 2.6, 3.1, 2.2, 2.65, 1.9, 2.25, 1.65, 1.95, 1.4, 1.65, 1.2, 1.35, 1, 1.1, .8, .8][k], r0 = 1.62, w = .035 + (k % 2 ? .02 : .05), d = k % 2 ? .1 : .2 - k * .006; p.add(k % 2 ? 'satin' : 'brass', slab([[r0, -w * .55], [r0 + L, -w * 1.5], [r0 + L + w * 2.4, 0], [r0 + L, w * 1.5], [r0, w * .55]], d), 0, cy, .02, a); if (!(k % 2)) p.add('pale', new T.SphereGeometry(.05, 10, 8), cos(a) * (r0 + L + .2), cy + sin(a) * (r0 + L + .2), .12); }
  p.add('ink', disc(1.5, .16, 0, PI), 0, cy, .02).add('satin', disc(.6, .2, 0, PI), 0, cy, .02).add('brass', ring(1.46, 1.6, .24), 0, cy, .02).add('pale', ring(1.38, 1.42, .2), 0, cy, .04).add('brass', ring(.62, .66, .19), 0, cy, .04).box('brass', 3.3, .1, .34, 0, cy - .05, .17).box('pale', 3.5, .035, .38, 0, cy - .12, .17);
  for (let i = 0; i < 24; i++) { const a = PI * (i + .5) / 24; p.add('satin', slab([[.66, -.012], [1.02, -.03], [1.02, .03], [.66, .012]], .01, .004), 0, cy, .19, a); }
  /* columns with fluting, fan capitals and lamps */
  for (const x of [-2.42, 2.42, -5.75, 5.75]) {
    p.add('ink', new T.CylinderGeometry(.36, .36, 5.3, 28), x, 2.95, .1); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9; p.box('brass', .022, 4.7, .03, x + cos(a) * .365, 2.85, .1 + sin(a) * .365); }
    p.box('ink', 1.02, .3, .9, x, .15, .1).box('brass', .92, .06, .82, x, .33, .1).box('satin', .84, .1, .76, x, .41, .1).add('brass', new T.TorusGeometry(.38, .035, 8, 28), x, 5.2, .1, 0, 0, PI / 2);
    for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9, k = Math.abs(i - 4); p.add(i % 2 ? 'satin' : 'pale', slab([[0, -.03], [.95 - k * .07, -.085], [1.02 - k * .07, 0], [.95 - k * .07, .085], [0, .03]], .08), x, 5.25, .36, a); }
    p.add('lit', new T.CylinderGeometry(.17, .05, .34, 14, 1, false, -PI / 2, PI), x, 3.55, .47); p.box('brass', .4, .035, .2, x, 3.73, .53).box('brass', .06, .3, .06, x, 3.3, .5).add('brass', new T.ConeGeometry(.05, .16, 8), x, 3.1, .5, PI);
    glows.push(glow(lobby, x, 4.1, .62, 1.9, 3, '#ffb95e', .5), glow(lobby, x, 3.62, .7, .9, .9, '#fff0cf', .8));
  }
  /* poster cases */
  for (const x of [-4.08, 4.08, -7.4, 7.4]) {
    p.box('brass', 1.86, .1, .16, x, .93, .1).box('brass', 1.86, .1, .16, x, 3.43, .1).box('brass', .1, 2.6, .16, x - .88, 2.18, .1).box('brass', .1, 2.6, .16, x + .88, 2.18, .1).box('ink', 1.7, 2.44, .04, x, 2.18, .03);
    for (let i = 0; i < 7; i++) { const k = Math.abs(i - 3); p.box(i % 2 ? 'satin' : 'pale', .13, .5 - k * .11, .1, x + (i - 3) * .15, 3.48 + (.5 - k * .11) / 2, .1); }
    p.box('lit', 1.3, .03, .08, x, 3.33, .13);
    const m = new T.MeshBasicMaterial({ color: '#777', toneMapped: false }), c = plane(1.56, 2.21, m, x, 2.17, .07); lobby.add(c); cases.push(c); glows.push(glow(lobby, x, 2.6, .3, 2.6, 3, '#ffc777', .14));
  }
  /* ceiling coves */
  for (let i = 0; i < 4; i++) { p.box('ink', 22, .3, .9 + i * .8, 0, 8.6 + i * .32, .4 + i * .4).box(i % 2 ? 'dim' : 'lit', 22, .03, .04, 0, 8.45 + i * .32, .86 + i * .8); }
  /* chandelier */
  const rods = []; [[1.35, 30, 1.05, 7.7], [1, 22, 1.15, 7.3], [.64, 14, 1.2, 6.9], [.28, 7, 1.15, 6.45]].forEach(([r, n, h, y]) => { p.add('brass', new T.TorusGeometry(r, .035, 6, 40), 0, y + h / 2, 3.4, 0, 0, PI / 2); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; rods.push([cos(a) * r, y, 3.4 + sin(a) * r, h]); } });
  const rm = new T.InstancedMesh(new T.CylinderGeometry(.026, .026, 1, 6), new T.MeshBasicMaterial({ color: '#ffe0a6', transparent: true, opacity: .62, blending: T.AdditiveBlending, depthWrite: false }), rods.length), mt = new T.Matrix4(); rods.forEach(([x, y, z, h], i) => rm.setMatrixAt(i, mt.compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(1, h, 1)))); lobby.add(rm); p.box('brass', .05, 3, .05, 0, 9.6, 3.4);
  glows.push(glow(lobby, 0, 7.2, 3.4, 5.4, 4.6, '#ffc270', .42));
  p.into(lobby);
  /* numerals on the dial, and the arrow */
  const num = gilt(1024, 512, g => { g.font = '78px Limelight'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 13; i++) { const a = PI * (1 + (i + .5) / 13), r = 424; g.save(); g.translate(512 + cos(a) * r, 500 + sin(a) * r); g.rotate(a + PI / 2); if (i === 12) { g.beginPath(); g.arc(0, 0, 30, .9, 5.4); g.arc(12, 0, 25, 5.1, 1.2, true); g.fill(); } else g.fillText(i + 1, 0, 4); g.restore(); } });
  lobby.add(plane(2.84, 1.42, num, 0, cy + .7 - .01, .2));
  needle = new T.Group(); const np = new Pile(); np.add('pale', slab([[-.035, 0], [-.012, .92], [-.075, .92], [0, 1.16], [.075, .92], [.012, .92], [.035, 0]], .03, .006), 0, 0, 0).add('pale', new T.CylinderGeometry(.13, .13, .1, 24), 0, 0, .03, 0, 0, PI / 2); np.into(needle); needle.position.set(0, cy + .02, .24); lobby.add(needle);
  /* doors: moon, rays and a tower in relief, one half mirrored */
  const leaf = s => { const g = new T.Group(), q = new Pile(), f = pts => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
    q.box('ink', D, DH, .07, s * D / 2, DH / 2, 0); const at = (m, pts, d) => q.add(m, slab(f(pts), d, .008), 0, 0, .035);
    at('brass', [[.03, .04], [1.26, .04], [1.26, .09], [.03, .09]], .03); at('brass', [[.03, 3.41], [1.26, 3.41], [1.26, 3.46], [.03, 3.46]], .03); at('brass', [[1.21, .09], [1.26, .09], [1.26, 3.41], [1.21, 3.41]], .03);
    const M = [0, 2.62], X = 1.16, Y = 3.36; for (let i = 0; i < 13; i++) { const a = -PI / 2 + .42 + i / 12 * (PI - .5), end = r => { const x = cos(r), y = sin(r); return Math.min(x > .001 ? X / x : 9, y > 0 ? (Y - M[1]) / y : 9, y < 0 ? 1.62 : 9); }, w = .05, r = [.5, end(a - w), end(a + w)]; at(i % 2 ? 'satin' : 'brass', [[cos(a) * r[0], M[1] + sin(a) * r[0]], [cos(a - w) * r[1], M[1] + sin(a - w) * r[1]], [cos(a + w) * r[2], M[1] + sin(a + w) * r[2]]], i % 2 ? .014 : .03); }
    const half = s > 0 ? [-PI / 2, PI / 2] : [PI / 2, PI * 1.5]; q.add("lit", disc(.27, .06, ...half), 0, M[1], .035).add('brass', ring(.32, .37, .045, ...half), 0, M[1], .035).add('satin', ring(.41, .43, .03, ...half), 0, M[1], .035);
    [[.5, 1.06, .03], [.4, 1.4, .045], [.29, 1.72, .06], [.18, 1.98, .075], [.08, 2.2, .09]].forEach(([w, h, d], i) => { at(i % 2 ? 'satin' : 'brass', [[.01, .62], [w, .62], [w, h], [.01, h]], d); for (let k = .06; k < w - .02; k += .11) at('ink', [[k, .7], [k + .035, .7], [k + .035, h - .08], [k, h - .08]], d + .004); });
    for (let i = 0; i < 5; i++) at(i % 2 ? 'satin' : 'pale', [[.01, .16 + i * .09], [X, .16 + i * .09 + .42 * (1 - i * .1)], [X, .2 + i * .09 + .42 * (1 - i * .1)], [.01, .2 + i * .09]], .025);
    return q.into(g); };
  doorL = leaf(-1); doorR = leaf(1); doorL.position.z = doorR.position.z = -.08; lobby.add(doorL, doorR);
  /* a polished floor: the room again, upside down, under slightly see-through marble */
  scene.add(lobby); const under = lobby.clone(true); under.scale.y = -1; under.name = 'under'; under.traverse(o => { if (o.isSprite) o.material = o.material.clone(), o.material.opacity *= .5; }); lobby.userData.under = under; lobby.userData.pairs = [[doorL, under.children[lobby.children.indexOf(doorL)]], [doorR, under.children[lobby.children.indexOf(doorR)]], [needle, under.children[lobby.children.indexOf(needle)]]]; scene.add(under);
  const f = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshStandardMaterial({ map: tex(PAINT.floor(small ? 1024 : 2048)), transparent: true, opacity: .8, roughness: .2, metalness: .1, envMapIntensity: .35 })); f.rotation.x = -PI / 2; f.position.set(0, 0, 5.2); f.name = 'floor'; lobby.add(f);
}

/* ---------- the lift ---------- */
function buildCar() {
  car = new T.Group(); const p = new Pile(), X = 1.32, Z0 = -.35, Z1 = -3.15, L = Z0 - Z1, zc = (Z0 + Z1) / 2;
  for (const s of [-1, 1]) {
    p.box('ox', .06, 3.6, L, s * X, 1.8, zc).box('brass', .05, .07, L, s * (X - .05), 1.02, zc).box('brass', .09, .05, L, s * (X - .09), 1.12, zc).box('ink', .05, .24, L, s * (X - .03), .12, zc).box('brass', .06, .03, L, s * (X - .04), .25, zc).box('brass', .06, .05, L, s * (X - .04), 3.2, zc);
    for (let i = 0; i < 4; i++) { const z = Z0 - .35 - i * .7; for (const d of [-.26, .26]) p.box('brass', .035, 1.8, .025, s * (X - .04), 2.15, z + d); for (let k = 0; k < 7; k++) { const a = PI * (k + .5) / 7; p.add(k % 2 ? 'satin' : 'pale', new T.BoxGeometry(.03, .42, .03), s * (X - .04), 1.3 + sin(a) * .32, z + cos(a) * .32, 0, 0, PI / 2 - a); } }
    p.box('brass', .12, 3.6, .12, s * (X - .02), 1.8, Z1).box('lit', .02, 2.6, .05, s * (X - .06), 1.75, Z1 + .16);
  }
  p.box('ink', X * 2, .08, L, 0, -.04, zc).box('ink', X * 2, .1, L, 0, 3.5, zc).box('brass', X * 2, .14, .1, 0, 3.4, Z1); for (let i = 0; i < 5; i++) p.box('lit', 1.9 - i * .34, .02, .08, 0, 3.44, zc - .9 + i * .45);
  p.into(car); glow(car, 0, 3.3, zc, 3, 1.6, '#ffc777', .35);
  const lattice = s => { const g = new T.Group(), q = new Pile(), n = 5, w = 1.24; for (let i = 0; i <= n; i++) q.box('brass', .035, 3.34, .035, s * i * w / n, 1.68, 0); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const x = s * (i + .5) * w / n, y = .3 + k * .54, h = .54, l = Math.hypot(w / n, h), a = Math.atan2(w / n, h); q.box('satin', .018, l, .018, x, y, .02, a).box('brass', .018, l, .018, x, y, -.02, -a); } q.into(g); g.position.set(-s * 0, 0, Z1 - .06); return g; };
  gateL = lattice(-1); gateR = lattice(1); car.add(gateL, gateR); scene.add(car);
  carLamp = new T.PointLight('#ffc98a', 9, 9, 1.7); carLamp.position.set(0, 3, -1.7); car.add(carLamp);
}
function buildShaft() {
  shaft = new T.Group(); const p = new Pile(), Z = -3.45, OP = 3.5;
  for (let n = 0; n < 13; n++) { const y = n * FH + (n ? OP : -2), h = n ? FH - OP : FH + 2; p.box('wall', 9, h, .2, 0, y + h / 2, Z); const lo = n * FH + (n ? OP : 0), hi = (n + 1) * FH;
    for (const [d, t] of [[.09, .12], [.26, .04], [.36, .02]]) { if (n) p.box('brass', 3.4, t, .26, 0, lo + d, Z + .02); p.box('brass', 3.4, t, .26, 0, hi - d, Z + .02); }
    if (n) for (const s of [-1, 1]) { p.box('wall', 3.1, OP, .2, s * 2.9, n * FH + OP / 2, Z).box('brass', .1, OP, .26, s * 1.38, n * FH + OP / 2, Z + .02).box('satin', .04, OP, .24, s * 1.52, n * FH + OP / 2, Z + .02); }
    const c = n ? (lo + hi) / 2 : 1.75; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; p.add(i % 2 ? 'satin' : 'brass', slab([[.78, -.012], [i % 2 ? 1.05 : 1.25, -.035], [i % 2 ? 1.05 : 1.25, .035], [.78, .012]], .05, .006), 0, c, Z + .1, a); }
    p.add('ink', new T.CylinderGeometry(.74, .74, .06, 40), 0, c, Z + .13, 0, 0, PI / 2).add('brass', ring(.68, .75, .06, 0, 2 * PI), 0, c, Z + .12);
    shaft.add(plane(1.2, 1.2, gilt(256, 256, g => { g.font = `${n > 8 ? 150 : 176}px Limelight`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n === 12 ? '' : n + 1, 128, 138); if (n === 12) { g.beginPath(); g.arc(128, 128, 78, .9, 5.4); g.arc(160, 128, 64, 5.1, 1.2, true); g.fill(); } }), 0, c, Z + .185)); glow(shaft, 0, c, Z + .3, 4, 4, '#ffb95e', .3); }
  p.into(shaft); scene.add(shaft);
}
const layerZ = z => -4.1 - (11 - z / 17 * 6.4);
async function buildFlats() { await Promise.all(HALLS.map(async (r, i) => { const c = await PAINT.flat(r.id, 512, 320), m = plane(15.4, 9.6, new T.MeshBasicMaterial({ map: tex(c), toneMapped: false }), 0, (i + 1) * FH + 1.75, -8 - i * .01); m.visible = false; flats[i] = m; scene.add(m); })); }
const stock = {};
async function loadRoom(i) {
  if (stock[i]) return stock[i];
  const keep = Object.keys(stock); if (keep.length > 1) { const k = keep[0], g = stock[k]; if (g !== room) { scene.remove(g); g.traverse(o => { o.material?.map?.dispose(); o.material?.dispose(); o.geometry?.dispose(); }); delete stock[k]; } }
  const g = new T.Group(), l = await PAINT.layers(HALLS[i].id, small ? 1120 : 1600, small ? 700 : 1000); g.position.y = (i + 1) * FH + 1.75;
  l.forEach((x, k) => { const m = plane(1, 1, new T.MeshBasicMaterial({ map: tex(x.c), transparent: k > 0, depthWrite: false, toneMapped: false })); m.position.z = layerZ(x.z) + k * .01; m.renderOrder = k; m.userData.w = [k ? sin(k * 9) : 0, x.z]; g.add(m); });
  g.visible = false; g.userData.i = i; stock[i] = g; scene.add(g); hang(g); return g;
}
/* Size a room's layers so that, from where you stand, they line up into the painting and fill what the words leave free. */
let seen = 1;
function hang(g) { const tan = Math.tan(cam.userData.wide * PI / 360), k = 1.13 * Math.max(seen, W / H / 1.6); size(g, k, tan); g.userData.k = [k, tan]; }
const size = (g, k, tan) => { for (const m of g.children) { const h = 2 * (-4.1 - m.position.z) * tan * k; m.scale.set(h * 1.6, h, 1); } };

/* weather for each floor: count, colour, size, speed down, speed across, how much it wanders */
const AIR = { scifi: [90, '#bff4ff', .07, -.05, .02, .2], fantasy: [90, '#fff3c0', .11, -.25, .05, .5], heartbreak: [70, '#ffb3c4', .17, .45, -.35, .7], musical: [110, '#ffd35a', .13, .7, .1, .8], noir: [260, '#cfe8f2', .62, 8, -1.2, 0], suspense: [80, '#e8eef6', .11, .2, 3.2, .4], romcom: [70, '#fff2d0', .12, -.6, 0, .4], horror: [60, '#cfe4c4', .3, -.05, .3, .5], western: [90, '#ffd9a0', .08, .05, .9, .4], epic: [70, '#f3fbff', .09, -.1, .8, .4], comedy: [80, '#fff6d8', .16, 1, .05, .7], caper: [60, '#ffd35a', .13, 1.3, 0, .3] };
function buildAir() {
  const mk = n => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const p = new T.Points(g, new T.PointsMaterial({ map: puff, transparent: true, depthWrite: false, size: .1, color: '#fff', toneMapped: false })); p.frustumCulled = false; scene.add(p); return p; }, r = PAINT.seed(5);
  motes = mk(small ? 60 : 130); motes.material.color.set('#ffd9a0'); motes.material.size = .045; motes.material.opacity = .7; motes.material.blending = T.AdditiveBlending; const a = motes.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, (r() - .5) * 12, r() * 6, r() * 8);
  roomDust = mk(260); roomDust.userData.s = Array.from({ length: 260 }, () => r()); roomDust.visible = false;
}
let streak; function weather(i) { const id = HALLS[i].id, [n, c, s] = AIR[id], q = roomDust; q.userData.air = AIR[id]; q.position.y = (i + 1) * FH; q.geometry.setDrawRange(0, n); q.material.color.set(c); q.material.size = s; q.material.opacity = id === 'horror' ? .35 : id === 'noir' ? .6 : .9; q.material.map = id === 'noir' ? streak ||= tex(PAINT.words(64, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#fff0'); l.addColorStop(.8, '#fff'); l.addColorStop(1, '#fff0'); g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); g.moveTo(37, 0); g.lineTo(28, 64); g.stroke(); })) : puff; const a = q.geometry.attributes.position, r = PAINT.seed(i + 3); for (let k = 0; k < n; k++) a.setXYZ(k, (r() - .5) * 9, r() * 7 - 1.5, -5 - r() * 5); a.needsUpdate = true; }

/* ---------- the roof, the city and the moon ---------- */
const MOON = [0, ROOF + 74, -120];
function moonFace(size) {
  return PAINT.words(size, size, (g, w) => { const m = w / 2, r = PAINT.seed(9), h = g.createRadialGradient(m * .8, m * .75, 0, m, m, m); h.addColorStop(0, '#fffbe9'); h.addColorStop(.7, '#f7deA6'); h.addColorStop(1, '#d99a45'); g.fillStyle = h; g.beginPath(); g.arc(m, m, m * .98, 0, 7); g.fill(); g.clip();
    for (let i = 0; i < 20; i++) { const a = r() * 7, d = Math.sqrt(r()) * m * .86, q = m * (.03 + r() * .1), x = m + cos(a) * d, y = m + sin(a) * d; g.fillStyle = '#e3b465'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = '#f3d595'; g.beginPath(); g.arc(x + q * .16, y + q * .16, q * .8, 0, 7); g.fill(); g.strokeStyle = '#fff6d8'; g.lineWidth = q * .1; g.beginPath(); g.arc(x, y, q, .4, 2.2); g.stroke(); }
    g.fillStyle = '#c9893d2e'; g.beginPath(); g.arc(m, m, m, 0, 7); g.arc(m * .82, m * .86, m * .98, 0, 7, true); g.fill(); });
}
function buildSky() {
  sky = new T.Group(); const r = PAINT.seed(31), n = small ? 500 : 1100, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = (r() - .5) * 2.6, h = r() * 260 - 20; a.set([sin(t) * 190, ROOF + h, -cos(t) * 190], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); sky.add(new T.Points(g, new T.PointsMaterial({ map: puff, size: 1.7, color: '#fff4d8', transparent: true, depthWrite: false, toneMapped: false })));
  const dome = new T.Mesh(new T.SphereGeometry(230, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, toneMapped: false, depthWrite: false, map: tex(PAINT.words(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#04050c'); l.addColorStop(.35, '#0a1026'); l.addColorStop(.5, '#1c1c48'); l.addColorStop(.58, '#5b2f52'); l.addColorStop(.62, '#0b0710'); l.addColorStop(1, '#0b0710'); g.fillStyle = l; g.fillRect(0, 0, w, h); })) })); dome.position.y = ROOF; dome.renderOrder = -9; sky.add(dome);
  [[-150, 130, '#33254f', 5], [-105, 96, '#221a3a', 8], [-66, 64, '#130f22', 10]].forEach(([z, w, c, lit], k) => { const t = tex(PAINT.words(2048, 512, (g, W2, H2) => { let x = 0; const rr = PAINT.seed(k * 17 + 4); while (x < W2) { const bw = 40 + rr() * 90, bh = 90 + rr() ** 1.6 * 330; g.fillStyle = c; g.fillRect(x, H2 - bh, bw, bh); g.fillRect(x + bw * .2, H2 - bh - 26, bw * .6, 30); g.fillRect(x + bw * .36, H2 - bh - 50, bw * .28, 40); if (rr() > .5) g.fillRect(x + bw * .48, H2 - bh - 96, 4, 60); g.fillStyle = '#ffd68a'; for (let y = H2 - bh + 12; y < H2; y += 15) for (let q = x + 7; q < x + bw - 7; q += 11) if (rr() < lit / 40) g.fillRect(q, y, 5, 8); x += bw + 2; } })); const m = plane(w * 3.4, w * .85, new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), 0, ROOF - w * .3, z); sky.add(m); });
  for (const s of [-1, 1]) { const b = plane(16, 150, new T.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: .13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, alphaMap: null, map: tex(PAINT.words(64, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w * .6, h); g.lineTo(w * .4, h); g.fill(); })) })); b.geometry.translate(0, 75, 0); b.position.set(s * 34, ROOF - 34, -84); b.userData.s = s; b.name = 'beam'; sky.add(b); }
  moon = new T.Group(); moon.add(plane(46, 46, new T.MeshBasicMaterial({ map: tex(moonFace(1024)), transparent: true, toneMapped: false }))); [27, 32, 39].forEach((q, i) => { const o = new T.Mesh(new T.RingGeometry(q, q + .5 - i * .1, 72), new T.MeshBasicMaterial({ color: '#ffdc94', transparent: true, opacity: .7 - i * .2, toneMapped: false })); moon.add(o); }); const ry = new T.Group(); for (let i = 0; i < 36; i++) { const b = plane(.35, i % 2 ? 9 : 15, new T.MeshBasicMaterial({ color: '#ffdc94', transparent: true, opacity: .4, toneMapped: false })); b.position.set(cos(i / 18 * PI) * (i % 2 ? 46 : 49), sin(i / 18 * PI) * (i % 2 ? 46 : 49), -.5); b.rotation.z = i / 18 * PI - PI / 2; ry.add(b); } moon.add(ry); moon.userData.rays = ry; glow(moon, 0, 0, -1, 110, 110, '#ffd48a', .5); moon.position.set(...MOON); sky.add(moon); sky.visible = false; scene.add(sky);
  /* broken skylight */
  const N = 90; shards = new T.InstancedMesh(new T.TetrahedronGeometry(.11), mats.pale, N); shards.visible = false; shards.frustumCulled = false; const q = PAINT.seed(77); shards.userData.v = Array.from({ length: N }, () => [(q() - .5) * 5, q() * 7 + 2, -1.5 - q() * 6, q() * 9]); shards.userData.t = 0; scene.add(shards);
}
const LAND = [0, 400, 0];
function buildLand() {
  land = new T.Group(); land.position.set(...LAND); const p = new Pile();
  const ground = PAINT.words(1024, 1024, (g, w) => { g.fillStyle = '#f2dcaa'; g.fillRect(0, 0, w, w); const r = PAINT.seed(3); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * w, q = 8 + r() ** 2 * 70; g.fillStyle = '#d3a35a'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = '#e8c785'; g.beginPath(); g.arc(x + q * .14, y - q * .14, q * .82, 0, 7); g.fill(); g.strokeStyle = '#fff5d6'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, q, 2.6, 4.6); g.stroke(); } });
  const b = new T.Mesh(new T.SphereGeometry(60, 64, 48, 0, 2 * PI, 0, .7), new T.MeshStandardMaterial({ map: tex(ground), roughness: 1, metalness: 0, envMapIntensity: .9 })); b.material.map.wrapS = b.material.map.wrapT = T.RepeatWrapping; b.position.y = -60; { const a = b.geometry.attributes, k = 1 / 16; for (let i = 0; i < a.uv.count; i++) a.uv.setXY(i, a.position.getX(i) * k, a.position.getZ(i) * k); } land.add(b);
  const dome = new T.Mesh(new T.SphereGeometry(200, 20, 14), new T.MeshBasicMaterial({ color: '#070916', side: T.BackSide, toneMapped: false, depthWrite: false })); dome.renderOrder = -9; land.add(dome);
  const r = PAINT.seed(12), n = 600, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const t = (r() - .5) * 3, h = r() * 1.2 - .05; a.set([sin(t) * cos(h) * 170, sin(h) * 170, -cos(t) * cos(h) * 170], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); land.add(new T.Points(g, new T.PointsMaterial({ map: puff, size: 1.8, color: '#fff4d8', transparent: true, depthWrite: false, toneMapped: false })));
  /* the Earth, as a deco medallion */
  const earth = PAINT.words(512, 512, g => { const c = 256; for (const [q, f] of [[250, '#d9a24a'], [240, '#0b2c3a'], [228, '#176a78'], [170, '#1f8a90']]) { g.fillStyle = f; g.beginPath(); g.arc(c, c, q, 0, 7); g.fill(); } g.save(); g.beginPath(); g.arc(c, c, 226, 0, 7); g.clip(); g.strokeStyle = '#8fe0d255'; g.lineWidth = 3; for (let i = -4; i < 5; i++) { g.beginPath(); g.ellipse(c, c, Math.abs(i) * 56 + 1, 226, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, c + i * 52); g.lineTo(512, c + i * 52); g.stroke(); } g.fillStyle = '#f0c063'; for (const s of ['M150 96q70-40 120 6 10 40-40 56-20 50-60 20-50-20-20-82z', 'M224 214q60-16 80 34-10 70-44 118-30-20-26-70-34-40-10-82z', 'M330 120q70 0 96 70-20 50-70 40-40-60-26-110z', 'M340 330q50-20 76 14-14 44-60 40-30-20-16-54z']) g.fill(new Path2D(s)); g.restore(); });
  land.add(plane(17, 17, new T.MeshBasicMaterial({ map: tex(earth), transparent: true, toneMapped: false }), -17, 23, -58)); glow(land, -17, 23, -59, 34, 34, '#6fd6cf', .35);
  /* the frame your film stands in */
  prize = new T.Group(); const f = new Pile(); f.box('brass', 3.2, .2, .3, 0, 0, 0).box('brass', 3.2, .2, .3, 0, 4.3, 0).box('brass', .2, 4.5, .3, -1.5, 2.15, 0).box('brass', .2, 4.5, .3, 1.5, 2.15, 0).box('ink', 2.9, 4.2, .08, 0, 2.15, -.06).box('satin', 4.4, .22, 1, 0, -.2, 0).box('ink', 5, .24, 1.3, 0, -.42, 0);
  for (let i = 0; i < 25; i++) { const t = PI * (i + .5) / 25, k = Math.abs(i - 12), q = (k % 2 ? 1.5 : 2.5) - k * .06; f.add(k % 2 ? 'satin' : 'brass', slab([[1, -.04], [1 + q, -.12], [1.14 + q, 0], [1 + q, .12], [1, .04]], .1), 0, 4.3, -.2, t); } f.into(prize);
  prize.userData.pic = plane(2.8, 3.97, new T.MeshBasicMaterial({ color: '#111', toneMapped: false }), 0, 2.15, .02); prize.add(prize.userData.pic); prize.position.set(0, .7, -7.4); land.add(prize); glow(land, 0, 3.4, -8.4, 13, 12, '#ffcf80', .5);
  for (const s of [-1, 1]) { p.box('ink', .7, .5, .6, s * 4.2, .1, -5.6).add('brass', new T.CylinderGeometry(.42, .3, .8, 20), s * 4.1, .65, -5.8, s * .5, 0, -.7); }
  p.into(land); const sun = new T.DirectionalLight('#fff0cf', 2.6); sun.position.set(-6, 9, 8); land.add(sun, sun.target); land.visible = false; scene.add(land);
}

/* ---------- looking ---------- */
const eye = new T.Vector3(), aim = new T.Vector3();
function look(now) {
  const f = cam.userData, t = now / 1000, L = S.view, br = calm ? 0 : 1, wob = S.shake * br;
  if (S.place === 'land') { eye.set(LAND[0] + S.pan * 2.6 + sin(t * .4) * .12 * br, LAND[1] + 3.3, 0); aim.set(LAND[0], LAND[1] + 2.7, LAND[2] - 7.4); cam.fov = f.wide; const tan = Math.tan(f.wide * PI / 360), D = Math.max(8.4 / (2 * tan * (1 - f.lift * 2)), 6 / (2 * tan * W / H)); eye.z = LAND[2] + mix(13, D - 7.4, S.fly); aim.y = eye.y = LAND[1] + 3.3; shift(0, -f.lift * H); }
  else {
    /* view 1 is the lobby, 0 is inside the lift. words: the doors are open and the room's name is up, but you
       haven't moved. out carries you through the doors, and walk on into the painting. */
    const z = mix(mix(mix(-.55, f.stand, S.words), -4.1, S.out) - S.walk * 6.4, f.far + S.lights0 * 3, L), y = mix(S.y + 1.75, 2.35, L);
    eye.set(S.pan * (mix(mix(.12, .4, S.words), 1.5, S.out)) * (1 - L) + sin(t * .33) * .05 * br * (1 - L) + S.pan * .7 * L + sin(t * 31) * .012 * wob, y + sin(t * .5) * .03 * br + sin(t * 37) * .014 * wob, z);
    aim.set(mix(eye.x * mix(.2, .45, S.out), S.pan * .1, L), mix(S.y + 1.75 + S.tilt, 2.35, L), z - 6);
    if (S.fly) { const u = S.fly, a = ease(clamp((u - .2) / .42, 0, 1)); eye.z = mix(eye.z, MOON[2] + 26, u ** 3) - 6 * ease(Math.min(1, u * 4)); aim.set(eye.x * .4, eye.y + 1.2, eye.z - 20); eye.y = mix(eye.y, MOON[1], u ** 2.1); const d = eye.distanceTo(moon.position); aim.y = mix(eye.y - 2.4 * Math.min(1, u * 6), eye.y + (MOON[1] - eye.y) / d * 20, a); aim.z = eye.z - mix(20, (eye.z - MOON[2]) / d * 20, a); }
    cam.fov = mix(f.wide, f.near, L) + S.walk * 16; shift(f.sx * L, f.sy * L - f.lift * H * S.words * f.up * (1 - L));
  }
  cam.position.copy(eye); cam.lookAt(aim);
}
function shift(x, y) { cam.setViewOffset(W, H, -x, -y, W, H); }
/* The page leaves a gap in its words for the lift. Stand so that the doors and dial fill it. */
function measure() {
  if (!R || !R.domElement.parentNode?.offsetWidth) return;   /* put away while another page is open */
  if (!R) return; const c = R.domElement, r = c.parentNode.getBoundingClientRect(); W = r.width; H = r.height; R.setSize(W, H, false); const f = cam.userData, A = W / H; cam.aspect = A;
  f.near = 40; f.wide = clamp(2 * Math.atan(Math.tan(.44) / A) * 180 / PI, 46, 76); const g = box.getBoundingClientRect(), gw = g.width, gh = g.height, ppm = Math.min(gw / 3.7, gh / (gw > gh * 1.1 ? 6.5 : 7.5)), tan = Math.tan(f.near * PI / 360); f.far = H / (2 * tan * ppm); f.stand = A < 1 ? .9 : .75; f.up = A < 1 ? 1 : .62;
  f.sx = g.left + gw / 2 - (r.left + W / 2); f.sy = g.top - r.top + gh / 2 + 3.35 * ppm - (H / 2 + 2.35 * ppm);
  for (const k in stock) hang(stock[k]);
}
/* How much of the height the arrival words cover, so that the painting sits in what is left. */
function cover(share) { cam.userData.lift = share / 2; seen = Math.max(.5, 1 - share * .86); for (const k in stock) hang(stock[k]); }

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (!on || dead || document.hidden) return; step(dt, now); R.render(scene, cam); pace(dt);
}
/* If the phone can't keep up, draw fewer dots rather than fewer frames. */
let slow = 0, dots = 1; const pace = dt => { if (dt > .03) slow++; else slow = Math.max(0, slow - .5); if (slow > 24 && dots > .8) { slow = 0; dots = Math.max(.8, dots * .8); R.setPixelRatio(dots); measure(); } };
function step(dt, now) {
  for (let i = tasks.length; i--;) { const k = tasks[i]; k.t += dt * 1000 * hurry; const u = Math.min(1, k.t / k.ms); k.f(u); if (u === 1) { tasks.splice(i, 1); k.ok(); } }
  const t = now / 1000; S.pan = mix(S.pan, S.panTo + (S.words > .9 && !held && !calm ? sin(t * .22) * f0() : 0), 1 - Math.exp(-dt * 3.2));
  doorL.position.x = -S.doors * 1.27; doorR.position.x = S.doors * 1.27; const g = 1 - S.gate * .87; gateL.scale.x = gateR.scale.x = g; gateL.position.x = -(1 - g) * 1.26; gateR.position.x = (1 - g) * 1.26; needle.rotation.z = PI / 2 - (S.y / FH <= .4 ? .02 : (clamp(S.y / FH, .5, 13) - .5) / 13 * PI);
  car.position.y = S.y; const inn = S.y > 2 || S.view < .02, floorNow = S.y / FH; lobby.visible = S.place === 'in' || S.place === 'lobby' ? S.y < 9 : false; const u = lobby.userData.under; u.visible = lobby.visible && S.view > .03; for (const [a, b] of lobby.userData.pairs) { b.position.x = a.position.x; b.rotation.z = a.rotation.z; }
  car.visible = S.place !== 'land' && S.fly < .3; shaft.visible = car.visible && S.view < .98 && S.out < .97; land.visible = S.place === 'land'; sky.visible = S.place !== 'land' && S.y > 12.3 * FH;
  flats.forEach((m, i) => { m.visible = !!m && S.place !== 'land' && Math.abs(floorNow - i - 1) < .72 && !(room && room.userData.i === i && room.userData.ready); });
  for (const k in stock) stock[k].visible = false; if (room && S.place !== 'land') { room.visible = Math.abs(floorNow - room.userData.i - 1) < .6; if (room.visible) { const [k, tan] = room.userData.k; size(room, mix(Math.max(k, 1.55), k, S.out), tan); } if (room.visible) for (const m of room.children) { const [w, z] = m.userData.w; m.position.x = calm ? 0 : sin(t * .5 + w * 6) * .012 * z * .4; } }
  const q = S.lights; glows.forEach((s, i) => { const k = clamp(q * 1.6 - i * .05, 0, 1); s.material.opacity = s.userData.o * k * (.93 + .07 * sin(t * 2.1 + i)); }); mats.lit.color.set('#ffe3ab').multiplyScalar(.25 + 1.25 * q); scene.environmentIntensity = 1; lobbyLamp.intensity = 26 * q;
  carLamp.intensity = 9 * (1 - .35 * S.shake * Math.abs(sin(floorNow * PI)));
  const mp = motes.geometry.attributes.position; motes.visible = lobby.visible && S.view > .1; if (motes.visible && !calm) { for (let i = 0; i < mp.count; i++) mp.setXYZ(i, mp.getX(i) + sin(t * .3 + i) * .0015, (mp.getY(i) + dt * .06) % 6, mp.getZ(i)); mp.needsUpdate = true; }
  roomDust.visible = !!(room?.visible && S.gate > .3); if (roomDust.visible && !calm) { const [n, , , vy, vx, wo] = roomDust.userData.air, a = roomDust.geometry.attributes.position, s = roomDust.userData.s; for (let i = 0; i < n; i++) { let x = a.getX(i) + (vx * (.6 + s[i] * .8) + sin(t * 1.3 + i) * wo * .5) * dt, y = a.getY(i) - vy * (.6 + s[i] * .8) * dt; if (y < -1.8) y += 7.4; if (y > 5.6) y -= 7.4; if (x > 4.6) x -= 9.2; if (x < -4.6) x += 9.2; a.setXYZ(i, x, y, a.getZ(i)); } a.needsUpdate = true; }
  if (sky.visible) { moon.userData.rays.rotation.z = t * .03; for (const b of sky.children) if (b.name === 'beam') b.rotation.z = b.userData.s * (.24 + sin(t * .35) * .2); }
  if (shards.visible) { const k = shards.userData.t += dt * hurry, m = new T.Matrix4(), e = new T.Euler(), qn = new T.Quaternion(), one = new T.Vector3(1, 1, 1); shards.userData.v.forEach(([x, y, z, s], i) => { e.set(s + k * 5, s * 2 + k * 4, 0); m.compose(new T.Vector3(x * (.3 + k), ROOF + 1.5 + y * k - 6 * k * k, -2 + z * k), qn.setFromEuler(e), one); shards.setMatrixAt(i, m); }); shards.instanceMatrix.needsUpdate = true; if (k > 3) shards.visible = false; }
  if (land.visible) { prize.rotation.y = S.turn + (calm ? 0 : sin(t * .5) * .05); }
  look(now);
}
const f0 = () => W < H ? .75 : .35; let held = false, lobbyLamp;

/* ---------- riding ---------- */
let busy = false, heard = () => {}; const tell = (what, x) => halted || heard(what, x);
async function board() { if (S.view < .01) { if (S.words > 0 || S.out > 0) { S.panTo = 0; await Promise.all([go('words', 0, 620), S.out > 0 && go('out', 0, 620)]); await go('gate', 0, 480); } return; } tell('board'); S.panTo = 0; await go('doors', 1, 1000); await Promise.all([go('view', 0, 1900), run(1500, () => {})]); S.place = 'in'; }
async function travel(y, per = 300) {
  const from = S.y, n = Math.abs(y - from) / FH, dir = Math.sign(y - from); if (!n) return; let was = -1; tell('move', dir); run(700, u => { S.shake = u; });
  await run(1300 + n * per, u => { S.y = mix(from, y, u); S.tilt = dir * .22 * sin(u * PI); const k = Math.round(S.y / FH); if (k !== was) { was = k; tell('pass', k); } }, u => u < .5 ? 2.6 * u ** 2.38 : 1 - 2.6 * (1 - u) ** 2.38);
  S.tilt = 0; await run(420, u => { S.shake = 1 - u; S.y = y + sin(u * PI) * -.05 * dir; }); S.y = y;
}
async function ride(i) {
  if (busy) return false; busy = true; hurry = 1; try {
    if (S.place === 'land') await leaveMoon(); const ready = loadRoom(i); await board(); const old = room; room = await ready; room.userData.ready = true; if (old && old !== room) old.userData.ready = false; weather(i);
    await travel((i + 1) * FH); tell('ding', i); await go('gate', 1, 720); S.panTo = 0; tell('arrive', i); await go('words', 1, 900);
  } finally { busy = false; hurry = 1; halted = false; } return true;
}
async function home() {
  if (busy) return false; busy = true; hurry = 1; try { if (S.place === 'land') await leaveMoon(); else await board(); await travel(0, 210); tell('ding', -1); S.doors = 1; await go('view', 1, 1700); S.place = 'lobby'; await go('doors', 0, 900); tell('lobby'); } finally { busy = false; hurry = 1; halted = false; } return true;
}
/* Straight back to the lobby, with no ride, for when someone comes in from another page. */
function reset() { const left = tasks.splice(0); if (busy) halted = new Error('called off'); left.forEach(k => { k.f(1); busy ? k.no(halted) : k.ok(); }); room && (room.userData.ready = false, room.visible = false); room = null; Object.assign(S, { y: 0, z: 0, out: 0, view: 1, doors: 0, gate: 0, pan: 0, panTo: 0, shake: 0, tilt: 0, fly: 0, turn: 0, words: 0, walk: 0, place: 'lobby' }); shards.visible = false; fade.style.opacity = 0; }
const fade = document.createElement('div'); fade.className = 'flash3';
const wash = async f => { await run(420, u => { fade.style.opacity = u; }, u => u); if (calm) fade.style.opacity = 0; f(); await run(700, u => { fade.style.opacity = 1 - u; }, u => u); };
async function toMoon(film) {
  if (busy) return false; busy = true; hurry = 1; try {
    await setPrize(film); if (S.place !== 'land') { await board(); const from = S.y, n = (ROOF - from) / FH; let was = -1; tell('move', 1); run(600, u => { S.shake = u * 1.8; });
      await run(1500 + n * 190, u => { S.y = mix(from, ROOF + 1, u); S.tilt = .3 * u; const k = Math.round(S.y / FH); if (k !== was) { was = k; tell('pass', k); } }, u => u ** 2.1);
      shards.userData.t = 0; shards.visible = !calm; tell('roof'); S.gate = 1; run(900, u => { S.shake = 1.8 * (1 - u); }); await run(5200, u => { S.fly = u; S.y = ROOF + 1; }, u => u); }
    await wash(() => { S.place = 'land'; S.fly = 0; S.view = 0; S.out = 0; S.words = 0; S.turn = .9; S.panTo = 0; room && (room.userData.ready = false); room = null; tell('landed'); }); run(1500, u => { S.turn = .9 * (1 - u); }); await run(2300, u => { S.fly = u; }); tell('moon', film);
  } finally { busy = false; hurry = 1; halted = false; } return true;
}
async function leaveMoon() { tell('leave'); await wash(() => { S.place = 'in'; S.fly = 0; S.view = 0; S.out = 0; S.words = 0; S.gate = 0; S.tilt = 0; S.y = 12.7 * FH; }); }
async function setPrize(f) { const m = prize.userData.pic.material; m.map?.dispose(); m.map = tex(await PAINT.posterOf(f)); m.color.set('#fff'); m.needsUpdate = true; }
async function another(f) { if (busy) return; busy = true; try { await run(420, u => { S.turn = u * PI / 2; }); await setPrize(f); await run(520, u => { S.turn = -PI / 2 * (1 - u); }); } finally { busy = false; halted = false; } tell('moon', f); }
let hung = []; async function posters(l) { hung = l; await Promise.all(cases.map(async (c, i) => { const f = l[i]; c.userData.film = f?.id; if (!f) { c.material.map = null; c.material.color.set('#15100a'); c.material.needsUpdate = true; return; } const map = tex(await PAINT.posterOf(f)); if (hung !== l) return; const flip = on && !calm; if (flip) await run(180 + i * 50, u => { c.rotation.y = u * PI / 2; }); c.rotation.y = 0; c.material.map = map; c.material.color.set('#e9dcc2'); c.material.needsUpdate = true; if (flip) await run(260, u => { c.rotation.y = -PI / 2 * (1 - u); }); })); }

/* What's under a press in the lobby: a door, or one of the posters. */
function under(e) { const r = R.domElement.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); return ray.intersectObjects([doorL, doorR, ...cases], true)[0]?.object; }
const filmAt = e => S.place === 'lobby' && !busy && !!under(e)?.userData.film;

/* ---------- opening up ---------- */
async function open(holder, gap, tellMe) {
  box = gap; heard = tellMe; calm = matchMedia('(prefers-reduced-motion:reduce)').matches; small = Math.min(innerWidth, innerHeight) < 620;
  const c = document.createElement('canvas'); R = document.createElement('canvas').getContext('webgl2') ? new T.WebGLRenderer({ canvas: c }) : new Proxy({ domElement: c, info: { render: {}, memory: {} }, render(s, m) { s.updateMatrixWorld(); m.updateMatrixWorld(); } }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } }); document.getElementById('log').textContent += 'WebGL here: ' + !!document.createElement('canvas').getContext('webgl2') + '\n'; dots = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.6); R.setPixelRatio(dots); R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  c.setAttribute('aria-hidden', 'true'); holder.prepend(c); holder.append(fade); c.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; tell('dead'); });
  scene = new T.Scene(); scene.background = new T.Color('#070505'); cam = new T.PerspectiveCamera(40, 1, .05, 420); Object.assign(cam.userData, { lift: 0, up: 1, stand: .5, far: 9, wide: 60, near: 40, sx: 0, sy: 0 }); Object.assign(S, { lights0: 0, tilt: 0, turn: 0 });
  materials(); buildLobby(); buildCar(); buildShaft(); buildAir(); buildSky(); buildLand(); lobbyLamp = new T.PointLight('#ffcf95', 26, 16, 1.6); lobbyLamp.position.set(0, 5, 4.4); scene.add(lobbyLamp, new T.HemisphereLight('#ffdfb0', '#1a0f0a', .5));
  measure(); new ResizeObserver(measure).observe(holder); addEventListener('resize', measure);
  /* lean with the pointer, or drag on a phone */
  let x0 = 0, p0 = 0, moved = 0; c.addEventListener('pointerdown', e => { held = true; x0 = e.clientX; p0 = S.panTo; moved = 0; hurry = busy ? 5 : 1; });
  addEventListener('pointermove', e => { if (busy) return; if (held) { const d = e.clientX - x0; moved = Math.max(moved, Math.abs(d)); S.panTo = clamp(p0 - d / W * 3.4, -1.25, 1.25); } else if (e.pointerType === 'mouse') S.panTo = clamp((e.clientX / innerWidth - .5) * 1.5, -1, 1); });
  const up = e => { if (!held) return; held = false; if (S.place === 'in' && !busy && S.words > .9 && moved < 8 && e.type === 'pointerup') return tell('through'); if (S.place === 'lobby' && !busy) { S.panTo = 0; if (moved < 8 && e.type === 'pointerup') { const hit = under(e); if (hit) cases.includes(hit) ? hit.userData.film && tell('film', hit.userData.film) : tell('doors'); } } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  on = true; last = performance.now(); requestAnimationFrame(frame); buildFlats();
  S.lights0 = calm ? 0 : 1; run(2600, u => { S.lights = u; }); run(3000, u => { S.lights0 = 1 - u; }, u => 1 - (1 - u) ** 3);
}
/* Out through the doors, u from 0 to 1. The page draws over this as you go; walk(0) puts you back in the lift. */
function walk(u) { S.panTo = 0; S.pan *= .9; S.out = ease(clamp(u / .55, 0, 1)); S.walk = clamp((u - .25) / .75, 0, 1) ** 2.2; S.words = 1 - S.out; S.shake = u && u < 1 ? .5 * sin(u * PI) : 0; }
const off = e => { if (e?.message !== 'called off') throw e; return false; };
return { sim: step, info: () => [R.info.render.calls, R.info.render.triangles, R.info.memory.textures], open, ride: i => ride(i).catch(off), home: () => home().catch(off), reset, toMoon: f => toMoon(f).catch(off), another: f => another(f).catch(off), posters: l => posters(l).catch(off), film: filmAt, cover, measure, walk, S, get busy() { return busy; }, set awake(v) { on = v; last = performance.now(); }, step: (dt, now) => { step(dt, now); R.render(scene, cam); }, hurry: () => { hurry = 5; }, get hall() { return room?.userData.i; } };
})();
