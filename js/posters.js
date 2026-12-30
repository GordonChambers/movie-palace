/* Lobby cards. Every poster is composed from a backdrop, an emblem, a palette and the room's lettering.
   Nothing here copies a real poster. Palette order: ground, second, light, accent, dark. */
const PALS = {
  noir: [['#1b2a3a', '#2f4a5e', '#f1e6c8', '#d8432b', '#0c141d'], ['#2a1f2d', '#51344d', '#f3dcb1', '#e0782f', '#130d16'], ['#12302f', '#245451', '#f4ead0', '#e2b13c', '#081918'], ['#3a1414', '#6b2320', '#f6e2bd', '#f0a03c', '#1a0808']],
  romcom: [['#f3b8a8', '#f7d9c4', '#fff7ea', '#c62f45', '#4a1626'], ['#9fd3c7', '#c9ebdf', '#fffaf0', '#e4573d', '#123c3a'], ['#f6c95c', '#fbe3a0', '#fffaf0', '#d0405a', '#4b1d3f'], ['#c9b3e2', '#e4d8f2', '#fffaf2', '#b8275a', '#35194d']],
  musical: [['#6d1150', '#a81d72', '#ffe9b8', '#ffb52e', '#2c0522'], ['#0f3f8c', '#2a67c4', '#fff0c9', '#ff5f6d', '#071d45'], ['#c22a24', '#e75a35', '#fff1cf', '#ffcf3f', '#4e0b12'], ['#0d6a66', '#1a9a8c', '#fff3d2', '#ff7f50', '#043230']],
  horror: [['#1f2b1c', '#3c5531', '#e9edc4', '#b9d43a', '#0a1008'], ['#2a1533', '#532a5d', '#eadfcf', '#7bd3a0', '#110716'], ['#3b0d10', '#741a1c', '#f1e2cc', '#e8b04b', '#170405'], ['#1a2836', '#35536b', '#dfeae4', '#c3d64a', '#0a1119']],
  western: [['#d9762f', '#f0a65a', '#fff0d0', '#8f2a1b', '#3c140c'], ['#c4503a', '#e88a5a', '#ffeccb', '#2e6f77', '#3b120d'], ['#e3b04a', '#f4d58a', '#fff6df', '#9c3521', '#40200d'], ['#5d7f86', '#d79a62', '#fff0d6', '#b8412a', '#1f2e33']],
  scifi: [['#0f4c5c', '#1f7a86', '#eaf6df', '#ff7a45', '#052129'], ['#2b2468', '#51449b', '#f5eecb', '#59e0c5', '#110d33'], ['#7a1f3d', '#b83a4e', '#ffeccb', '#5fd3d0', '#2e0815'], ['#1c5a45', '#3b8a63', '#f2f3cf', '#ff6f59', '#08261c']],
  epic: [['#a3301f', '#cf5a33', '#fdebc3', '#f0b73b', '#3e0d0b'], ['#1d5a6e', '#3f8f9b', '#fdefcf', '#e9a02f', '#08262f'], ['#c98a2b', '#e6b95d', '#fff3d6', '#8c2420', '#3b200a'], ['#31507a', '#6b87a8', '#fbeccb', '#d9502f', '#101f36']],
  suspense: [['#c9371f', '#e2693f', '#fbeed2', '#1c1a1f', '#1c1a1f'], ['#2f5d50', '#5b8f75', '#f7eed3', '#e2592f', '#0e2620'], ['#d99a2b', '#efc463', '#fff6df', '#a32a2a', '#2a1a10'], ['#3b3f73', '#6a6fae', '#f6ecd2', '#ef7a3a', '#15162f']],
  fantasy: [['#7fb7d6', '#bfe0ea', '#fffbe9', '#e0638b', '#24406b'], ['#5a4b9c', '#9486cf', '#fff5d9', '#ffc24d', '#251c52'], ['#4f9c8a', '#a4d6be', '#fffbe8', '#e9743f', '#14463f'], ['#e79a86', '#f7cfae', '#fffaea', '#4a6fb0', '#47223d']],
  heartbreak: [['#7d1f3b', '#b04560', '#fde6d8', '#f1a7a0', '#33091a'], ['#4a5d8a', '#8c9dc4', '#fbeee0', '#e58a8a', '#1a2342'], ['#8a5a6b', '#c792a0', '#fff1e4', '#7a1a33', '#33141f'], ['#2f5a5a', '#6f9c97', '#fbeedd', '#e2897a', '#0f2828']],
  comedy: [['#f2c230', '#f9de7c', '#fffbe9', '#d6352b', '#2b1a12'], ['#e4572e', '#f58c55', '#fff6e0', '#1f6f8b', '#36110a'], ['#3aa0a8', '#86d0cc', '#fffbe6', '#e8482f', '#0c3a40'], ['#f29bb0', '#f9c7d0', '#fffaf0', '#23538f', '#4a1630']],
  caper: [['#233329', '#3f5a45', '#f0ebcf', '#d9a441', '#0d1611'], ['#7c2318', '#ab3f27', '#fbe8c6', '#e9b949', '#2f0a08'], ['#39424e', '#66727f', '#f2ecd9', '#e36b2c', '#14181e'], ['#b98b2f', '#d9b564', '#fff5da', '#7a1c1c', '#2f210a']],
};
const FACE = { noir: 'Racing Sans One', romcom: 'Grand Hotel', musical: 'Limelight', horror: 'Griffy', western: 'Rye', scifi: 'Bungee Inline', epic: 'Cinzel Decorative', suspense: 'League Gothic', fantasy: 'Life Savers', heartbreak: 'Playball', comedy: 'Chango', caper: 'Federo' };
const rng = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;

