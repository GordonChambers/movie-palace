/* Loads what someone is likely to open next, so it's there when they open it.
   - Links on screen: the first pictures of the page behind each one, a few at a time, once this page is settled.
   - A link someone points at, tabs to or presses: all of that page's pictures.
   - From any page but the front one: the 3D hotel, so the lobby opens without a wait.
   Trailers are never loaded early: each one starts loading when its film's page opens.
   With data saver on, nothing is loaded early. On a slow connection, only what someone points at.
   Pictures are held in this page's memory and nowhere else, because YouTube doesn't let its pictures be kept. */
(() => {
  const net = navigator.connection, lean = matchMedia('(prefers-reduced-data:reduce)'), LINK = 'a[href^="#"]', PIC = '.real>img,.still img';
  const saving = () => net?.saveData || lean.matches, slow = () => /2g|3g/.test(net?.effectiveType || '') || crawl();
  /* Some browsers don't say how fast the connection is, so time how quickly this site's own files came. */
  let crawled; const crawl = () => {
    if (net?.effectiveType || !ready) return false; if (crawled !== undefined) return crawled;
    const l = performance.getEntriesByType('resource').filter(r => r.initiatorType === 'script' && r.transferSize > 3000); if (!l.length) return crawled = false;
    return crawled = l.reduce((t, r) => t + r.transferSize, 0) / (Math.max(...l.map(r => r.responseEnd)) - Math.min(...l.map(r => r.startTime))) < 110;   /* bytes a millisecond, near enough KB a second */
  };

  /* ---------- pictures ---------- */
  const held = new Map(), line = []; let ready = false, going = 0, asked = 0, spent = 0;
  const LIMIT = net?.type === 'cellular' || matchMedia('(hover:none)').matches ? 1000 : 2000;   /* KB loaded on a guess in one visit. A poster is about 100, a trailer's picture 12 */
  const srcOf = f => realPoster(f)?.src || (stills && still(f) ? stillSrc(still(f)) : '');
  /* rank 0: a guess. 1: behind a link someone is pointing at, which goes ahead of every guess. 2: the first thing they'd see there. */
  function hold(src, rank = 0) {
    if (!src || held.has(src)) return false; const i = new Image(); held.set(src, i); i.decoding = 'async'; i.fetchPriority = rank > 1 ? 'high' : rank ? 'auto' : 'low';
    going++; if (rank) asked++; i.onload = i.onerror = () => { going--; if (rank) asked--; next(); }; i.src = src; return true;
  }
  const next = () => { while (ready && !asked && going < 4 && line.length && spent < LIMIT) { const f = line.shift(), src = srcOf(f); if (hold(src)) spent += realPoster(f) ? 100 : 12; } };
  /* Whatever has been shown once is held as well, so going back is just as quick. */
  document.addEventListener('load', e => { const i = e.target; if (i.matches?.(PIC) && i.naturalWidth > 120) hold(i.getAttribute('src')); }, true);
  /* A picture that's already here goes straight up with the page, with no painted poster first and no fade. */
  const straightUp = root => root.querySelectorAll('.real>img:not(.here),.still:not(.here) img').forEach(i => {
    const p = held.get(i.getAttribute('src')); if (!p?.complete || p.naturalWidth <= 120) return;
    i.loading = 'eager'; if (i.closest('#hero')) i.decoding = 'sync'; (i.closest('.still') || i).classList.add('now'); settle(i, p);
  });

  /* ---------- what's behind a link ---------- */
  const key = a => a.getAttribute('href').slice(1);
  function behind(h) {
    const [a, ...b] = h.split('-'), id = b.join('-');
    if (a === 'film') return FILM[id] ? [FILM[id], ...like(FILM[id]).slice(0, 6).map(x => x.g), ...waysOut(FILM[id]).filter(Boolean).map(x => x.g)] : [];
    if (a === 'room') {
      const r = ROOM[id]; if (!r) return []; const rows = r.shelves.map(s => r.films.filter(s[2]));   /* the top two shelves side by side, as they come into view */
      return [...new Set([...[0, 1, 2, 3, 4, 5].flatMap(i => rows.slice(0, 2).map(l => l[i])), ...rows.flat(), ...r.films])].filter(Boolean).slice(0, 12);
    }
    if (TERM[h]) return [...TERM[h].films].sort((x, y) => y.mood.length + y.look.length - x.mood.length - x.look.length).slice(0, 12);
    return h === 'films' ? FILMS.slice(0, 12) : [];
  }
  const inSight = h => h.startsWith('film-') ? [FILM[h.slice(5)]].filter(Boolean) : behind(h).slice(0, 4);

  /* ---------- the 3D hotel ---------- */
  let packed = false; function hotel() {
    if (packed || saving() || LOBBY.opened) return; packed = true;
    for (const src of LOBBY.kit) { const l = document.createElement('link'); if (l.relList.supports?.('prefetch')) { l.rel = 'prefetch'; l.as = 'script'; l.href = src; document.head.append(l); } else fetch(src, { priority: 'low' }).then(r => r.blob()).catch(() => {}); }
  }

  /* ---------- pointing at a link ---------- */
  const point = a => {
    if (saving()) return; const h = key(a); if (!h || h === 'home') return hotel();
    const l = behind(h); (slow() ? l.slice(0, 1) : l).forEach((f, i) => hold(srcOf(f), i ? 1 : 2));
  };
  let over, wait; const linkOf = e => e.target.closest?.(LINK);
  document.addEventListener('pointerover', e => { const a = linkOf(e); if (a === over) return; over = a; clearTimeout(wait); if (a && e.pointerType !== 'touch') wait = setTimeout(point, 60, a); }, { passive: true });
  for (const ev of ['pointerdown', 'focusin']) document.addEventListener(ev, e => { const a = linkOf(e); if (a) point(a); }, { passive: true });

  /* ---------- links on screen ---------- */
  const eyes = new IntersectionObserver(l => {
    if (saving() || slow()) return; const fresh = l.filter(x => x.isIntersecting).flatMap(x => { eyes.unobserve(x.target); return inSight(key(x.target)); });
    if (fresh.length) { line.unshift(...new Set(fresh)); line.length = Math.min(line.length, 60); next(); }
  }, { rootMargin: '0px 0px 50% 0px' });
  const look = root => {
    straightUp(root); if (!ready) return; root.querySelectorAll(LINK).forEach(a => eyes.observe(a));
    /* A film's page is short on pictures, so have the ones further down ready too. */
    if (root.querySelector?.('#hero') && !saving() && !slow()) { root.querySelectorAll('.like a,.three a').forEach(a => line.push(...inSight(key(a)))); next(); }
  };
  new MutationObserver(l => new Set(l.filter(m => m.addedNodes.length).map(m => m.target)).forEach(look)).observe(document.body, { childList: true, subtree: true });

  /* Nothing is loaded early until the page someone came for has finished. */
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 400);
  const begin = () => idle(() => { ready = true; look(document); if (!slow()) setTimeout(() => idle(hotel), 1200); });
  const settled = () => { const h = document.querySelector('#hotel'); h.hidden || h.matches('.ready') ? begin() : setTimeout(settled, 250); };
  document.readyState === 'complete' ? settled() : addEventListener('load', settled);
})();
