/* One game per room. Each gets a box to play in, the room's films, and got(film, line) to show what was caught. */
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const emb = (f, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" style="${palCSS(palOf(f))}" aria-hidden="true">${EMB[f.emblem]}</svg>`;
const GAMES = {
  noir: { title: 'Search the wall', how: 'Somebody has pinned up the evidence and cut the power. Move the lamp, then pick a card.', run(el, films, got) {
    const list = shuffle(films).slice(0, matchMedia('(max-width:620px)').matches ? 8 : 12);
    el.innerHTML = `<div class="wall">${list.map(f => `<button data-id="${f.id}" aria-label="${esc(f.title)}">${art(f)}</button>`).join('')}</div>`;
    const w = el.firstChild, light = (x, y) => { w.style.setProperty('--x', x + 'px'); w.style.setProperty('--y', y + 'px'); };
    w.onpointermove = w.onpointerdown = e => { const r = w.getBoundingClientRect(); light(e.clientX - r.left, e.clientY - r.top); };
    w.addEventListener('focusin', e => { const b = e.target; if (b.matches('button')) light(b.offsetLeft + b.offsetWidth / 2, b.offsetTop + b.offsetHeight / 2); });
    w.onclick = e => { const b = e.target.closest('button'); if (b) got(FILM[b.dataset.id], 'You hold it up to the lamp.'); };
  } },
  romcom: { title: 'Who are they stuck with?', how: 'Everyone in this room falls for exactly the wrong person. Match them up.', run(el, films, got) {
    const ids = shuffle(Object.keys(PAIRS)); let n = 0, right = 0;
    const deal = () => {
      const id = ids[n % ids.length], flip = Math.random() < .5 ? 1 : 0, opts = shuffle([id, ...shuffle(ids.filter(x => x !== id)).slice(0, 2)]);
      el.innerHTML = `<div class="meet"><p class="who">${esc(PAIRS[id][flip][0].toUpperCase() + PAIRS[id][flip].slice(1))}</p><p>is about to be stuck with</p>${opts.map(o => `<button data-o="${o}">${esc(PAIRS[o][1 - flip])}</button>`).join('')}<div class="row"><button class="btn" data-next style="text-align:center;font-size:17px" hidden>Next couple</button><span data-score></span></div></div>`;
      let tries = 0;
      el.firstChild.onclick = e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.next !== undefined) { n++; deal(); el.querySelector('button').focus(); return; }
        if (b.dataset.o === id) { if (!tries) right++; b.className = 'yes'; el.querySelectorAll('[data-o]').forEach(x => x.disabled = true); const nx = el.querySelector('[data-next]'); nx.hidden = false; el.querySelector('[data-score]').textContent = `${right} right first time out of ${n + 1}`; got(FILM[id], tries ? 'There they are.' : 'Right first time.'); }
        else { tries++; b.className = 'no'; b.disabled = true; }
      };
    };
    deal();
  } },
  musical: { title: 'Play yourself in', how: 'Every key is a film. Click them, or use the letters A to K on a keyboard.', run(el, films, got) {
    const list = films.slice(0, 16); let oct = 0, ac;
    const freq = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25], letters = 'ASDFGHJK';
    const draw = () => { el.innerHTML = `<div class="keys">${list.slice(oct * 8, oct * 8 + 8).map((f, i) => `<button class="${[2, 6, 7].includes(i) ? 'nb' : ''}" data-i="${i}" aria-label="${esc(f.title)}">${emb(f)}<span aria-hidden="true">${letters[i]}</span></button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn line" data-oct>${oct ? 'Back down an octave' : 'Up an octave'}</button></div>`; };
    const play = i => {
      const f = list[oct * 8 + i]; if (!f) return;
      try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.(); const t = ac.currentTime; [1, 2, 3].forEach((h, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = freq[i] * (oct ? 2 : 1) * h; g.gain.setValueAtTime(.16 / (h * h), t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.3 / h); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.4); }); } catch {}
      const b = el.querySelector(`[data-i="${i}"]`); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180); got(f, 'And one, and two');
    };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.oct !== undefined) { oct = 1 - oct; draw(); el.querySelector('[data-oct]').focus(); } else play(+b.dataset.i); };
    el.onkeydown = e => { const i = letters.indexOf(e.key.toUpperCase()); if (i >= 0 && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) play(i); };
    draw();
  } },
  horror: { title: 'Who has left a light on?', how: 'Try the windows. Somebody is home.', run(el, films, got) {
    const list = shuffle(films).slice(0, 9), xy = [[17, 47], [31, 47], [69, 47], [83, 47], [17, 74], [31, 74], [69, 74], [83, 74], [50, 27]];
    el.innerHTML = `<div class="manor"><svg viewBox="0 0 640 420" aria-hidden="true"><path fill="#1a2b26" d="M0 0h640v420H0z"/><circle cx="545" cy="74" r="44" fill="#e4e6b4"/><path fill="#3d5748" opacity=".6" d="M450 86c40-14 70 8 110-4s50 4 80-2v18c-60 8-120-6-190 2z"/><path fill="#08100c" d="M50 400V140l-22 6 90-78 60 52V96l142-88 142 88v24l60-52 90 78-22-6v260z"/><path fill="#101c16" d="M320 8l142 88v24l60-52 90 78-22-6v260H320z"/><path fill="#2b1512" d="M282 400v-94a38 38 0 0 1 76 0v94z"/><circle cx="346" cy="352" r="4" fill="#e6c84a"/><path fill="#050a07" d="M0 396h640v24H0z"/></svg>${list.map((f, i) => `<button style="left:${xy[i][0]}%;top:${xy[i][1]}%" data-id="${f.id}" aria-label="Window ${i + 1}">${emb(f)}</button>`).join('')}</div>`;
    const m = el.firstChild;
    m.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.classList.add('lit'); b.style.setProperty('color', '#000'); b.setAttribute('aria-label', FILM[b.dataset.id].title); if (!calm()) { m.classList.remove('zap'); void m.offsetWidth; if (Math.random() < .3) m.classList.add('zap'); } got(FILM[b.dataset.id], 'The curtain moves.'); };
  } },
  western: { title: 'Quick on the draw', how: 'Step into the street, wait for the word, then tap. Too soon and you lose your hat.', run(el, films, got) {
    el.innerHTML = `<button class="street"><span>Step into the street<small>Tap or press Enter</small></span></button>`;
    const b = el.firstChild, say = (t, s) => { b.innerHTML = `<span>${t}<small>${s}</small></span>`; }; let st = 0, tm, t0, best = 9e9;
    el.stop = () => clearTimeout(tm);
    const down = () => {
      if (st === 0) { st = 1; b.classList.remove('draw'); say('Steady', 'Wait for it'); tm = setTimeout(() => { st = 2; t0 = performance.now(); b.classList.add('draw'); say('Draw!', 'Now'); }, 1400 + Math.random() * 2600); }
      else if (st === 1) { clearTimeout(tm); st = 0; say('Too soon', 'That was your hat. Tap to try again'); }
      else { const ms = Math.round(performance.now() - t0); best = Math.min(best, ms); st = 0; b.classList.remove('draw'); say((ms / 1000).toFixed(2) + ' s', `${ms < 280 ? 'Faster than the piano player' : ms < 420 ? 'The town will remember that' : ms < 700 ? 'You would have been fine, probably' : 'The undertaker is measuring you'}. Best ${(best / 1000).toFixed(2)} s. Tap to go again`); got(films[ms % films.length], ms < 420 ? 'You win the draw, and this.' : 'You lose the draw, but here is a film.'); }
    };
    b.onpointerdown = e => { e.preventDefault(); b.focus(); down(); };
    b.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down(); } };
  } },
  scifi: { title: 'Tune the receiver', how: 'Move across the chart. Up is wonder, down is dread. Left is close to home, right is very far away.', run(el, films, got) {
    const at = { metropolis: [38, 62], 'the-day-the-earth-stood-still': [12, 34], 'forbidden-planet': [80, 40], 'body-snatchers': [9, 84], '2001-a-space-odyssey': [92, 26], solaris: [84, 60], 'star-wars': [72, 13], 'close-encounters': [24, 11], 'blade-runner': [41, 78], 'the-matrix': [53, 52], arrival: [17, 23], 'wall-e': [63, 24], 'eternal-sunshine': [27, 46], 'everything-everywhere': [36, 27], 'fury-road': [54, 70], alien: [93, 90], 'the-iron-giant': [7, 14], inception: [48, 38] };
    el.innerHTML = `<div class="chart"><i style="left:0;top:0">Wonder</i><i style="left:0;bottom:0">Dread, close to home</i><i style="right:0;bottom:0">Far away</i>${films.map(f => `<button data-id="${f.id}" style="left:${at[f.id][0]}%;top:${at[f.id][1]}%" aria-label="${esc(f.title)}"></button>`).join('')}</div>`;
    const c = el.firstChild, bs = [...c.querySelectorAll('button')]; let last;
    const tune = e => { const r = c.getBoundingClientRect(); let b0, d0 = 1e9; for (const b of bs) { const p = at[b.dataset.id], d = Math.hypot(p[0] / 100 * r.width - (e.clientX - r.left), p[1] / 100 * r.height - (e.clientY - r.top)); if (d < d0) d0 = d, b0 = b; } hit(b0); };
    const hit = b => { if (b === last) return; last = b; bs.forEach(x => x.classList.toggle('near', x === b)); got(FILM[b.dataset.id], 'Signal found.'); };
    c.onpointerdown = tune; c.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) tune(e); }; c.addEventListener('focusin', e => e.target.matches('button') && e.target.matches(':focus-visible') && hit(e.target)); c.onclick = e => { const b = e.target.closest('button'); if (b) hit(b); };
  } },
  epic: { title: 'Where to next?', how: 'Pick a pin, and the red line will take you there.', run(el, films, got) {
    const seen = {};
    atlas(el, films, k => { const l = films.filter(f => f.place[0] === k), i = seen[k] = ((seen[k] ?? -1) + 1) % l.length; got(l[i], l.length > 1 ? `${TERM['place-' + k].name}. ${i + 1} of ${l.length} here, so tap the pin again for another.` : TERM['place-' + k].name + '.'); });
  } },
  suspense: { title: 'The conductor has questions', how: 'Answer a few, and he will work out which compartment is yours.', run(el, films, got) {
    const Q = [['Shall we keep it in black and white?', f => f.bw], ['Do you want to laugh a little on the way?', f => f.mood.includes('witty')], ['Should somebody fall in love?', f => f.room.includes('romcom') || f.room.includes('heartbreak') || f.story.includes('forbidden')], ['Would you like the story to fool you?', f => f.look.includes('rugpull')], ['Must it be over before midnight, say within two hours?', f => f.mins <= 120], ['Will you be wanting Mr Hitchcock?', f => f.director === 'Alfred Hitchcock'], ['Are you easily frightened? You may say yes.', f => !f.mood.includes('eerie') && !f.mood.includes('savage') && !f.mood.includes('bleak')], ['Something from this century?', f => f.year >= 2000], ['Shall we stay in one place?', f => f.look.includes('oneplace')]];
    let pool, asked;
    const next = () => {
      const qs = Q.filter(q => !asked.has(q)).map(q => [q, pool.filter(q[1]).length]).filter(([, n]) => n && n < pool.length).sort((a, b) => Math.abs(a[1] - pool.length / 2) - Math.abs(b[1] - pool.length / 2));
      el.querySelectorAll('.train button').forEach(b => b.classList.toggle('out', !pool.includes(FILM[b.dataset.id]))); const lit = el.querySelector('.train button:not(.out)'), tr = el.querySelector('.train'); if (asked.size) tr.scrollTo({ left: lit.offsetLeft - tr.offsetLeft - 16, behavior: calm() ? 'auto' : 'smooth' });
      const box = el.querySelector('.q');
      if (pool.length === 1 || !qs.length) { got(pool[0], pool.length === 1 ? 'Your compartment, I believe.' : `${pool.length} compartments would do. Start with this one.`); box.innerHTML = `<p class="ask">${pool.length === 1 ? 'That will be this one.' : 'Any of the lit windows, then.'}</p><button class="btn" data-again>Ask me again</button>`; return; }
      const q = qs[0][0]; asked.add(q);
      box.innerHTML = `<p class="ask">${q[0]}</p><div class="row"><button class="btn" data-a="1">Yes</button><button class="btn" data-a="0">No</button><button class="btn line" data-a="2">I don't mind</button><span>${pool.length} still in the running</span></div>`;
      box.onclick = e => { const a = e.target.dataset.a; if (a === undefined) return; if (a !== '2') pool = pool.filter(f => !!q[1](f) === (a === '1')); next(); box.querySelector('button').focus(); };
    };
    const start = () => { pool = [...films]; asked = new Set(); next(); };
    el.innerHTML = `<div class="train">${films.map(f => `<button data-id="${f.id}" aria-label="${esc(f.title)}">${art(f)}</button>`).join('')}</div><div class="q" aria-live="polite"></div>`;
    el.addEventListener('click', e => { if (e.target.dataset.again !== undefined) { start(); el.querySelector('.q button').focus(); } const b = e.target.closest('.train button'); if (b) got(FILM[b.dataset.id], 'You knock.'); });
    start();
  } },
  fantasy: { title: 'Blow the clouds away', how: 'There is a film behind each one. Tap to puff.', run(el, films, got) {
    const list = shuffle(films).slice(0, 8), xy = [[16, 22], [42, 16], [70, 24], [87, 52], [60, 52], [31, 53], [14, 80], [50, 84]];
    el.innerHTML = `<div class="sky">${list.map((f, i) => `<button style="left:${xy[i][0]}%;top:${xy[i][1]}%;--dx:${xy[i][0] < 50 ? -140 : 140}%" data-id="${f.id}" aria-label="Cloud ${i + 1}">${emb(f, 'em')}<svg class="cl" style="animation-delay:-${i * .7}s" viewBox="0 0 150 100" aria-hidden="true"><path fill="#fff5f0" d="M30 82C6 82 4 52 26 48c-4-28 34-38 46-18 16-16 46-4 42 20 26 0 26 32 2 32z"/><path fill="#f3c8d0" d="M30 82c-14 0-20-8-20-17 20 10 90 10 128-2-2 12-10 19-22 19z"/></svg></button>`).join('')}</div>`;
    el.firstChild.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.classList.add('gone'); const f = FILM[b.dataset.id]; b.setAttribute('aria-label', f.title); got(f, 'Pfff.'); };
  } },
  heartbreak: { title: 'They love me, they love me not', how: 'Pull a petal. There is no good way to end this.', run(el, films, got) {
    let left, bag = shuffle(films), n = 0;
    const fresh = () => { left = 11; el.innerHTML = `<div class="daisy">${Array.from({ length: 11 }, (_, i) => `<button style="--r:${i * 360 / 11}deg" aria-label="Petal ${i + 1}"></button>`).join('')}<div aria-live="polite">Go on</div></div>`; };
    el.onclick = e => { const b = e.target.closest('.daisy button'); if (!b) { if (e.target.dataset.more !== undefined) fresh(); return; } b.classList.add('off'); b.disabled = true; left--; const loves = left % 2 === 0; el.querySelector('.daisy div').innerHTML = left ? (loves ? 'They love me' : 'They love me not') : 'They love me<br><button class="btn" data-more style="all:unset;cursor:pointer;text-decoration:underline;font:500 15px Jost">New flower</button>'; got(bag[n++ % bag.length], left ? (loves ? 'They love me.' : 'They love me not.') : 'They love me. That was always the last petal.'); };
    fresh();
  } },
  comedy: { title: 'Tip a hat', how: 'Seven films and one custard pie. Choose with care.', run(el, films, got) {
    const HAT = `<svg class="hat" viewBox="0 0 100 95" aria-hidden="true"><path fill="#2b1a12" d="M20 70c-4-50 8-62 30-62s34 12 30 62z"/><path fill="#4b3124" d="M28 66c-3-40 4-50 18-54-24 0-30 14-26 58z"/><path fill="#b8261c" d="M20 58h60l1 12H19z"/><path fill="#2b1a12" d="M4 72c10-8 18-4 46-4s36-4 46 4c-8 12-84 12-92 0z"/></svg>`;
    const PIE = `<svg class="un" viewBox="0 0 100 100" aria-hidden="true"><path fill="#fffbe9" d="M12 62c-4-22 16-20 20-30 10-16 28-8 34-2 16 0 14 14 14 18 12 4 10 14 8 16z"/><circle cx="50" cy="22" r="9" fill="#d6352b"/><path fill="#c98a4b" d="M6 62h88l-12 20H18z"/></svg>`;
    const deal = () => { const l = shuffle([...shuffle(films).slice(0, 7), null]); el.innerHTML = `<div class="hats">${l.map((f, i) => `<button data-id="${f ? f.id : ''}" aria-label="Hat ${i + 1}">${f ? emb(f, 'un') : PIE}${HAT}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn line" data-deal>Put the hats back</button></div>`; };
    el.onclick = e => { if (e.target.dataset.deal !== undefined) return deal(); const b = e.target.closest('.hats button'); if (!b) return; b.classList.add('up'); const f = FILM[b.dataset.id]; if (f) { b.setAttribute('aria-label', f.title); got(f, 'Good afternoon.'); } else got(null, 'Custard. All over you. Try another hat.'); };
    deal();
  } },
  caper: { title: 'Crack it', how: 'Set the three tumblers, and the door will do the rest.', run(el, films, got) {
    const D = [['How do you like your crooks?', ['Quiet', f => f.mood.includes('tense') || f.mood.includes('bleak') ? 1 : 0], ['Charming', f => f.mood.includes('witty') || f.mood.includes('mischievous') ? 1 : 0], ['Out of control', f => f.mood.includes('savage') || f.mood.includes('dizzying') ? 1 : 0]], ['When?', ['Before 1960', f => f.year < 1960 ? 1 : 0], ['1960 to 1989', f => f.year >= 1960 && f.year < 1990 ? 1 : 0], ['Since 1990', f => f.year >= 1990 ? 1 : 0]], ['How long have we got?', ['Under two hours', f => f.mins < 120 ? .8 : 0], ['As long as it takes', f => f.mins >= 120 ? .8 : 0]]];
    const set = [null, null, null]; let turn = 0; const shown = {};
    el.innerHTML = `<div class="safe"><svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" rx="10" fill="#0d1611"/><rect x="14" y="14" width="172" height="172" fill="#d9a441"/>${Array.from({ length: 24 }, (_, i) => `<rect x="${24 + i % 6 * 26}" y="${34 + Math.floor(i / 6) * 38}" width="22" height="12" fill="#f3d27e"/>`).join('')}<g class="doorleaf"><rect x="14" y="14" width="172" height="172" fill="#7f9087"/><path d="M186 14v172H14z" fill="#67776f"/><circle cx="100" cy="100" r="62" fill="#22322a"/><g class="knob"><circle cx="100" cy="100" r="54" fill="#b4c0b8"/>${Array.from({ length: 20 }, (_, i) => `<rect x="99" y="50" width="2" height="${i % 5 ? 6 : 12}" fill="#0d1611" transform="rotate(${i * 18} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="24" fill="#0d1611"/><path d="M100 82l5 12h-10z" fill="#d8432b"/></g><path d="M100 30l6 10H94z" fill="#d9a441"/></g></svg><div>${D.map((d, i) => `<fieldset><legend>${d[0]}</legend><div class="chips">${d.slice(1).map((o, j) => `<button class="chip" aria-pressed="false" data-d="${i}" data-j="${j}">${o[0]}</button>`).join('')}</div></fieldset>`).join('')}</div></div>`;
    el.onclick = e => {
      const b = e.target.closest('[data-d]'); if (!b) return; const i = +b.dataset.d, j = +b.dataset.j; set[i] = j;
      el.querySelectorAll(`[data-d="${i}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); turn += (i % 2 ? -1 : 1) * (90 + j * 72); el.querySelector('.knob').style.transform = `rotate(${turn}deg)`;
      const safe = el.firstChild; safe.classList.remove('open');
      if (set.includes(null)) return got(null, `Click. ${set.filter(x => x === null).length === 1 ? 'One more.' : 'Two more.'}`);
      const key = set.join(''), l = films.map(f => [f, D.reduce((s, d, k) => s + d[1 + set[k]][1](f), 0)]).sort((a, c) => c[1] - a[1]), top = l.filter(x => x[1] === l[0][1]); shown[key] = ((shown[key] ?? -1) + 1) % top.length;
      setTimeout(() => safe.classList.add('open'), calm() ? 0 : 500); got(top[shown[key]][0], top.length > 1 ? `The door swings open. ${top.length} films fit that combination, so press again for another.` : 'The door swings open.');
    };
  } },
};
/* The map, shared by the Map Room and the Map page. */
function atlas(el, films, chose) {
  const count = {}; for (const f of films) count[f.place[0]] = (count[f.place[0]] || 0) + 1;
  el.innerHTML = `<div class="atlas" tabindex="0" role="group" aria-label="Map of where films are set"><div class="sheet"><svg viewBox="0 0 1200 500" aria-hidden="true"><path fill="#e4c98f" d="M0 0h1200v500H0z"/><path fill="none" stroke="#c9a662" d="${Array.from({ length: 11 }, (_, i) => `M${i * 120} 0v500`).join('')}${Array.from({ length: 5 }, (_, i) => `M0 ${i * 120 + 10}h1200`).join('')}"/><path fill="#f9ebc6" stroke="#8a5a2b" stroke-width="1.2" d="${LAND}"/><g transform="translate(1086 418)"><circle r="42" fill="none" stroke="#8a5a2b" stroke-width="1.5"/><path d="M0-56l9 47 47 9-47 9-9 47-9-47-47-9 47-9z" fill="#a3301f"/><path d="M0-56v112l-9-47-47-9 47-9z" fill="#5b2314"/></g></svg><svg class="over" viewBox="0 0 1200 500" aria-hidden="true"><path class="route" fill="none" stroke="#c9271a" stroke-width="5" stroke-linecap="round"/><g class="flyer" style="display:none"><path d="M-16 0l24-3 8 3-8 3zM2-2L-8-16h-5l5 14zM2 2L-8 16h-5l5-14zM-12 0l-6-7h-3l3 7-3 7h3z" fill="#3e160c"/></g></svg>${Object.keys(PINS).filter(k => count[k]).map(k => `<button class="pin ${k === 'space' || k === 'nowhere' ? 'off' : ''}" style="left:${PINS[k][0] / 12}%;top:${PINS[k][1] / 5}%" data-k="${k}" aria-label="${esc(TERM['place-' + k].name)}, ${count[k]} films" title="${esc(TERM['place-' + k].name)}">${k === 'space' || k === 'nowhere' ? esc(TERM['place-' + k].name) + ' ' : ''}${count[k]}</button>`).join('')}</div></div>`;
  let from = 'oz', raf; const route = el.querySelector('.route'), fl = el.querySelector('.flyer'), box = el.querySelector('.atlas');
  const go = k => {
    el.querySelectorAll('.pin').forEach(p => { p.classList.toggle('here', p.dataset.k === k); p.toggleAttribute('aria-current', p.dataset.k === k); });
    const [a, b] = PINS[from], [c, d] = PINS[k]; cancelAnimationFrame(raf);
    if (from !== k) {
      const mx = (a + c) / 2, my = (b + d) / 2 - Math.abs(a - c) * .16 - 14; route.setAttribute('d', `M${a} ${b}Q${mx} ${my} ${c} ${d}`); const L = route.getTotalLength(), t0 = performance.now(), T = calm() ? 1 : 900 + L * .7; fl.style.display = '';
      const step = t => { const q = Math.min(1, (t - t0) / T), e = q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2, p = route.getPointAtLength(L * e), p2 = route.getPointAtLength(Math.max(0, L * e - 2)); route.setAttribute('stroke-dasharray', `${L * e} ${L}`); fl.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(p.y - p2.y, p.x - p2.x) * 57.3})`); if (q < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step); from = k;
    }
    box.scrollTo({ left: c / 1200 * box.scrollWidth - box.clientWidth / 2, behavior: calm() ? 'auto' : 'smooth' }); chose(k);
  };
  el.stop = () => cancelAnimationFrame(raf); box.scrollLeft = PINS.oz[0] / 1200 * box.scrollWidth - box.clientWidth / 2;
  el.querySelector('.sheet').onclick = e => { const p = e.target.closest('.pin'); if (p) go(p.dataset.k); };
  return { go };
}
