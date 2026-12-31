/* A few details about a film, above or below its poster, to help someone choose. They show when the mouse rests on a film,
   when the keyboard reaches one, or on the first touch. The second touch, or a click, opens the film's page.
   This file finds film posters by their links (#film-...), so a new page needs nothing extra. It loads nothing. */
(() => {
const ALREADY = '.got,.wl,.hints';   /* these say it beside the poster, so there one touch still opens the film */
const film = a => a && FILM[a.getAttribute('href').slice(6)], zone = a => a.closest('.pinned') || a;
const linkOf = t => { const a = t.closest?.('a[href^="#film-"]') || t.closest?.('.pinned')?.querySelector('a[href^="#film-"]'); return a && film(a) && zone(a).querySelector('.poster') ? a : null; };

/* ---------- the card ---------- */
const box = document.createElement('div'); box.id = 'details'; box.hidden = true;
box.innerHTML = '<div id="detailsay"></div><a class="all" tabindex="-1" aria-hidden="true"></a><button type="button" class="shut" aria-label="Close these details">✕</button>';
const heard = document.createElement('p'); heard.className = 'vh'; heard.setAttribute('role', 'status'); document.body.append(box, heard);
const say = box.firstChild, all = say.nextSibling, list = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];
const facts = f => `${f.year}, ${Math.floor(f.mins / 60)} h ${String(f.mins % 60).padStart(2, '0')} min${f.look.includes('bw') ? ', black and white' : ''}`;
const people = f => `Directed by ${list(directors(f))}. With ${list((CREDITS[f.id]?.cast || f.cast.split(', ')).slice(0, 3))}.`;
const moods = f => f.mood.map(m => TERM['mood-' + m].name);
function fill(f) {
  box.dataset.film = f.id; all.href = '#film-' + f.id;
  say.innerHTML = `<div class="head"><b class="name">${esc(f.title)}</b><p class="when">${facts(f)}</p></div><p>${esc(f.text)}</p><p class="who">${esc(people(f))}</p><div class="foot"><p class="mood">${moods(f).map(m => `<span>${esc(m)}</span>`).join(' ')}</p><p class="again">Touch again to open</p></div>`;
}

/* Above the film, or below it, and never beside it: the films either side stay clear, so the mouse can go straight to the next one.
   Short of room, it leaves out who made it, and only a phone held sideways puts it at the side. On a very small screen it goes wherever hides least of the film itself. */
const GAP = 14, EDGE = 10;
function place(a) {
  const box4 = e => e.getBoundingClientRect(), z = box4(zone(a)), p = box4(zone(a).querySelector('.poster')), panel = a.closest('.hints'), stack = a.closest('.stack'), bar = document.querySelector('.bar'), held = /sticky|fixed/.test(getComputedStyle(bar).position);
  const W = document.documentElement.clientWidth, H = innerHeight, top = held ? Math.max(EDGE, box4(bar).bottom + 8) : EDGE, clear = stack ? [box4(stack.parentNode), box4(stack), z, p] : [z, p];
  box.style.maxWidth = W - 2 * EDGE + 'px'; let w, h, got;
  const x = () => Math.min(Math.max(p.left + p.width / 2 - w / 2, EDGE), Math.max(EDGE, W - w - EDGE)), hides = t => Math.max(0, Math.min(t + h, p.bottom) - Math.max(t, p.top));
  for (const brief of [false, true]) {
    if (got) break; box.classList.toggle('brief', brief); w = box.offsetWidth; h = box.offsetHeight;
    if (panel) { const r = box4(panel); if (r.left - GAP - w >= EDGE) got = ['left', r.left - GAP - w, Math.max(top, Math.min(p.top, H - h - EDGE))]; continue; }   /* beside the whole list of suggestions */
    for (const r of clear) got ||= [['over', x(), r.top - GAP - h], ['under', x(), r.bottom + GAP]].find(([, , t]) => t >= top && t + h <= H - EDGE);
  }
  if (!got && !panel && box.classList.contains('touched')) { box.classList.remove('brief'); w = box.offsetWidth; h = box.offsetHeight; const t = Math.max(top, Math.min(p.top, H - h - EDGE)); got = [['right', p.right + GAP, t], ['left', p.left - GAP - w, t]].find(([, l]) => l >= EDGE && l + w <= W - EDGE); if (!got) { box.classList.add('brief'); w = box.offsetWidth; h = box.offsetHeight; } }   /* a phone on its side has no room above or below, and no mouse */
  if (!got) { if (panel) return false; got = ['', x(), [top, Math.max(top, H - h - EDGE)].sort((a, b) => hides(a) - hides(b))[0]]; }
  const [side, l, t] = got; box.dataset.side = side; box.style.left = Math.round(l) + 'px'; box.style.top = Math.round(t) + 'px';
  box.style.setProperty('--px', Math.round(Math.min(Math.max(p.left + p.width / 2 - l, 24), w - 24)) + 'px'); box.style.setProperty('--py', Math.round(Math.min(Math.max(p.top + p.height / 2 - t, 24), h - 24)) + 'px');
  return true;
}

/* ---------- showing and hiding ---------- */
const corner = a => { const r = a.getBoundingClientRect(); return [r.left, r.top]; }, moved = (a, was) => { const [x, y] = corner(a); return Math.hypot(x - was[0], y - was[1]); };
let on = null, how = '', from, timer, left = 0;   /* on: the link whose film is showing. how: mouse, keys or touch */
function show(a, by) {
  clearTimeout(timer); if (!a.isConnected) return; if (on !== a) hide(); if (a.title) a.removeAttribute('title');
  fill(film(a)); box.classList.toggle('touched', by === 'touch'); box.setAttribute('role', by === 'touch' ? 'group' : 'tooltip'); by === 'touch' ? box.setAttribute('aria-label', 'About ' + film(a).title) : box.removeAttribute('aria-label');
  box.hidden = false; if (!place(a)) { box.hidden = true; return; }
  on = a; how = by; zone(a).classList.add('telling'); from = corner(a);
  if (by === 'touch') heard.textContent = `${film(a).title}. ${facts(film(a))}. ${film(a).text} ${people(film(a))} Touch again to open its page.`;
}
function hide() {
  clearTimeout(timer); if (!on) return; zone(on).classList.remove('telling'); on.removeAttribute('aria-describedby');
  on = null; how = ''; box.hidden = true; heard.textContent = ''; left = performance.now();
}

/* The mouse: only when it really moves onto a film and rests, so scrolling past sets nothing off. Quicker once you're looking around.
   The card lets the mouse through, so it never gets between anyone and the film next door. */
let over = null, mx, my, spot = [0, 0];
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || e.buttons || e.screenX === mx && e.screenY === my) return; mx = e.screenX; my = e.screenY;
  const a = linkOf(e.target); if (a === over) return; over = a; if (a) spot = corner(a);
  if (a && a === on) return clearTimeout(timer); if (!a && how !== 'mouse') return clearTimeout(timer);
  clearTimeout(timer); timer = a ? setTimeout(show, on || performance.now() - left < 300 ? 90 : 320, a, 'mouse') : setTimeout(hide, 120);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', e => { over = null; if (e.pointerType !== 'touch' && how !== 'touch' && how !== 'keys') hide(); });

