/* The front page: the gilded hotel. Picking words, the call panel, riding the lift, arriving on a floor, and the
   building with its little lift. The site's own page code (app.js) tells it which words are chosen.
   The 3D library is only fetched when someone comes to the front page. */
/* Floor 1 first. From the ground up: underground, the station, the open country, the library, the stages, the rooms
   with a view, then the weather, the clouds and the stars. */
const HALLS = ['caper', 'suspense', 'western', 'epic', 'comedy', 'musical', 'romcom', 'heartbreak', 'horror', 'noir', 'fantasy', 'scifi'].map(id => ROOM[id]);
const LOBBY = (() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], hotel = $('#hotel');
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, count = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`, pickOne = l => l[Math.random() * l.length | 0];
const ANY = { mood: 'any mood', story: 'anything', place: 'anywhere', made: 'any year', night: 'for any night' }, SAY5 = [['Show me something', 'mood'], ['about', 'story'], ['in', 'place'], ['from', 'made'], ['', 'night']];
let sel = {}, solid = false, prizeFilm, floorNow = null, opened, shown = false, typed = null;
Object.assign(RAIL, { lift: ['usher', 'tails', 'host', 'flapper'], moon: ['astronaut'] });

/* ---------- words and films ---------- */
const slot = k => { const t = sel[k] && TERM[k + '-' + sel[k]]; return `<button type="button" class="slot ${t ? 'on' : ''}" data-pick="${k}" aria-haspopup="dialog" aria-label="${FACETS[k].name}: ${esc(t ? t.sign : ANY[k])}. Change">${esc(t ? t.sign : ANY[k])}</button>`; };
const card = (f, c = '') => WISH.pin(f, `<a class="card ${c}" href="#film-${f.id}">${art(f)}<span class="cap"><b>${esc(f.title)}</b>${f.year}</span></a>`);
/* While someone is typing in the search box, the floors light up for what they've typed. */
const any = () => !!typed || Object.values(sel).some(Boolean), found = () => typed || matches(sel), on = (i, l = found()) => l.filter(f => f.room.includes(HALLS[i].id));
const best = () => { const l = found(), n = HALLS.map((r, i) => on(i, l).length), top = Math.max(...n); return top && any() ? n.indexOf(top) : Math.random() * 12 | 0; };
function fill(words) {
  if (words) sel = words;
  const l = found(), some = any(), floors = HALLS.filter((r, i) => on(i, l).length).length;
  if (!typed) $('#say').innerHTML = SAY5.map(([w, k]) => `${w} ${slot(k)}`).join(' ');
  $('#howmany').textContent = some ? `${count(l.length, 'film')} on ${count(floors, 'floor')}` : `${FILMS.length} films on 12 floors`;
  $('#hotel [data-clear]').hidden = !Object.values(sel).some(Boolean); $('#up').disabled = !l.length; $('#seeall').hidden = !some || !!typed;
  const r = rng(90210), show = some ? l.slice(0, 14) : [...FILMS].map(f => [r(), f]).sort((a, b) => a[0] - b[0]).slice(0, 14).map(x => x[1]);
  $$('.knob[data-ride]').forEach(b => { const n = on(+b.dataset.ride, l).length, h = HALLS[b.dataset.ride]; b.classList.toggle('has', some && n > 0); b.classList.toggle('none', some && !n); $('small', b).textContent = some ? n : ''; b.setAttribute('aria-label', `Floor ${+b.dataset.ride + 1}, ${h.name}${some ? `, ${count(n, 'film')}` : ''}`); });
  $$('#block .storey').forEach(b => { const n = on(+b.dataset.ride, l).length; $('small', b).textContent = some ? n ? `${count(n, 'film')} for you` : '' : count(HALLS[b.dataset.ride].films.length, 'film'); });
  if (typed) return;
  const live = $('#cases'); live.innerHTML = show.map(f => card(f)).join(''); live.scrollLeft = 0; $('#filmsh').textContent = some ? 'In the lobby cases' : 'In the lobby cases today';
  if (solid) { const real = show.filter(realPoster), rest = show.filter(f => !realPoster(f)); HOTEL.posters([...real, ...rest].slice(0, 4)); }
}
function glow(l) { if (!shown || !l === !typed && !l) return; typed = l; fill(); }

/* ---------- the lift ---------- */
const hud = (n, t) => { $('#hudn').textContent = n; $('#hudt').textContent = t; }, state = s => { hotel.classList.remove('lobby', 'riding', 'up'); hotel.classList.add(s); if (s !== 'riding') { const h = $('#hurry'); h.textContent = 'Hurry up'; h.classList.remove('on'); } };
const act = f => { try { if (STICK.on && !calm() && STICK.man.mode === 'act') STICK.direct(f, false); } catch {} };
const arrival = html => { const a = $('#arrive'); a.innerHTML = html; if (solid) HOTEL.cover(Math.min(.62, (a.offsetHeight - 60) / $('#foyer').offsetHeight)); };
const dress = () => STICK.page(floorNow === 'moon' ? 'moon' : floorNow === null ? 'lift' : HALLS[floorNow].id);
function showRoom(i) {
  const r = HALLS[i], l = any() ? on(i) : [], rest = r.films.filter(f => !l.includes(f)); hud(i + 1, r.name);
  arrival(`<div><p class="kind">Floor ${i + 1}. ${esc(r.kind)}</p><h2 tabindex="-1">${esc(r.name)}</h2><p class="line">${esc(r.line)}</p><div class="ctl"><a class="btn" data-step="${i}" href="#room-${r.id}">Step in</a>${i < 11 ? `<button type="button" class="btn line" data-ride="${i + 1}" aria-label="Up to ${esc(HALLS[i + 1].name)}">Up one</button>` : '<button type="button" class="btn line" data-moon>Up to the moon</button>'}${i ? `<button type="button" class="btn line" data-ride="${i - 1}" aria-label="Down to ${esc(HALLS[i - 1].name)}">Down one</button>` : ''}<button type="button" class="btn quiet" data-home>Lobby</button></div></div><div><p class="why">${l.length ? `${count(l.length, 'film')} here for your words` : any() ? 'Nothing here for those words, but these live on this floor' : `${count(r.films.length, 'film')} live on this floor`}</p><div class="reel">${l.map(f => card(f, 'match')).join('')}${rest.slice(0, 10).map(f => card(f)).join('')}</div></div>`);
}
function showMoon(f) { arrival(`<div><p class="kind">The moon. Waiting for you up here</p><h2 tabindex="-1">${esc(f.title)}</h2><p class="line">${f.year}. ${esc(f.text)}</p></div><div class="ctl"><a class="btn" href="#film-${f.id}">See the film</a><button type="button" class="btn line" data-again>Another one</button><button type="button" class="btn quiet" data-home>Back to earth</button></div>`); }
function news(what, x) {
  if (what === 'board') { state('riding'); if (shown) $('#hurry').focus({ preventScroll: true }); }
  else if (what === 'move') { state('riding'); act(x > 0 ? async c => { await c.play('cower', 900, 'wow'); await c.play('idle', 300, 'glad'); } : async c => { await c.play('hop', 560, 'wow'); await c.play('fall', 800, 'wow'); await c.play('idle', 300, 'glad'); }); }
  else if (what === 'pass') hud(x < 1 ? 'L' : x > 12 ? '☾' : x, x < 1 ? 'The lobby' : x > 12 ? 'Hold on to your hat' : HALLS[x - 1].name);
  else if (what === 'ding') MUSIC.bell(x >= 0);
  else if (what === 'arrive') { floorNow = x; showRoom(x); if (shown) dress(); setTimeout(() => { if (floorNow !== x) return; state('up'); if (shown) $('#arrive h2')?.focus({ preventScroll: true }); }, calm() ? 0 : 420); }
  else if (what === 'roof') hud('☾', 'Mind the skylight');
  else if (what === 'landed') { floorNow = 'moon'; if (shown) dress(); showMoon(prizeFilm); }
  else if (what === 'moon') { showMoon(x); state('up'); MUSIC.bell(); if (shown) $('#arrive h2')?.focus({ preventScroll: true }); }
  else if (what === 'leave') state('riding');
  else if (what === 'lobby') { floorNow = null; state('lobby'); read.innerHTML = idle; if (solid) HOTEL.cover(0); if (shown) { dress(); $('#up').focus({ preventScroll: true }); } }
  else if (what === 'doors') ride(best());
  else if (what === 'through') stepIn(floorNow);
  else if (what === 'film') location.hash = 'film-' + x;
  else if (what === 'dead') { solid = false; hotel.classList.add('flat', 'ready'); }
}
/* A press while the lift is still settling hurries it along, then counts. */
let next; async function after(f) { if (!HOTEL.busy) return f(); const mine = next = {}; HOTEL.hurry(); while (HOTEL.busy) await new Promise(r => setTimeout(r, 40)); if (mine === next && shown) f(); }
const top = () => scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
function ride(i) {
  top(); if (solid) return after(() => { state('riding'); showRoom(i); hud('↕', 'Going to ' + HALLS[i].name); HOTEL.ride(i); });
  $('#view').style.setProperty('--room', `url("${PAINT.url(HALLS[i].id)}")`); news('arrive', i);
}
function shoot(another) {
  const l = found(), pool = l.length ? l : FILMS, f = pickOne(pool.length > 1 ? pool.filter(x => x !== prizeFilm) : pool); prizeFilm = f; top();
  if (!solid) { floorNow = 'moon'; showMoon(f); dress(); $('#view').style.setProperty('--room', 'radial-gradient(circle at 50% 32%,#fff3cf 0 21%,#e8b95a 21.4% 22%,#1b1840 22.4%,#070505)'); return state('up'); }
  after(() => another ? HOTEL.another(f) : HOTEL.toMoon(f));
}
/* From anywhere in the hotel, ride back down. Already there: just go back to the top of the page. */
function goHome() {
  top(); if (hotel.classList.contains('lobby')) return;
  if (solid) return after(() => { if (hotel.classList.contains('lobby')) return; state('riding'); hud('↓', 'Down to the lobby'); HOTEL.home(); }); $('#view').style.removeProperty('--room'); news('lobby');
}
/* Out through the lift doors. js/step.js draws each room's way in; while it fills the screen, the page changes. */
function stepIn(i) {
  const id = HALLS[i]?.id; if (!id || self.STEP?.on) return; const there = () => { location.hash = 'room-' + id; };
  if (calm() || !self.STEP || riding()) return there(); const view = $('#view'); hotel.classList.add('through'); MUSIC.whoosh(); act(async c => { await c.play('cower', 700, 'wow'); await c.play('idle', 300, 'glad'); });
  STEP.go(id, u => solid ? HOTEL.walk(u) : view.style.transform = `scale(${1 + u ** 3 * 1.4})`, async () => {
    if (shown) { const turned = new Promise(ok => addEventListener('hashchange', () => setTimeout(ok, 0), { once: true })); there(); await Promise.race([turned, new Promise(ok => setTimeout(ok, 1500))]); }
    await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); hotel.classList.remove('through'); view.style.transform = ''; if (solid) HOTEL.walk(0);
  });
}
const riding = () => solid && HOTEL.busy;
/* Back to the lobby with no ride, when someone comes in from another page. */
function reset() { next = null; if (solid) HOTEL.reset(); $('#view').style.removeProperty('--room'); floorNow = null; state('lobby'); read.innerHTML = idle; if (solid) HOTEL.cover(0); }

hotel.addEventListener('click', e => {
  const a = e.target.closest('a[data-step]'); if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) { e.preventDefault(); return stepIn(+a.dataset.step); }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ride) ride(+d.ride);
  else if (b.id === 'up') ride(best());
  else if (d.moon !== undefined) shoot();
  else if (d.again !== undefined) shoot(true);
  else if (d.home !== undefined) goHome();
  else if (b.id === 'tune') { const on = MUSIC.toggle(); b.setAttribute('aria-pressed', on); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && shown && hotel.classList.contains('up') && !$('dialog[open]') && !e.target.closest('.find')) goHome(); });
$('#hurry').addEventListener('click', e => { if (!solid || !HOTEL.busy) return; HOTEL.hurry(); e.target.textContent = 'Hold on tight'; e.target.classList.add('on'); act(async c => { await c.play('cower', 700, 'wow'); await c.play('idle', 300, 'glad'); }); });

/* ---------- the call panel ---------- */
/* Top floor first, as in a real lift, with the moon above them all. */
$('#knobs').innerHTML = '<button type="button" class="knob moonk" data-moon aria-label="The moon, a surprise film"><i data-n="☾"></i><b>The moon</b><small></small></button>' + HALLS.map((r, i) => `<button type="button" class="knob" data-ride="${i}" style="--col:${i % 6 + 1};--row:${i < 6 ? 2 : 1}"><i data-n="${i + 1}" style="background-image:url('${PAINT.url(r.id)}')"></i><b>${r.name}</b><small></small></button>`).reverse().join('');
const read = $('#read'), idle = read.innerHTML, tellFloor = e => { const b = e.target.closest?.('.knob'); if (!b) return void (read.innerHTML = idle); read.textContent = b.dataset.ride ? `${+b.dataset.ride + 1}. ${HALLS[b.dataset.ride].name}` : 'The moon'; };
for (const ev of ['pointerover', 'focusin', 'pointerdown']) $('#panel').addEventListener(ev, tellFloor); $('#panel').addEventListener('pointerleave', () => { read.innerHTML = idle; });

/* ---------- the building ---------- */
const cab = '<svg class="cab" viewBox="0 0 80 104" aria-hidden="true"><path stroke="#c98f35" stroke-width="3" d="M40-1900V6"/><path fill="#e2aa4a" d="M8 14h64l-8-10H16z"/><path fill="#ffe09a" d="M4 14h72v6H4zM4 94h72v7H4z"/><path fill="#3a0b12" d="M8 20h64v74H8z"/><path class="glow" fill="#ffcf7a" d="M12 40h56v54H12z"/><g fill="none" stroke="#1d1511" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M40 63v14M40 77l-6 15M40 77l6 15M40 67l-9 7M40 67l10-7"/><circle cx="40" cy="57" r="5.5" fill="#fff8e6"/></g><path fill="#c9361f" stroke="#1d1511" stroke-width="1.6" d="M34 52v-7h12v7z"/><path fill="#0c0906" stroke="#ffe09a" stroke-width="1.5" d="M20 22h40v17H20z"/><text class="n" x="40" y="36" text-anchor="middle" font-family="Limelight,serif" font-size="16" fill="#ffd98a"></text><g stroke="#e2aa4a" stroke-width="2" fill="none"><path class="leaf l" d="M10 40L40 94M40 40L10 94M25 40v54M40 40v54M10 40v54"/><path class="leaf r" d="M70 40L40 94M40 40L70 94M55 40v54M40 40v54M70 40v54"/></g><path fill="none" stroke="#ffe09a" stroke-width="4" d="M8 20h64v74H8z"/></svg>';
const crown = `<svg class="crown" viewBox="0 0 1080 250" aria-hidden="true"><defs><linearGradient id="cg" x2="1" y2="1"><stop stop-color="#ffe9b0"/><stop offset=".5" stop-color="#c98f35"/><stop offset="1" stop-color="#ffdc8c"/></linearGradient></defs><circle cx="860" cy="66" r="50" fill="#f7dfa8"/><circle cx="842" cy="58" r="9" fill="#e3b465"/><circle cx="876" cy="84" r="13" fill="#e3b465"/><circle cx="878" cy="46" r="6" fill="#e3b465"/><path fill="#15100b" d="M0 250v-44h190v-34h130v-34h90V98h60V56h48V20h44v36h48v42h60v40h90v34h130v34h190v44z"/><path fill="none" stroke="url(#cg)" stroke-width="6" d="M0 208h192v-34h130v-34h90V100h60V58h48V22h40v36h48v42h60v40h90v34h130v34h192"/><g fill="url(#cg)">${Array.from({ length: 19 }, (_, i) => { const a = Math.PI * (1 + (i + .5) / 19), k = i % 2 ? 78 : 112, p = (r, d) => `${(540 + Math.cos(a + d) * r).toFixed(1)} ${(250 + Math.sin(a + d) * r).toFixed(1)}`; return `<path d="M${p(34, -.05)}L${p(k, -.045)}L${p(k + 9, 0)}L${p(k, .045)}L${p(34, .05)}z"/>`; }).join('')}<path d="M537 0h6v24h-6z"/></g><path fill="#ffe3ab" d="M512 250a28 28 0 0 1 56 0z"/></svg>`;
/* Fills a box with the twelve storeys. The little lift goes to the floor you point at or tab to. Until you do,
   and again once you scroll on, it keeps to the floor in the middle of the screen. */
function building(block, tag) {
  block.innerHTML = crown.replace('id="cg"', `id="cg-${tag}"`).replaceAll('url(#cg)', `url(#cg-${tag})`) + cab + HALLS.map((r, i) => [r, i]).reverse().map(([r, i]) => { const inside = `<span class="pic" style="background-image:url('${PAINT.url(r.id)}')"></span><span class="shaftway"></span><span class="txt"><b>${i + 1}. ${r.name}</b><em>${r.kind}</em><small>${count(r.films.length, 'film')}</small></span>`; return tag === 'a' ? `<a class="storey" data-n="${i + 1}" href="#room-${r.id}">${inside}</a>` : `<button type="button" class="storey" data-n="${i + 1}" data-ride="${i}">${inside}</button>`; }).join('') + '<span class="base"></span>';
  const c = $('.cab', block), l = $$('.storey', block); let at = null, pointed = false, timer;
  const send = (to, jump) => {
    const b = block.getBoundingClientRect(), r = to.getBoundingClientRect(), w = $('.shaftway', to).getBoundingClientRect(); if (!b.height) return; const far = at ? Math.abs(at.dataset.n - to.dataset.n) : 0, ms = jump || calm() ? 0 : 260 + far * 70;
    if (at !== to || jump) { at = to; l.forEach(s => s.classList.toggle('here', s === to)); c.classList.remove('open'); clearTimeout(timer); timer = setTimeout(() => { c.classList.add('open'); $('.n', c).textContent = at?.dataset.n; }, ms); countDown(performance.now() + ms); }
    c.style.setProperty('--t', ms + 'ms'); c.style.transform = `translate(${w.left - b.left + (w.width - c.getBoundingClientRect().width) / 2}px,${r.bottom - b.top - c.getBoundingClientRect().height - 5}px)`;
  };
  /* the little lift's sign counts the floors as it passes them */
  let ticking = 0, till = 0; const tick = () => { ticking = 0; const k = c.getBoundingClientRect(), y = k.top + k.height / 2, s = l.find(q => { const r = q.getBoundingClientRect(); return y >= r.top && y < r.bottom; }); if (performance.now() < till) { if (s) $('.n', c).textContent = s.dataset.n; ticking = requestAnimationFrame(tick); } };
  const countDown = t => { till = t; ticking ||= requestAnimationFrame(tick); };
  const middle = jump => { const b = block.getBoundingClientRect(); if (!b.height || jump !== true && (pointed || b.bottom < 0 || b.top > innerHeight)) return; let to = l[0], d = 1e9; for (const s of l) { const r = s.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - innerHeight * .5); if (k < d) { d = k; to = s; } } send(to, jump === true); };
  const point = e => { const s = e.target.closest?.('.storey'); if (s) { pointed = true; send(s); } };
  block.addEventListener('pointerover', e => e.pointerType !== 'touch' && point(e)); block.addEventListener('pointerdown', point); block.addEventListener('focusin', point);
  block.addEventListener('pointerleave', () => { pointed = false; });
  const size = () => { if (at) { const was = at; at = null; send(was, true); } else middle(true); };
  addEventListener('scroll', middle, { passive: true }); addEventListener('resize', size); size();
  return { size, stop() { removeEventListener('scroll', middle); removeEventListener('resize', size); clearTimeout(timer); } };
}
const house = building($('#block'), 'button');