/* Backdrops, drawn on a 240 x 340 card. g ground, h second, a light, b accent, c dark. */
const COMPS = {
  burst: () => `<g fill="var(--h)">${Array.from({ length: 18 }, (_, i) => `<path d="M120 150L${(120 + 420 * Math.cos(i * Math.PI / 9)).toFixed(0)} ${(150 + 420 * Math.sin(i * Math.PI / 9)).toFixed(0)}L${(120 + 420 * Math.cos((i + .5) * Math.PI / 9)).toFixed(0)} ${(150 + 420 * Math.sin((i + .5) * Math.PI / 9)).toFixed(0)}z"/>`).join('')}</g><circle cx="120" cy="150" r="82" fill="var(--c)"/><circle cx="120" cy="150" r="76" fill="var(--g)"/>`,
  moonrise: u => `<circle cx="120" cy="138" r="92" fill="var(--h)"/><circle cx="66" cy="96" r="12" fill="var(--g)" opacity=".45"/><circle cx="184" cy="176" r="15" fill="var(--g)" opacity=".45"/><circle cx="170" cy="78" r="7" fill="var(--g)" opacity=".45"/><path d="M0 214c50-26 80 6 124-8s70-26 116-6v140H0z" fill="var(--c)"/>`,
  skyline: (u, r) => { let s = '', x = -6; while (x < 240) { const w = 18 + r() * 22, h = 70 + r() * 130; s += `<path d="M${x.toFixed(0)} 340V${(300 - h).toFixed(0)}h${(w * .25).toFixed(0)}v-${(6 + r() * 14).toFixed(0)}h${(w * .5).toFixed(0)}v${(12).toFixed(0)}h${(w * .25).toFixed(0)}V340z" fill="var(--h)"/>`; x += w; } let t = '', y = -10; while (y < 240) { const w = 26 + r() * 26, h = 36 + r() * 70; t += `<rect x="${y.toFixed(0)}" y="${(270 - h).toFixed(0)}" width="${w.toFixed(0)}" height="200" fill="var(--c)"/>`; for (let k = 0; k < 4; k++) t += `<rect x="${(y + 5 + r() * (w - 14)).toFixed(0)}" y="${(278 - h + r() * (h - 18)).toFixed(0)}" width="4" height="6" fill="var(--b)"/>`; y += w + 1; } return s + t; },
  stairs: () => `<path d="M0 340V60h30v28h30v28h30v28h30v28h30v28h30v28h30v28h30v84z" fill="var(--h)"/><path d="M0 340v-90h30v14h30v14h30v14h30v14h120v34z" fill="var(--c)"/><path d="M240 0L120 0 240 130z" fill="var(--a)" opacity=".18"/>`,
  beams: () => `<rect width="240" height="340" fill="var(--c)"/><path d="M20 340L-30-20h90zM220 340L180-20h100z" fill="var(--g)"/><path d="M120 340L60-20h120z" fill="var(--h)"/><path d="M40 340L130-20h60zM200 340L50-20h50z" fill="var(--a)" opacity=".16"/>`,
  horizon: () => `<circle cx="172" cy="128" r="62" fill="var(--a)" opacity=".3"/><path d="M0 206l34-8 8-44h36l6 40 40 8 60-2 10-30h26l8 34 12 4v132H0z" fill="var(--h)"/><path d="M0 240c60-24 150 14 240-14v114H0z" fill="var(--b)"/><path d="M0 268c70-16 140 14 240-8v80H0z" fill="var(--c)"/>`,
  waves: () => `<rect width="240" height="340" fill="var(--h)"/><circle cx="70" cy="86" r="46" fill="var(--a)" opacity=".4"/>${[0, 1, 2, 3].map(i => `<path d="M-20 ${206 + i * 30}${'q15-22 30 0t30 0'.repeat(5)}V360H-20z" fill="var(--${['g', 'c', 'g', 'c'][i]})" transform="translate(${i % 2 * -14} 0)"/>`).join('')}`,
  rings: () => `<circle cx="120" cy="146" r="200" fill="var(--h)"/>${[168, 138, 108, 80].map((r, i) => `<circle cx="120" cy="146" r="${r}" fill="var(--${i % 2 ? 'h' : 'g'})"/>`).join('')}<circle cx="120" cy="146" r="76" fill="var(--c)"/>`,
  blinds: () => `<rect width="240" height="340" fill="var(--c)"/><g transform="rotate(-9 120 150)">${Array.from({ length: 13 }, (_, i) => `<rect x="-40" y="${-20 + i * 24}" width="330" height="13" fill="var(--${i % 3 ? 'g' : 'h'})"/>`).join('')}</g>`,
  curtain: () => `<rect width="240" height="340" fill="var(--c)"/><path d="M30 0h180v340H30z" fill="var(--h)"/><path d="M120 60L10 340h220z" fill="var(--a)" opacity=".22"/>${[0, 1].map(k => `<g transform="${k ? 'translate(240 0) scale(-1 1)' : ''}">${[0, 1, 2, 3].map(i => `<path d="M${i * 16 - 2} 0h17c4 90-2 190-${10 + i * 7} 340H-20V0z" fill="var(--${i % 2 ? 'b' : 'g'})" style="mix-blend-mode:normal"/>`).reverse().join('')}</g>`).join('')}<path d="M0 0h240v26${'q-15 20-30 0'.repeat(8)}z" fill="var(--g)"/>`,
  road: () => `<path d="M0 190h240v150H0z" fill="var(--c)"/><path d="M108 190h24l110 150H-2z" fill="var(--h)"/><path d="M118 196h4l3 22h-10zM114 230h12l5 34h-22zM106 278h28l8 62h-44z" fill="var(--a)"/><circle cx="120" cy="126" r="72" fill="var(--h)"/><path d="M0 190l40-34 30 18 40-30 44 34 36-20 50 32z" fill="var(--c)" opacity=".55"/>`,
  arch: () => `<path d="M0 0h240v340H0z" fill="var(--c)"/>${[104, 90, 76].map((w, i) => `<path d="M${120 - w} 340V${146}a${w} ${w} 0 0 1 ${w * 2} 0v200z" fill="var(--${['b', 'h', 'g'][i]})"/>`).join('')}`,
  tilt: () => `<path d="M0 0h240v90L0 250z" fill="var(--h)"/><path d="M0 250L240 90v34L0 284z" fill="var(--b)"/><path d="M0 284L240 124v216H0z" fill="var(--c)"/>`,
  rain: (u, r) => `<rect width="240" height="340" fill="var(--g)"/><circle cx="120" cy="140" r="84" fill="var(--h)"/><path d="M0 250c80-20 160-20 240 0v90H0z" fill="var(--c)"/><g stroke="var(--a)" stroke-width="1.6" opacity=".5">${Array.from({ length: 46 }, () => { const x = r() * 270, y = r() * 300, k = 14 + r() * 18; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-${(k * .3).toFixed(0)} ${k.toFixed(0)}"/>`; }).join('')}</g>`,
  snow: (u, r) => `<circle cx="120" cy="140" r="86" fill="var(--h)"/><path d="M0 236c60-30 90 10 140-6s70-14 100 0v110H0z" fill="var(--a)"/><path d="M0 268c70-18 130 16 240-6v78H0z" fill="var(--c)"/><g fill="var(--a)">${Array.from({ length: 48 }, () => `<circle cx="${(r() * 240).toFixed(0)}" cy="${(r() * 260).toFixed(0)}" r="${(1 + r() * 2.4).toFixed(1)}"/>`).join('')}</g>`,
  scallop: () => `<g>${Array.from({ length: 11 }, (_, y) => Array.from({ length: 6 }, (_, x) => { const X = x * 48 - (y % 2 ? 0 : 24), Y = y * 26 + 14; return `<circle cx="${X}" cy="${Y}" r="26" fill="var(--g)"/><circle cx="${X}" cy="${Y}" r="24" fill="var(--h)"/><circle cx="${X}" cy="${Y}" r="13" fill="var(--g)"/>`; }).join('')).join('')}</g><circle cx="120" cy="146" r="80" fill="var(--b)"/><circle cx="120" cy="146" r="73" fill="var(--g)"/>`,
  checker: () => `<circle cx="120" cy="128" r="84" fill="var(--h)"/><path d="M0 214h240v126H0z" fill="var(--a)"/>${[0, 1, 2, 3].map(j => Array.from({ length: 8 }, (_, i) => { if ((i + j) % 2) return ''; const Y = [214, 232, 258, 296, 350][j], Z = [214, 232, 258, 296, 350][j + 1], f = (k, y) => (120 + (k - 4) * (22 + (y - 214) * .62)).toFixed(0); return `<path d="M${f(i, Y)} ${Y}L${f(i + 1, Y)} ${Y}L${f(i + 1, Z)} ${Z}L${f(i, Z)} ${Z}z" fill="var(--c)"/>`; }).join('')).join('')}`,
};
/* Break a title into balanced lines and size it to fit. */
const mctx = document.createElement('canvas').getContext('2d');
function fitTitle(t, face, W, H, max) {
  const words = t.split(' '), wid = (s, z) => { mctx.font = `${z}px "${face}",serif`; return mctx.measureText(s).width; };
  let best = { z: 0 };
  const go = (i, lines) => {
    if (lines.length > 5) return;
    if (i === words.length) {
      const w = Math.max(...lines.map(l => wid(l, 100))), z = Math.min(max, W / w * 100, H / (lines.length * .98));
      if (z > best.z + .4) best = { z, lines };
      return;
    }
    for (let j = i + 1; j <= words.length; j++) go(j, [...lines, words.slice(i, j).join(' ')]);
  };
  if (words.length > 7) { const k = Math.ceil(words.length / 4), L = []; for (let i = 0; i < words.length; i += k) L.push(words.slice(i, i + k).join(' ')); go(words.length, L); } else go(0, []);
  return best;
}
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const palOf = f => PALS[f.room[0]][f.n % 4];
const palCSS = p => `--g:${p[0]};--h:${p[1]};--a:${p[2]};--b:${p[3]};--c:${p[4]}`;
const cache = {};
function poster(f) {
  if (cache[f.id]) return cache[f.id];
  const face = f.face || FACE[f.room[0]], u = 'p' + f.n, r = rng(f.n * 7919 + 13), T = fitTitle(f.title, face, 208, 84, face === 'League Gothic' ? 74 : 54), lh = T.z * .98, top = 322 - 16 - lh * T.lines.length;
  f.gap = 34 + Math.max(0, top - 177) / 2;                 /* where a trailer picture, 135 high, sits between the names and the title */
  return cache[f.id] = `<svg class="poster" viewBox="0 0 240 340" style="${palCSS(f.pal || palOf(f))}" aria-hidden="true"><defs><linearGradient id="${u}s" x2="0" y2="1"><stop stop-color="var(--c)" stop-opacity="0"/><stop offset=".5" stop-color="var(--c)" stop-opacity=".94"/></linearGradient></defs>
