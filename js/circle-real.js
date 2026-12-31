/* Test only: writes down what each real press does to the circle. */
(() => {
  const out = document.getElementById('log'), name = t => t === window ? 'window' : t === document ? 'page' : (t.tagName || '?').toLowerCase() + (t.id ? '#' + t.id : '');
  let line, t0, on = false;
  const add = s => { if (line) line.textContent += s; }, since = () => Math.round(performance.now() - t0);
  addEventListener('pointerdown', e => {
    line = document.createElement('div'); out.append(line); while (out.children.length > 9) out.firstChild.remove(); t0 = performance.now(); on = true; line.textContent = `${e.pointerType} down on ${name(e.target)}, focus on ${name(document.activeElement)}:`;
    let was = ''; const watch = () => { const d = IRIS.doing || 'away'; if (d !== was) { was = d; add(` ${d}@${since()}`); } if (since() < 2500) setTimeout(watch, 4); }; watch();
  }, true);
  for (const ev of ['blur', 'dragstart', 'pointercancel', 'pointerup', 'click', 'scroll', 'contextmenu']) addEventListener(ev, e => { if (on && since() < 2500 && !(ev === 'scroll' && since() > 300)) add(` [${ev} ${name(e.target)}@${since()}]`); }, true);
  addEventListener('hashchange', () => add(` [page@${since()}]`), true); addEventListener('error', e => add(' ERROR ' + e.message));
})();
