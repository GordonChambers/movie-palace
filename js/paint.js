/* Turns drawings into pictures the 3D hotel can use: room paintings, their layers, posters, marble and lettering. */
const PAINT = (() => {
  const NS = 'xmlns="http://www.w3.org/2000/svg"', hide = '<style>.flash,.rain,.petals,.bats{display:none}</style>', urls = {};
  const wrap = (inner, defs, w, h) => `<svg ${NS} width="${w}" height="${h}" viewBox="0 0 480 300" preserveAspectRatio="none">${hide}${defs}${inner}</svg>`;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  async function raster(svg, w, h) {
    const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try { const i = await load(u), c = board(w, h); c.getContext('2d').drawImage(i, 0, 0, w, h); return c; } finally { URL.revokeObjectURL(u); }
  }
  /* One address per room for ordinary pictures: buttons, the tower, the still version. */
  const url = id => urls[id] ||= URL.createObjectURL(new Blob([wrap(SCENES[id]('u'), '', 960, 600)], { type: 'image/svg+xml' }));
  const flat = (id, w, h) => raster(wrap(SCENES[id]('f'), '', w, h), w, h);
  /* The painted rooms were already drawn in depth layers. Take them apart so each can hang at its own distance. */
  async function layers(id, w, h) {
    const root = new DOMParser().parseFromString(wrap(SCENES[id]('l'), '', w, h), 'image/svg+xml').documentElement, defs = root.querySelector('defs')?.outerHTML || '', S = new XMLSerializer(), out = [];
    let run = { z: 0, s: '' }; const push = () => { if (run.s) out.push(run); };
    for (const n of [...root.children]) {
      if (/^(defs|style)$/.test(n.localName)) continue; const z = +(n.getAttribute('style')?.match(/--z:\s*(\d+)/)?.[1] || 0);
      if (z) { push(); run = { z, s: S.serializeToString(n) }; push(); run = { z, s: '' }; } else run.s += S.serializeToString(n);
    }
    push(); return Promise.all(out.map(async l => ({ z: l.z, c: await raster(wrap(l.s, defs, w, h), w, h) })));
  }
  /* Posters: the original where there is one, otherwise the painted one with its lettering set here,
     because a picture made from SVG can't see the page's fonts. */
  const kept = {};
  const posterOf = f => kept[f.id] ||= (async () => {
    const c = board(360, 510), g = c.getContext('2d'), real = realPoster(f);
    if (real) { try { const i = await load(real.src), s = Math.max(360 / i.naturalWidth, 510 / i.naturalHeight); g.drawImage(i, (360 - i.naturalWidth * s) / 2, (510 - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s); return c; } catch {} }
    const el = new DOMParser().parseFromString(poster(f).replace('<svg ', `<svg ${NS} width="720" height="1020" `), 'image/svg+xml').documentElement, words = [...el.querySelectorAll('text')], pal = palOf(f);
    const list = words.map(t => ({ s: t.textContent, x: +t.getAttribute('x'), y: +t.getAttribute('y'), z: +(t.getAttribute('font-size') || t.parentNode.getAttribute('font-size')), f: t.getAttribute('font-family') || t.parentNode.getAttribute('font-family') })); words.forEach(t => t.remove());
    g.drawImage(await raster(new XMLSerializer().serializeToString(el), 720, 1020), 0, 0, 360, 510); g.scale(1.5, 1.5); g.fillStyle = pal[2]; g.textAlign = 'center';
    for (const t of list) { g.font = `${t.z}px ${t.f}`; g.fillText(t.s, t.x, t.y); } return c;
  })();
  const seed = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
  function marble(size, ground, veins, n, s = 7) {
    const c = board(size, size), g = c.getContext('2d'), r = seed(s); g.fillStyle = ground; g.fillRect(0, 0, size, size);
    for (let i = 0; i < 26; i++) { const x = r() * size, y = r() * size, q = size * (.1 + r() * .3), h = g.createRadialGradient(x, y, 0, x, y, q); h.addColorStop(0, veins[i % veins.length] + '14'); h.addColorStop(1, veins[i % veins.length] + '00'); g.fillStyle = h; g.fillRect(0, 0, size, size); }
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) { let x = r() * size, y = r() * size, a = r() * 6.3; const big = i % 7 === 0, steps = 30 + r() * 70; for (let k = 0; k < steps; k++) { const X = x + Math.cos(a) * size * .012, Y = y + Math.sin(a) * size * .012; g.strokeStyle = veins[i % veins.length] + (big ? '99' : '44'); g.lineWidth = size / 1024 * (big ? 2.2 : 1) * (.4 + r() * 1.2) * Math.sin((k + 1) / steps * 3.14); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); x = X; y = Y; a += (r() - .5) * .8; } }
    return c;
  }
  function floor(size) {
    const c = marble(size, '#0a0b0b', ['#d9c9a0', '#8f7f5c'], 60, 3), g = c.getContext('2d'), m = size / 2, ivory = marble(size, '#e9dcc0', ['#a48b5e', '#c9b78f'], 80, 11);
    g.save(); g.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * Math.PI, b = a + Math.PI / 32; g.moveTo(m + Math.cos(a) * m * .3, m + Math.sin(a) * m * .3); g.lineTo(m + Math.cos(a) * size, m + Math.sin(a) * size); g.lineTo(m + Math.cos(b) * size, m + Math.sin(b) * size); g.lineTo(m + Math.cos(b) * m * .3, m + Math.sin(b) * m * .3); g.closePath(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI, w = Math.PI / 12; g.moveTo(m, m); g.lineTo(m + Math.cos(a - w * .55) * m * .12, m + Math.sin(a - w * .55) * m * .12); g.lineTo(m + Math.cos(a) * m * .25, m + Math.sin(a) * m * .25); g.lineTo(m + Math.cos(a + w * .55) * m * .12, m + Math.sin(a + w * .55) * m * .12); g.closePath(); }
    g.clip(); g.drawImage(ivory, 0, 0); g.restore(); g.strokeStyle = '#d6a548';
    for (const [q, w] of [[.3, 9], [.27, 3], [.62, 10], [.65, 3], [.93, 8]]) { g.lineWidth = w * size / 2048 * 1.6; g.beginPath(); g.arc(m, m, m * q, 0, 7); g.stroke(); } return c;
  }
  const words = (w, h, draw) => { const c = board(w, h); draw(c.getContext('2d'), w, h); return c; };
  return { url, flat, layers, posterOf, marble, floor, words, board, seed };
})();
