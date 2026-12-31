/* Test only: presses links the way a mouse or a finger would and notes what the circle does. */
(() => {
  const out = document.getElementById('log'), say = s => { out.textContent += s + '\n'; }, sleep = ms => new Promise(r => setTimeout(r, ms)), at = () => location.hash;
  let errors = 0; addEventListener('error', e => { errors++; say('ERROR ' + e.message); });
  const ev = (el, type, x, y, o = {}) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: o.touch ? 'touch' : 'mouse', button: o.button || 0, clientX: x, clientY: y, ctrlKey: !!o.ctrl }));
  const go = async h => { location.hash = h; await sleep(1300); };
  const mid = el => { el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return [Math.max(5, b.left + b.width / 2), b.top + b.height / 2]; };
  async function press(name, q, how, want) {
    const el = document.querySelector(q); if (!el) return say('MISSING ' + name); const [x, y] = mid(el); await sleep(250); const h = at(), t = performance.now(), log = [], f0 = IRIS.frames, note = k => log.push(`${k} ${Math.round(performance.now() - t)}ms r${IRIS.r} f${IRIS.frames - f0}`);
    ev(el, 'pointerdown', x, y, how); await sleep(40); note('down'); await sleep(how.hold || 60); note('held');
    if (how.move) { ev(document.body, 'pointermove', 3, 300, how); } if (how.slip) ev(el, 'pointermove', x + 20, y, how); if (how.cancel) ev(el, 'pointercancel', x, y, how);
    if (how.elsewhere) ev(document.body, 'pointerup', 3, 300, how); else if (!how.cancel) { ev(el, 'pointerup', x, y, how); if (!how.move && !how.button) ev(el, 'click', x, y, how); }
    let turned = 0; for (let i = 0; i < 80 && !turned; i++) { if (at() !== h && document.querySelector('#main h1, #hotel:not([hidden]) h1') && IRIS.doing === 'opening') turned = Math.round(performance.now() - t); await sleep(10); }
    await sleep(900); const moved = at() !== h, fine = moved === want.moves && IRIS.r === -1 && !document.body.matches('.irised') && (!want.card || !document.getElementById('details').hidden);
    say(`${fine ? 'ok  ' : 'BAD '} ${name}: ${log.join(', ')}${turned ? ', new page ' + turned + 'ms' : ''}, ${moved ? 'went to ' + at() : 'stayed'}, circle ${IRIS.doing || 'away'}`);
  }
  async function all() {
    await sleep(2500); const M = {}, T = { touch: 1 }, card = '#main .like a[href^="#film-"]', nav = '.bar a[href="#moods"]';
    await go('film-laura'); await press('mouse, film', card, M, { moves: true });
    await press('mouse, menu', nav, M, { moves: true }); await go('film-laura');
    await press('mouse held a while', card, { hold: 700 }, { moves: true }); await go('film-laura');
    await press('mouse, dragged off', card, { move: 1 }, { moves: false });
    await press('mouse, slips 20 px but stays on', card, { slip: 1 }, { moves: true }); await go('film-laura');
    await press('mouse, let go elsewhere', card, { elsewhere: 1 }, { moves: false });
    await press('right button', card, { button: 2 }, { moves: false });
    await press('link to this page', '.bar a[href="#moods"]', M, { moves: true }); await press('same page again', nav, M, { moves: false }); await go('film-laura');
    await press('keyword button', '#main button[data-say]', M, { moves: true }); await go('film-laura');
    await press('finger, first touch on film', card, T, { moves: false, card: true });
    await press('finger, second touch', card, T, { moves: true }); await go('film-laura');
    await press('finger, word link', '#main .genes a[href^="#mood-"]', T, { moves: true }); await go('film-laura');
    await press('finger, starts to scroll', '#main .genes a[href^="#mood-"]', { touch: 1, cancel: 1 }, { moves: false });
    await press('finger, menu', nav, T, { moves: true });
    location.hash = 'eras'; location.hash = 'map'; await sleep(1500); say(`${document.querySelector('#atlas') ? 'ok  ' : 'BAD '} two pages at once: ${at()}`);
    history.back(); await sleep(1500); say(`${document.querySelector('#hall1') ? 'ok  ' : 'BAD '} back: ${at()}, circle ${IRIS.doing || 'away'}`);
    await press('The Argent', '.brand', M, { moves: true }); await press('The Argent, in the lobby', '.brand', M, { moves: false });
    say(`DONE, ${errors} errors, ${innerWidth} wide`);
  }
  if (/auto/.test(location.search)) all();
  /* The posters on the lobby's walls. */
  if (/wall/.test(location.search)) (async () => {
    say('lobby posters'); const still = setInterval(() => say(`waiting: ${typeof HOTEL}, ${!!document.querySelector('#view canvas')}, ${typeof HOTEL !== 'undefined' && HOTEL.busy}`), 4000); setTimeout(() => clearInterval(still), 13000);
    for (let i = 0; i < 60 && !(typeof HOTEL !== 'undefined' && document.querySelector('#view canvas') && !HOTEL.busy); i++) await sleep(250); await sleep(6000);
    const c = document.querySelector('#view canvas'), b = c.getBoundingClientRect(), hits = []; for (let y = .15; y < .9; y += .05) for (let x = .02; x < 1; x += .02) { const p = { clientX: b.left + b.width * x, clientY: b.top + b.height * y }; if (HOTEL.film(p) && document.elementFromPoint(p.clientX, p.clientY) === c) hits.push([p.clientX, p.clientY]); }
    say(`${hits.length} spots on posters, over the words: ${document.elementFromPoint(b.left+390,b.top+500)?.className}`); if (!hits.length) return; const [x, y] = hits[hits.length >> 1];
    const go = async (name, dx) => { const h = at(); ev(c, 'pointerdown', x, y); await sleep(60); const early = IRIS.doing; if (dx) ev(c, 'pointermove', x + dx, y); await sleep(40); const then = IRIS.doing; ev(c, 'pointerup', x + dx, y); await sleep(1500); say(`${name}: ${early}, then ${then}, ${at() !== h ? 'went to ' + at() : 'stayed'}, circle ${IRIS.doing || 'away'}`); };
    await go('swipe over a poster', 60); const [a, z] = [b.left + b.width / 2, b.top + b.height * .02]; say('empty wall: ' + !!HOTEL.film({ clientX: a, clientY: z })); await go('press on a poster', 0); say('DONE, ' + errors + ' errors');
  })().catch(e => say('ERROR ' + e.message));
  /* Stops the circle part way, to look at it. */
  if (/look/.test(location.search)) (async () => { await sleep(4000); const el = document.querySelector('#hero .kind a'), b = el.getBoundingClientRect(); ev(el, 'pointerdown', b.left + 40, b.top + 10); const t = setInterval(() => { if (IRIS.r < innerWidth * .4) { clearInterval(t); window.requestAnimationFrame = () => 0; } }, 1); })();
})();
