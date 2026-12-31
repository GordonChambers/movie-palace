/* Plays a film's trailer by itself, silently, on the screen at the top of its page.
   YouTube's rules shape this: nothing is ever drawn over the player, its own controls stay, it is never
   smaller than 200 by 200, and it only starts by itself while more than half of it is in view.
   YouTube only plays inside pages that have a web address, so when this site is opened as a file, or
   somewhere that doesn't allow YouTube, the button becomes a plain link to YouTube. */
const REEL = (() => {
  const watchURL = v => `https://www.youtube.com/watch?v=${v}`;
  const keep = { get: k => { try { return localStorage.getItem('argent-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('argent-' + k, v); } catch {} } };
  let barred = location.protocol === 'file:', api, off = keep.get('trailers') === 'off', now = null;
  const good = {};                                         /* the video that turned out to work, per film */

  /* A page that refuses YouTube says so here. */
  document.addEventListener('securitypolicyviolation', e => { if (/youtube/.test(e.blockedURI)) bar(); });
  function bar() { barred = true; now?.(); }
  const ready = () => api ||= new Promise((ok, no) => {
    if (barred) return no();
    if (window.YT?.Player) return ok();
    const before = window.onYouTubeIframeAPIReady, s = document.createElement('script');
    window.onYouTubeIframeAPIReady = () => { before?.(); ok(); };
    s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { bar(); no(); };
    document.head.append(s); setTimeout(() => { if (!window.YT?.Player) { api = null; no(); } }, 12000);
  });

  function show(f, hero) {
    const box = hero.querySelector('.trailer'), btn = hero.querySelector('[data-reel]'), link = hero.querySelector('[data-watch]');
    let p, on = false, gone = false, none = false, loud = false, seen = false, turn = 0;
    const quiet = () => calm() || navigator.connection?.saveData;
    const label = () => {
      const can = !barred && !none;
      btn.hidden = !can || quiet(); btn.textContent = off ? 'Play trailers by themselves again' : 'Stop trailers playing by themselves';
      link.textContent = can ? on && loud ? 'Back to the start of the trailer' : 'Watch the trailer with sound' : 'Watch the trailer on YouTube';
    };
    const clear = () => { turn++; try { p?.destroy(); } catch {} p = null; on = false; box.replaceChildren(); hero.classList.remove('screened'); };
    const fail = () => { none = true; loud = false; clear(); label(); };
    /* By itself it plays only while it's in view. Once someone has asked for sound, it's theirs to stop. */
    const go = () => { if (!p?.playVideo || loud) return; seen && !document.hidden ? p.playVideo() : p.pauseVideo(); };

    /* Try each of the film's videos in turn until one plays. */
    function start() {
      const mine = ++turn, list = [...new Set([good[f.id], ...TRAILERS[f.id]].filter(Boolean))]; let i = 0;
      on = true; hero.classList.add('screened');
      const next = () => {
        if (gone || mine !== turn) return; try { p?.destroy(); } catch {} p = null;
        if (i >= list.length || barred) return fail();
        const id = list[i++], spot = document.createElement('div'); box.replaceChildren(spot);
        const q = p = new YT.Player(spot, {
          host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%',
          playerVars: { playsinline: 1, rel: 0, controls: 1, origin: location.origin },
          events: {
            onReady: () => { if (p !== q) return; if (loud) { q.unMute(); q.playVideo(); } else { q.mute(); go(); } },
            onError: e => { if (p !== q) return; e.data === 153 ? bar() : next(); },
            onStateChange: e => { if (e.data === 1) good[f.id] = id; },
          },
        });
        const frame = q.getIframe?.(); if (frame) frame.title = `Trailer for ${f.title}, from YouTube`;
      };
      ready().then(next, () => { if (!gone && mine === turn) fail(); });
    }

    btn.onclick = () => { off = !off; keep.set('trailers', off ? 'off' : 'on'); if (off) { loud = false; clear(); } else if (!on) start(); label(); };
    link.onclick = e => {
      if (barred || none || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); loud = true;
      if (!on) start(); else if (p?.unMute) { p.unMute(); p.seekTo(0, true); p.playVideo(); }
      label(); box.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    };
    const io = new IntersectionObserver(l => { seen = l.at(-1).intersectionRatio > .5; go(); }, { threshold: [0, .51, .75] }); io.observe(box);
    document.addEventListener('visibilitychange', go);
    now = fail;
    if (!barred && !off && !quiet()) start();
    label();
    return () => { gone = true; now = null; clear(); io.disconnect(); document.removeEventListener('visibilitychange', go); };
  }
  const html = f => `<a class="btn line" data-watch href="${watchURL(TRAILERS[f.id][0])}" target="_blank" rel="noopener">Watch the trailer on YouTube</a>`;
  /* Has YouTube's player ready before a film's page opens (see js/ahead.js), under the same conditions as playing one. */
  const warm = () => { if (barred || off || api || calm() || navigator.connection?.saveData) return; ready().catch(() => {}); const l = document.createElement('link'); l.rel = 'preconnect'; l.href = 'https://www.youtube-nocookie.com'; document.head.append(l); };
  return { html, show, warm };
})();
