/* The wishlist: films to see some day. My evening is the other thing, a plan for tonight.
   It starts as one list, and people can make more. A film is on one list at a time, so a heart is simply on or off.
   Everything is kept in the visitor's own browser, under "argent-wishlists". Nothing is sent anywhere. */
const WISH = (() => {
const KEY = 'argent-wishlists', $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const count = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`, blank = () => ({ on: '1', lists: [{ id: '1', name: 'Wishlist', films: [] }] });
Object.assign(RAIL, { wishlist: ['cupid', 'dressing', 'ballgown'] });

/* ---------- keeping it ---------- */
let held = blank(), stuck = false;   /* stuck: this browser won't let the site save, so the list lasts until the page is closed */
function read() {
  if (stuck) return held;
  try {
    const d = JSON.parse(localStorage.getItem(KEY)), lists = (Array.isArray(d?.lists) ? d.lists : []).filter(l => l && Array.isArray(l.films)).map(l => ({ id: String(l.id), name: String(l.name || 'Wishlist').slice(0, 40), films: [...new Set(l.films.map(String))] }));
    if (!lists.length) return blank();
    return { on: lists.some(l => l.id === d.on) ? d.on : lists[0].id, lists };
  } catch { return blank(); }
}
/* Read again just before each change, so two open tabs don't undo each other. */
function change(f) { held = read(); f(held); try { localStorage.setItem(KEY, JSON.stringify(held)); stuck = false; } catch { stuck = true; } show(); }
const open = () => held.lists.find(l => l.id === held.on), home = id => held.lists.find(l => l.films.includes(id)), many = () => held.lists.length > 1;
const seen = l => l.films.map(id => FILM[id]).filter(Boolean), total = () => held.lists.reduce((t, l) => t + seen(l).length, 0);
const put = (id, to, at = 0) => change(h => { for (const l of h.lists) l.films = l.films.filter(x => x !== id); (h.lists.find(l => l.id === to) || h.lists[0]).films.splice(at, 0, id); });
const drop = id => change(h => { for (const l of h.lists) l.films = l.films.filter(x => x !== id); });

/* ---------- the hearts ---------- */
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C6 15.6 3 12.6 3 8.9 3 6.1 5.1 4 7.7 4c1.7 0 3.3.9 4.3 2.5C13 4.9 14.6 4 16.3 4 18.9 4 21 6.1 21 8.9c0 3.7-3 6.7-9 11.6z"/></svg>';
const says = (f, on) => on ? `Take ${f.title} off your wishlist` : `Add ${f.title} to your wishlist`;
/* A film's card, with its heart beside the link rather than inside it. */
const pin = (f, card, kind = '') => { const on = !!home(f.id); return `<span class="pinned ${kind}">${card}<button type="button" class="pin-heart" data-wish="${f.id}" aria-pressed="${on}" aria-label="Wishlist: ${esc(f.title)}" title="${esc(says(f, on))}">${heart}</button></span>`; };
const button = f => { const on = !!home(f.id); return `<button type="button" class="btn line wish" data-wish="${f.id}" aria-pressed="${on}">${heart}<span>${on ? 'On my wishlist' : 'Add to my wishlist'}</span></button>`; };
function show() {
  const n = total(), c = $('#wishes'); if (c) c.textContent = n ? `(${n})` : '';
  $$('[data-wish]').forEach(b => { const f = FILM[b.dataset.wish], on = !!home(f.id); b.setAttribute('aria-pressed', on); if (b.classList.contains('wish')) $('span', b).textContent = on ? 'On my wishlist' : 'Add to my wishlist'; else b.title = says(f, on); });
}

/* ---------- a word at the foot of the screen ---------- */
const note = document.createElement('div'); note.id = 'wishnote'; note.hidden = true; note.innerHTML = '<p role="status"></p><div></div>'; document.body.append(note);
let timer, undo;
const hush = () => { clearTimeout(timer); timer = setTimeout(() => { if (note.matches(':hover') || note.contains(document.activeElement)) hush(); else note.hidden = true; }, 7000); };
function tell(words, extra = '', back) { undo = back; note.hidden = false; $('p', note).innerHTML = words; $('div', note).innerHTML = extra + (back ? '<button type="button" data-wl="undo">Undo</button>' : ''); hush(); }
const mover = (id, label) => `<select data-move="${id}" aria-label="${esc(label)}">${held.lists.map(l => `<option value="${esc(l.id)}" ${l.films.includes(id) ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>`;
function added(f) {
  const where = stuck ? `<b>${esc(f.title)}</b> is on your wishlist until you close this page. Your browser won't let the site save it.` : many() ? `<b>${esc(f.title)}</b> is on “${esc(home(f.id).name)}”.` : `<b>${esc(f.title)}</b> is on your wishlist, saved on this device.`;
  tell(where, (many() ? mover(f.id, `Move ${f.title} to another list`) : '') + (here() ? '' : '<a href="#wishlist">See it</a>'));
}
function takeOff(id) {
  const f = FILM[id], l = home(id), at = l.films.indexOf(id), to = l.id; drop(id);
  tell(`<b>${esc(f.title)}</b> is off ${many() ? `“${esc(l.name)}”` : 'your wishlist'}.`, '', () => { put(id, to, at); redraw(); });
}

/* ---------- its page ---------- */
let kit, main, naming = '';   /* naming: 'new' or 'rename' while someone types a name */
const here = () => !!$('#wl'), redraw = focus => { if (!here()) return; paint(); if (focus) ($(focus) || $('h1', main)).focus(); };
const lasts = f => `${Math.floor(f.mins / 60)} h ${String(f.mins % 60).padStart(2, '0')} min`;
function paint() {
  const l = open(), films = seen(l), form = naming && `<form class="wl-name" id="wlname"><label for="wlword">${naming === 'new' ? 'What is the new list for?' : 'New name for this list'}</label><div class="row"><input id="wlword" maxlength="40" required autocomplete="off" value="${naming === 'new' ? '' : esc(l.name)}" placeholder="With the kids"><button class="btn">${naming === 'new' ? 'Make the list' : 'Save the name'}</button><button type="button" class="btn line" data-wl="cancel">Cancel</button></div></form>`;
  main.innerHTML = `<section class="band" id="wl"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">${many() ? 'Wishlists' : 'Wishlist'}</h1>
<p class="lede" style="margin-top:8px">Films you'd like to see some day. When you're ready to watch one, add it to <a href="#evening">My evening</a>, which plans the night for you.</p>
<p class="wl-kept">${stuck ? 'Your browser won\'t let this site save anything, so this list will be gone when you close the page.' : 'Saved only in this browser, on this device. It won\'t show on your other devices, and clearing your browsing data deletes it. Safari may delete it too if you don\'t come back for a week.'}</p>
${many() ? `<div class="chips wl-tabs" role="group" aria-label="Your lists">${held.lists.map(x => `<button type="button" class="chip" data-list="${esc(x.id)}" aria-pressed="${x === l}">${esc(x.name)} <small>${seen(x).length}</small></button>`).join('')}</div><p class="sub">New films go on the list that's open here, which is “${esc(l.name)}”.</p>` : ''}
${form || `<div class="row wl-tools"><button type="button" class="btn line" data-wl="new">Make another list</button>${many() ? '<button type="button" class="btn line" data-wl="rename">Rename this list</button><button type="button" class="btn line" data-wl="delete">Delete this list</button>' : ''}${films.length ? '<button type="button" class="btn line" data-wl="copy">Copy as text</button>' : ''}</div>`}
${films.length ? `<ul class="wl">${films.map(f => `<li><a class="pic" href="#film-${f.id}" tabindex="-1" aria-hidden="true">${art(f)}</a><div><h2><a href="#film-${f.id}">${esc(f.title)}</a></h2><p class="when">${f.year}, ${lasts(f)}</p><p>${esc(f.text)}</p><div class="row">${kit.add(f)}<button type="button" class="off" data-off="${f.id}" aria-label="Take ${esc(f.title)} off this list">Take off</button>${many() ? `<label class="wl-move">List ${mover(f.id, `List for ${f.title}`)}</label>` : ''}</div></div></li>`).join('')}</ul>` : `<div class="wl-none">${heart}<div><h2>${many() ? 'Nothing on this list yet' : 'Nothing on it yet'}</h2><p>Press the heart on any film and it will be waiting here.</p><div class="row"><a class="btn" href="#rooms">Choose a floor</a><a class="btn line" href="#films">See every film</a></div></div></div>`}</div></section>`;
}
function page(into, k) { main = into; kit = k; held = read(); naming = ''; note.hidden = true; paint(); }

/* ---------- presses ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.wish) { const f = FILM[d.wish]; held = read(); if (home(f.id)) takeOff(f.id); else { put(f.id, held.on); added(f); } }
  else if (d.off) { const next = b.closest('li').nextElementSibling || b.closest('li').previousElementSibling, id = next && $('[data-off]', next).dataset.off; held = read(); if (home(d.off)) takeOff(d.off); redraw(id ? `[data-off="${id}"]` : 'h1'); }
  else if (d.list) { change(h => { h.on = d.list; }); naming = ''; redraw(`[data-list="${d.list}"]`); }
  else if (d.wl === 'new' || d.wl === 'rename') { naming = d.wl; redraw('#wlword'); $('#wlword').select(); }
  else if (d.wl === 'cancel') { const was = naming; naming = ''; redraw(`[data-wl="${was}"]`); }
  else if (d.wl === 'delete') {
    const was = JSON.parse(JSON.stringify(held = read())), l = open(); if (!many()) return redraw();
    change(h => { h.lists = h.lists.filter(x => x.id !== l.id); h.on = h.lists[0].id; }); redraw('.wl-tools button');
    tell(`“${esc(l.name)}” is deleted${seen(l).length ? `, with ${count(seen(l).length, 'film')}` : ''}.`, '', () => { change(h => { const at = was.lists.findIndex(x => x.id === l.id), taken = new Set(h.lists.flatMap(x => x.films)); h.lists.splice(at, 0, { ...l, films: l.films.filter(x => !taken.has(x)) }); h.on = l.id; }); redraw('h1'); });
  }
  else if (d.wl === 'copy') { const l = open(), t = [l.name, ...seen(l).map(f => `${f.title} (${f.year}), ${lasts(f)}`)].join('\n'); (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => tell('Copied. Paste it wherever you like.'), () => tell('Your browser would not allow copying here.')); }
  else if (d.wl === 'undo') { note.hidden = true; undo?.(); undo = null; }
});
document.addEventListener('change', e => {
  const id = e.target.dataset?.move; if (!id) return; const to = e.target.value, inNote = note.contains(e.target); put(id, to);
  if (inNote) { added(FILM[id]); $('select', note)?.focus(); redraw(); } else { tell(`<b>${esc(FILM[id].title)}</b> is on “${esc(home(id).name)}” now.`); redraw('h1'); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'wlname') return; e.preventDefault(); const name = $('#wlword').value.trim(); if (!name) return $('#wlword').focus(); const made = naming === 'new'; naming = '';
  change(h => { if (made) { const id = Date.now().toString(36); h.lists.push({ id, name, films: [] }); h.on = id; } else h.lists.find(l => l.id === h.on).name = name; });
  redraw(made ? `[data-list="${held.on}"]` : '[data-wl="rename"]');
});
/* Another tab changed the list. Leave the page alone while someone is typing a name. */
addEventListener('storage', e => { if (e.key !== KEY && e.key !== null) return; held = read(); show(); if (!naming) redraw(); });

held = read(); show();
return { pin, button, page, get size() { return total(); } };
})();