/* The keyboard. The words are tied to the link straight away, so a screen reader reads them after its name. */
document.addEventListener('focusin', e => {
  const a = linkOf(e.target); if (!a || e.target !== a || !a.matches(':focus-visible')) return;
  if (on !== a) { hide(); fill(film(a)); a.setAttribute('aria-describedby', 'detailsay'); timer = setTimeout(() => { if (document.activeElement === a) { show(a, 'keys'); a.setAttribute('aria-describedby', 'detailsay'); } }, 280); }
});
document.addEventListener('focusout', e => { const a = linkOf(e.target); if (a && e.target === a) { a.removeAttribute('aria-describedby'); if (how === 'keys' || !on) hide(), clearTimeout(timer); } });
addEventListener('keydown', e => { down = {}; if (e.key === 'Escape' && on) { hide(); e.stopPropagation(); } }, true);

/* Whether a touch here would only show the card. js/iris.js asks too, so the page doesn't start closing for one. */
const first = (a, by) => (by === 'touch' || by === 'pen') && on !== a && !a.closest(ALREADY);
self.DETAILS = { first: (a, by) => { const f = a.matches('a') && linkOf(a); return !!f && first(f, by); } };

/* Touch. A swipe never gets here, because a browser sends no click for one. */
let down = {};
addEventListener('pointerdown', e => { down = { type: e.pointerType, x: e.clientX, y: e.clientY, at: performance.now() }; if (e.pointerType === 'mouse') clearTimeout(timer); }, true);
addEventListener('click', e => {
  if (e.target === all) return hide(); if (e.target.closest?.('#details .shut')) { const a = on; hide(); return a?.focus({ preventScroll: true, focusVisible: false }); }
  const a = e.target.closest?.('a') && linkOf(e.target); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const by = e.pointerType || (performance.now() - down.at < 1500 ? down.type : '');
  if (!first(a, by)) return hide();
  e.preventDefault(); show(a, 'touch');
}, true);
/* A touch anywhere else puts it away, and still does whatever it was for. */
addEventListener('pointerup', e => {
  if (how !== 'touch' || e.pointerType === 'mouse' || box.contains(e.target) || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
  if (!(e.target.closest?.('a') && linkOf(e.target))) hide();
}, true);

/* Scrolling puts it away: at once for the mouse, and on a touch screen when the film has moved off a little. The keyboard's follows its film. */
let due = false;
addEventListener('scroll', () => {
  if (how !== 'touch' && how !== 'keys' && over?.isConnected && moved(over, spot) < 14) return;   /* something else scrolled, or the page settled */
  over = null; if (how === '' || how === 'mouse') { clearTimeout(timer); if (document.activeElement?.getAttribute?.('aria-describedby') !== 'detailsay') return hide(); }
  if (!on || due) return; due = true;
  requestAnimationFrame(() => { due = false; if (!on) return; const r = on.getBoundingClientRect(); if (!on.isConnected || r.bottom < 0 || r.top > innerHeight || how === 'touch' && moved(on, from) > 70) hide(); else if (how === 'keys') place(on); });
}, { capture: true, passive: true });
addEventListener('resize', () => how === 'touch' && on?.isConnected ? place(on) : hide()); addEventListener('hashchange', () => { over = null; hide(); }); addEventListener('blur', () => how === 'mouse' && hide());
})();