/* ---------- opening the doors ---------- */
const KIT = ['js/three.min.js?v=20261231d', 'js/hotel.js?v=20261231w'];   /* fetched side by side, run in this order */
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.async = false; s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
let seen = true; const wake = () => { if (solid) HOTEL.awake = shown && (seen || HOTEL.busy); };
async function open() {
  const kit = Promise.all(KIT.map(script)); kit.catch(() => {});
  await Promise.race([Promise.all(['Limelight', ...new Set(Object.values(FACE))].map(f => document.fonts.load(`40px "${f}"`).catch(() => {}))), new Promise(r => setTimeout(r, 2500))]);
  script('js/step.js?v=20261231h').catch(() => {});
  try {
    await kit;
    await HOTEL.open($('#view'), $('#gap'), news); solid = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe($('#foyer'));
  } catch (e) { console.warn('No 3D here, so the lobby is a picture.', e); hotel.classList.add('flat'); $$('#view canvas').forEach(c => c.remove()); }
  hotel.classList.add('ready'); wake(); if (shown) fill();
}
const bar = $('.bar'), measureBar = () => document.documentElement.style.setProperty('--bar', bar.offsetHeight + 'px');
new ResizeObserver(measureBar).observe(bar); measureBar();
const off = () => document.body.classList.toggle('off', shown && scrollY > 60); addEventListener('scroll', off, { passive: true });
return {
  building, glow, fill, goHome, kit: KIT,
  get opened() { return !!opened; },
  get place() { return floorNow; },
  show(words, fresh) { shown = true; hotel.hidden = false; if (fresh) reset(); off(); fill(words); opened ||= open(); if (solid) HOTEL.measure(); wake(); house.size(); },
  hide() { if (!shown) return; shown = false; typed = null; hotel.hidden = true; if (MUSIC && $('#tune').getAttribute('aria-pressed') === 'true') { MUSIC.toggle(); $('#tune').setAttribute('aria-pressed', false); } wake(); document.body.classList.remove('off'); },
  dress,
};
})();