<rect width="240" height="340" fill="var(--g)"/>${COMPS[f.comp](u, r)}
<g transform="translate(${120 - 66} 78) scale(1.32)" class="emb">${EMB[f.emblem]}</g>
<rect y="${(top - 40).toFixed(0)}" width="240" height="${(381 - top).toFixed(0)}" fill="url(#${u}s)"/><rect width="240" height="34" fill="var(--c)"/>
<g font-family="'${face}',serif" font-size="${T.z.toFixed(1)}" text-anchor="middle" fill="var(--a)">${T.lines.map((l, i) => `<text x="120" y="${(top + lh * (i + .82)).toFixed(1)}">${esc(l)}</text>`).join('')}</g>
<text x="120" y="24" text-anchor="middle" font-family="Jost,sans-serif" font-weight="500" font-size="${f.top && f.top.length > 30 ? 10.5 : 12}" fill="var(--a)">${esc(f.top || f.cast.split(', ').slice(0, 2).join(' and '))}</text>
<text x="120" y="328" text-anchor="middle" font-family="Jost,sans-serif" font-size="11" fill="var(--a)" opacity=".85">${esc(f.foot || f.year)}</text>
<rect x="6" y="6" width="228" height="328" fill="none" stroke="var(--a)" stroke-width="1.4" opacity=".7"/></svg>`;
}
