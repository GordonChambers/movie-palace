/* The circle that closes over one page and opens on the next. It starts closing the moment someone presses a link, so it
   is already on its way when they let go, and the page changes as soon as it shuts. If the press turns into a scroll,
   slides off the link, or is let go somewhere else, the circle opens again and nothing happens. js/app.js turns the page. */
const IRIS = (() => {
  const SHUT = 340, OPEN = 460, BACK = 180;
  const el = document.createElement('div'); el.id = 'iris'; el.hidden = true; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  let r = 0, x = 0, y = 0, frame = 0, doing = '', shut = null, press = null, wait, frames = 0;   /* doing: closing, shut, opening or '' for out of the way */
  const size = () => [document.documentElement.clientWidth, innerHeight], reach = () => { const [w, h] = size(); return Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 2; };
  const paint = () => {   /* all black, with a round hole cut out of it */
    const [w, h] = size(), q = r.toFixed(1), d = (2 * r).toFixed(1); frames++;
    el.style.clipPath = r < .5 ? 'none' : `path(evenodd,"M0 0H${w + 40}V${h + 200}H0zM${(x - r).toFixed(1)} ${y.toFixed(1)}a${q} ${q} 0 1 0 ${d} 0a${q} ${q} 0 1 0 -${d} 0z")`;
  };
  const show = on => { el.hidden = !on; document.body.classList.toggle('irised', on); };
  function run(to, ms, ease, then, lead = 0) {
    cancelAnimationFrame(frame); const from = r; let t0 = performance.now(); paint(); show(true);
    const step = () => { const now = performance.now();   /* the frame's own time can run well behind the press */
      if (lead-- > 0) { t0 = now; frame = requestAnimationFrame(step); return; } const t = Math.min(1, Math.max(0, (now - t0) / ms)); r = from + (to - from) * ease(t); paint(); if (t < 1) frame = requestAnimationFrame(step); else then(); };
    frame = requestAnimationFrame(step);
  }
  /* Closes around a point, or carries on if it's closing already. */
  function close(px, py) {
    if (shut) return shut.done; if (doing !== 'opening') { x = px; y = py; r = reach(); }
    let ok; const done = new Promise(f => ok = f); shut = { done, ok }; doing = 'closing';
    run(0, SHUT * Math.max(.3, r / reach()), t => t ** 1.4, () => { doing = 'shut'; ok(true); }); return done;
  }
  function open(ms = OPEN, middle = true) {
    shut?.ok(false); shut = null; doing = 'opening'; if (middle) { const [w, h] = size(); x = w / 2; y = h * .42; r = 0; }
    run(reach(), ms, t => 1 - (1 - t) ** 2, () => { doing = ''; show(false); }, middle ? 2 : 0);   /* two frames for the new page to be drawn behind the black */
  }
  const clear = () => { cancelAnimationFrame(frame); shut?.ok(false); shut = press = null; doing = ''; show(false); };

  /* Shut, change the page, and open again. A second change on the way only changes which page is behind it. */
  let turning = false;
  async function turn(swap, px, py) {
    press = null; clearTimeout(wait); if (turning) return; turning = true;
    try { await Promise.race([close(px, py), new Promise(f => setTimeout(f, 900))]); } finally { turning = false; try { swap(); } finally { open(); } }
  }

  /* ---------- the press ---------- */
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, here = () => decodeURIComponent(location.hash.slice(1)) || 'home';
  /* What was pressed, if letting go there would change the page. */
  const LINKS = 'a[href^="#"],[data-lucky],[data-both],[data-put],[data-say],[data-surprise],#find>button,#view canvas';
  function way(e) {
    if (!e.isPrimary || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null;
    const a = e.target.closest?.(LINKS); if (!a || a.disabled || a.dataset.step) return null;   /* the lift has its own way out */
    if (a.matches('canvas')) return typeof HOTEL !== 'undefined' && HOTEL.film?.(e) ? a : null;   /* the posters on the lobby's walls */
    if (a.href && (decodeURIComponent(a.getAttribute('href').slice(1)) || 'home') === here()) return null;
    return self.DETAILS?.first(a, e.pointerType) ? null : a;   /* the first touch on a film only tells you about it */
  }
  const letGo = () => { if (!press) return; press = null; clearTimeout(wait); if (!turning) open(BACK, false); };
  const off = e => !press.a.contains(document.elementFromPoint(e.clientX, e.clientY));
  let scrolled = -1e4;
  addEventListener('pointerdown', e => {
    if (press) letGo(); if (turning || calm() || self.STEP?.on) return;
    const finger = e.pointerType === 'touch'; if (finger && performance.now() - scrolled < 80) return;   /* this touch only stops the page rolling */
    const a = way(e); if (!a) return; press = { a, finger, id: e.pointerId, x: e.clientX, y: e.clientY }; close(e.clientX, e.clientY);
  }, true);
  /* A mouse can slip a long way and still click, so it only counts as let go once it's off the link. */
  addEventListener('pointermove', e => {
    if (!press || e.pointerId !== press.id || press.up) return;
    if (press.finger || press.a.matches('canvas') ? Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12 : off(e)) letGo();
  }, { capture: true, passive: true });
  addEventListener('pointerup', e => {
    if (!press || e.pointerId !== press.id) return; if (off(e)) return letGo();
    press.up = true; wait = setTimeout(letGo, 250);   /* the page should be turning by now */
  }, true);
  /* Without this, a slip of the mouse picks the link up and drags it about, and the click is lost. */
  addEventListener('dragstart', e => { if (e.target.closest?.(LINKS)) e.preventDefault(); }, true);
  for (const ev of ['pointercancel', 'contextmenu']) addEventListener(ev, letGo, true);
  addEventListener('blur', e => { if (e.target === self) letGo(); });   /* the window's own. Every press takes the focus off something on the page, and that isn't a reason to stop */
  addEventListener('scroll', () => { scrolled = performance.now(); if (press?.finger && !press.up) letGo(); }, { capture: true, passive: true }); document.addEventListener('visibilitychange', letGo);
  return { turn, clear, get r() { return doing ? Math.round(r) : -1; }, get doing() { return doing; }, get frames() { return frames; } };
})();
