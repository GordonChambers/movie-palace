{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], main = $('#main');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('argent-' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('argent-' + k, JSON.stringify(v)); } catch {} };
let sel = load('marquee', { mood: 'exuberant', night: 'date' }), prog = load('programme', []).filter(id => FILM[id]), query = load('query', ''), start = load('start', '19:30'), stopGame, sort = 'fit';
for (const k in sel) if (!TERM[k + '-' + sel[k]]) delete sel[k];
const n = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`, hm = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
const names = f => f.look.includes('bw') ? 'black and white' : 'colour';

/* ---------- pieces ---------- */
const card = (f, extra = '') => WISH.pin(f, `<a class="card" href="#film-${f.id}">${art(f)}<span class="cap"><b>${esc(f.title)}</b>${f.year}${extra}</span></a>`);
const reel = l => `<div class="reel">${l.map(f => card(f)).join('')}</div>`;
const tcard = t => poster({ id: 't-' + t.key, n: t.key.length * 31 + t.name.length, title: t.name, top: FACETS[t.facet].name, foot: n(t.films.length, 'film'), comp: t.comp, emblem: t.emblem, face: t.face, pal: t.pal });
const chip = (t, c = '') => `<a class="chip" href="#${t.key}">${esc(t.name)}${c}</a>`;
/* Links to the film's own pages on IMDb and Rotten Tomatoes. Links only, in plain words: neither lets others show its scores or logo freely. */
const elsewhere = f => {
  const [imdb, rt] = ELSEWHERE[f.id] || [], to = (url, site) => `<a class="btn line" href="${url}" target="_blank" rel="noopener" aria-label="${esc(f.title)} on ${site}">${site}</a>`;
  return imdb || rt ? `<div class="row else"><span>Scores and reviews</span>${imdb ? to(`https://www.imdb.com/title/${imdb}/`, 'IMDb') : ''}${rt ? to(`https://www.rottentomatoes.com/m/${rt}`, 'Rotten Tomatoes') : ''}</div>` : '';
};
const addBtn = f => `<button class="btn ${prog.includes(f.id) ? 'line' : ''}" data-add="${f.id}">${prog.includes(f.id) ? 'In my evening' : 'Add to my evening'}</button>`;
const look = v => { const [bg, ink, soft, acc, on] = v.c, s = document.body.style; s.setProperty('--bg', bg); s.setProperty('--ink', ink); s.setProperty('--soft', soft); s.setProperty('--acc', acc); s.setProperty('--on', on); s.setProperty('--face', `"${v.face}"`); const L = lum(bg); document.body.className = (L > .4 ? 'day ' : '') + (v.id === 'gilt' ? 'gilt' : v.id ? 'f-' + v.id : ''); };
const PALACE = { c: ['#0a0807', '#fbf0d2', '#1e150c', '#e8c06a', '#1b1206'], face: 'Limelight', id: 'gilt' };   /* black and gold, to go with the lobby */

/* Any poster palette can become a page: check contrast and fall back until the words read clearly. */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lum = h => { const [r, g, b] = rgb(h).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round((v * (1 - t) + rgb(b)[i] * t) * 255).toString(16).padStart(2, '0')).join('');
function dress(p, face, id) {
  let bg = p[0], ink = con(p[2], bg) >= con(p[4], bg) ? p[2] : p[4]; const dark = ink === p[2];
  for (let i = 0; i < 12 && con(ink, bg) < 7; i++) bg = mix(bg, dark ? p[4] : p[2], .16);
  let soft = mix(bg, dark ? p[1] : p[2], .3); for (let i = 0; i < 8 && con(ink, soft) < 5.4; i++) soft = mix(soft, bg, .3);
  let acc = p[3]; for (let i = 0; i < 10 && Math.min(con(acc, bg), con(acc, soft)) < 3.1; i++) acc = mix(acc, ink, .16);
  const on = con(p[4], acc) > con(p[2], acc) ? mix(p[4], '#000000', .35) : mix(p[2], '#ffffff', .5);
  return { c: [bg, ink, soft, acc, on], face, id };
}
/* Everyone who made a film. A name that turns up on more than one film here is a button that finds the others. */
function people(f) {
  const c = CREDITS[f.id], one = x => { const k = BY_NAME[plain(x)]?.size || 0; return k > 1 ? `<button class="name" data-say="${esc(x)}"><span>${esc(x)}</span> <small>${k} films here</small></button>` : `<span class="name">${esc(x)}</span>`; };
  const row = (h, l) => l.length ? `<div><dt>${h}</dt><dd>${l.map(one).join('')}</dd></div>` : '', many = (w, l) => w + (l.length > 1 ? 's' : ''), d = directors(f);
  return `<dl class="crew"><div class="cast"><dt>Cast</dt><dd>${c.cast.map(one).join('')}</dd></div>${row(many('Director', d), d)}${row(many('Producer', c.producers), c.producers)}${row(many('Writer', c.writers), c.writers)}${c.from ? `<div><dt>Based on</dt><dd><span class="name">${esc(c.from[0].toUpperCase() + c.from.slice(1))}</span></dd></div>` : ''}${row('Music', c.music)}${row('Camera', c.camera)}${row('Editing', c.editing)}</dl>`;
}
/* What a game has caught. */
function catcher(box) { return (f, line) => { box.innerHTML = f ? `<div class="got pop"><a href="#film-${f.id}" tabindex="-1" aria-hidden="true">${art(f)}</a><div><p>${esc(line)}</p><h3>${esc(f.title)}</h3><p>${f.year}. ${esc(f.text)}</p><div class="row"><a class="btn" href="#film-${f.id}">See the film</a>${addBtn(f)}${WISH.button(f)}</div></div></div>` : `<p class="lede pop">${esc(line)}</p>`; }; }

/* ---------- the marquee ---------- */
const SLOTS = ['mood', 'story', 'place', 'made', 'night'];
/* The tray of words. */
let picking, back;
function openPick(k) {
  picking = k; back = document.activeElement; const have = sel[k];
  $('#pickh').textContent = FACETS[k].ask;
  $('#picks').innerHTML = `<button class="chip" data-v="" aria-pressed="${!have}">${esc(FACETS[k].any[0].toUpperCase() + FACETS[k].any.slice(1))}</button>` + (k === 'room' ? ROOMS.map(r => TERM['room-' + r.id]) : TERMS.filter(t => t.facet === k)).map(t => { const c = matches(sel, k).filter(f => f[k].includes(t.id)).length; return `<button class="chip" data-v="${t.id}" aria-pressed="${have === t.id}" ${c ? '' : 'disabled'}>${esc(t.name)} <small>${c}</small></button>`; }).join('');
  $('#pick').showModal(); $('#picks [aria-pressed=true]')?.focus();
}
$('#pickx').onclick = () => $('#pick').close();
$('#pick').onclick = e => {
  if (e.target.id === 'pick') return $('#pick').close();
  const b = e.target.closest('[data-v]'); if (!b) return;
  if (b.dataset.v) sel[picking] = b.dataset.v; else delete sel[picking];
  save('marquee', sel); $('#pick').close();
  if (at() === 'home' || !$('h1', main)) { LOBBY.fill(sel); $(`[data-pick="${picking}"]`)?.focus({ preventScroll: true }); } else if (at() === 'films') { draw(); $(`[data-pick="${picking}"]`)?.focus(); }
};

const BILLS = [
  ['Con artists in love', 'Nobody in either film is using their real name.', 'trouble-in-paradise', 'the-lady-eve'],
  ['The same day, twice', 'Two people wake up to yesterday. So will you.', 'groundhog-day', 'palm-springs'],
  ['Letters to the wrong person', 'One will warm you up. The other is waiting outside.', 'the-shop-around-the-corner', 'letter-from-an-unknown-woman'],
  ['Big wheels, red desert', 'A lavender bus, then a war rig. Bring water.', 'priscilla', 'fury-road'],
  ['Maids with a plan', 'Two households that should have checked references.', 'the-handmaiden', 'parasite'],
  ['The train is the hero', 'Mind the gap between 1926 and 1938.', 'the-general', 'the-lady-vanishes'],
];
const bill = ([t, s, a, b]) => `<li class="bill"><a href="#film-${a}" aria-label="${esc(FILM[a].title)}">${art(FILM[a])}</a><a href="#film-${b}" aria-label="${esc(FILM[b].title)}">${art(FILM[b])}</a><div><h3>${t}</h3><p>${s}</p><button data-bill="${a},${b}">Add both</button></div></li>`;

/* ---------- pages ---------- */
const V = {
  home() {
    look({ ...PALACE, id: 'lobby' }); main.innerHTML = ''; main.hidden = true; LOBBY.show(sel, fresh); fresh = false;
  },
  rooms() {
    look(PALACE); main.innerHTML = `<section class="tower band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">Twelve floors</h1><p class="lede" style="margin-top:8px">Each floor is a different kind of film, with its own look and its own game. Choose one to go in.</p><div class="block"></div></div></section>`;
    const b = LOBBY.building($('.block', main), 'a'); stopGame = b.stop; document.fonts.ready.then(b.size);
  },
  moods() {
    look(PALACE); const wall = k => `<div class="grid">${TERMS.filter(t => t.facet === k).map(t => `<a class="card" href="#${t.key}">${tcard(t)}<span class="cap">${esc(t.line)}</span><span class="vh">${esc(t.name)}, ${t.films.length} films</span></a>`).join('')}</div>`;
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">How do you want to feel?</h1><p class="lede" style="margin-top:8px">Pick a mood and see the films that will get you there.</p>${wall('mood')}
<h2 style="margin-top:1.8em">Or what sort of night is it?</h2>${wall('night')}<p style="margin-top:34px"><a class="btn line" href="#directory">Stories, looks and every other word</a></p></div></section>`;
  },
  eras() { stopGame = ERAS.show(main, { look, dress, card, art, count: n, lucky: l => go('film-' + pickOne(l).id) }); },
  room(id) {
    const r = ROOM[id]; look({ c: r.c, face: r.face, id }); const g = GAMES[id], rest = r.films.filter(f => !r.shelves.some(s => s[2](f)));
    const sib = ROOMS.filter(x => x.id !== id && x.id !== r.opp).map(x => [x, r.films.filter(f => f.room.includes(x.id)).length]).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const moods = tally(r.films, 'mood').slice(0, 7), stories = tally(r.films, 'story').slice(0, 7);
    main.innerHTML = `<div class="stage live">${scene(id, 1)}</div>
<section class="band hello"><div class="in"><p class="kind">${r.kind}</p><h1 tabindex="-1">${r.name}</h1><p class="lede">${r.line}</p></div></section>
<section class="band toy"><div class="in"><h2>${g.title}</h2><p class="sub">${g.how}</p><div class="play"><div id="game"></div><div class="catch" id="catch" aria-live="polite"><p class="lede">Your film will turn up here.</p></div></div></div></section>
<section class="band"><div class="in">${r.shelves.map(s => `<div class="shelf"><h2>${s[0]}</h2><p class="sub">${s[1]}</p>${reel(r.films.filter(s[2]))}</div>`).join('')}${rest.length ? `<div class="shelf"><h2>Also in the room</h2>${reel(rest)}</div>` : ''}</div></section>
<section class="band toy"><div class="in"><h2>What the regulars look for</h2><ul class="guide">${r.guide.map(x => `<li><h3>${x[0]}</h3><p>${x[1]}</p></li>`).join('')}</ul></div></section>
<section class="band"><div class="in"><h2>Often found in here</h2><div class="chips" style="margin-top:20px">${[...moods, ...stories].map(([t, c]) => chip(t, ` <small>${c}</small>`)).join('')}</div>
<h2 style="margin-top:1.6em">Through the wall</h2><div class="halls">${sib.map(([x, c]) => hall(x, `${n(c, 'film')} belong${c === 1 ? 's' : ''} to both rooms.`)).join('')}${hall(ROOM[r.opp], 'If you\'ve had quite enough of this.')}</div></div></section>`;
    const el = $('#game'), c = $('#catch'); g.run(el, r.films, catcher(c)); stopGame = () => el.stop?.();
  },
  term(key) {
    const t = TERM[key]; look(dress(t.pal, t.face, Object.keys(FACE).find(k => FACE[k] === t.face))); const F = FACETS[t.facet], best = [...t.films].sort((a, b) => b.mood.length + b.look.length - a.mood.length - a.look.length);
    const with_ = FK.filter(k => k !== t.facet && k !== 'room' && k !== 'made').flatMap(k => tally(t.films, k).slice(0, 3)).filter(([x, c]) => c > 1).map(([x, c]) => [x, c, c / t.films.length / (x.films.length / FILMS.length)]).sort((a, b) => b[2] - a[2]).slice(0, 9);
    const others = TERMS.filter(x => x.facet === t.facet && x !== t), ac = t.facet === 'mood' && TERM['mood-' + ACROSS[t.id]], byRoom = tally(t.films, 'room').slice(0, 3);
    main.innerHTML = `<section class="band word p-${t.comp}"><div class="in"><div><p class="kind">${F.name}</p><h1 tabindex="-1">${esc(t.name)}</h1><p class="lede">${esc(t.line)}</p><div class="row"><button class="btn" data-lucky="${key}">Choose one for me</button>${t.facet === 'made' || t.facet === 'when' ? `<a class="btn line" href="#eras" data-era="${key}">See it on the big screen</a>` : ''}${SLOTS.includes(t.facet) && t.facet !== 'made' ? `<button class="btn line" data-put="${key}">Take it to the lobby</button>` : ''}</div></div>${tcard(t)}</div></section>
<section class="band toy" style="border-top:0"><div class="in"><h2>${n(t.films.length, 'film')}</h2>${t.films.length > 5 ? sorter() : ''}<div class="grid" id="grid">${sorted(best).map(f => card(f)).join('')}</div></div></section>
<section class="band"><div class="in">${with_.length ? `<h2>Goes well with</h2><p class="sub">Words that turn up beside this one more often than you'd expect.</p><div class="chips" style="margin-top:20px">${with_.map(([x, c]) => `<button class="chip" data-both="${key} ${x.key}">${esc(x.name)} <small>${c}</small></button>`).join('')}</div>` : ''}
${ac ? `<h2 style="margin-top:1.6em">Had enough? Cross the hall</h2><div class="three"><a class="way" href="#${ac.key}">${tcard(ac)}<div><h3>${ac.name}</h3><p>${ac.line}</p></div></a></div>` : ''}
<h2 style="margin-top:1.6em">The rooms it haunts</h2><div class="halls">${byRoom.map(([x, c]) => hall(x.room, `${n(c, 'film')} from this page.`)).join('')}</div>
<h2 style="margin-top:1.6em">${F.name === 'Mood' ? 'Other moods' : 'More ' + F.plural.toLowerCase()}</h2><div class="chips" style="margin-top:20px">${others.map(x => chip(x)).join('')}</div></div></section>`;
    resort(best);
  },
  film(id) {
    const f = FILM[id], face = FACE[f.room[0]]; look(dress(palOf(f), face, f.room[0])); const near = like(f).slice(0, 6), ways = waysOut(f);
    const g = (k, h) => `<div><h3>${h}</h3><div class="chips">${f[k].map(x => chip(TERM[k + '-' + x])).join('')}</div></div>`;
    main.innerHTML = `<section class="band word film p-${f.comp}" id="hero"><div class="in"><div class="head"><p class="kind"><a href="#room-${f.room[0]}">${ROOM[f.room[0]].name}</a></p><h1 tabindex="-1">${esc(f.title)}</h1><p class="facts">${f.year}. Directed by ${esc(f.director)}. ${hm(f.mins)}, ${names(f)}. ${esc(f.country)}.</p></div><figure>${art(f, true)}${credit(f)}</figure><div class="trailer"></div><div class="body"><p class="lede">${esc(f.text)}</p><p class="tale">${esc(SYNOPSES[f.id])}</p><div class="row">${addBtn(f)}${WISH.button(f)}${REEL.html(f)}</div>${elsewhere(f)}<button class="quiet" data-reel type="button" hidden></button></div></div></section>
<section class="band made"><div class="in"><h2>Who made it</h2>${people(f)}<p class="sub" style="margin-top:22px">Set in ${esc(f.setting.replace(/^(A|An|The) /, m => m.toLowerCase()))}. Credits as listed on <a href="https://en.wikipedia.org/wiki/${f.wiki}" target="_blank" rel="noopener">Wikipedia</a>.</p></div></section>
<section class="band toy" style="border-top:0"><div class="in"><h2>What it's made of</h2><p class="sub">Tap any of these to find more films with the same thing in them.</p><div class="genes">${g('mood', 'Mood')}${g('story', 'Story')}${g('look', 'Look and sound')}${g('night', 'Good for')}<div><h3>Where and when</h3><div class="chips">${chip(TERM['place-' + f.place[0]])}${chip(TERM['when-' + f.when[0]])}${chip(TERM['made-' + f.made[0]], ' <small>made</small>')}</div></div>${g('room', 'Rooms')}${keywords(f).length ? `<div><h3>Keywords</h3><div class="chips">${keywords(f).map(k => `<button class="chip" data-say="${esc(k)}">${esc(k[0].toUpperCase() + k.slice(1))}</button>`).join('')}</div></div>` : ''}</div></div></section>
<section class="band"><div class="in"><h2>Closest relatives</h2><p class="sub">Matched on what they have in common, not on who else watched them.</p><div class="like">${near.map(x => WISH.pin(x.g, `<a class="card" href="#film-${x.g.id}">${art(x.g)}<span class="cap"><b>${esc(x.g.title)}</b>${x.g.year}<small>Shares ${x.why.filter(t => t.facet !== 'room').slice(0, 3).map(t => t.name.toLowerCase()).join(', ')}</small></span></a>`)).join('')}</div>
<h2 style="margin-top:1.6em">Three ways out of here</h2><p class="sub">Each keeps one thing about this film and changes another.</p><div class="three">${ways.map(w => WISH.pin(w.g, `<a class="way" href="#film-${w.g.id}">${art(w.g)}<div><p>${w.title}</p><h3>${esc(w.g.title)}</h3><p>${esc(w.say)}</p></div></a>`, 'wayside')).join('')}</div></div></section>`;
    stopGame = REEL.show(f, $('#hero'));
  },
  films() {
    look(PALACE); const used = FK.filter(k => sel[k]), l = matches(sel);
    const loosen = used.length > 1 && l.length < 8 ? used.map(k => [k, matches(sel, k).length - l.length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3) : [];
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">${used.length ? n(l.length, 'film') : 'Every film in the building'}</h1><p class="sub">${used.length ? 'Change a word, or add another. Each count shows how many films you\'d be left with.' : `All ${FILMS.length}, from ${Math.min(...FILMS.map(f => f.year))} to ${Math.max(...FILMS.map(f => f.year))}. Choose a word to narrow them down.`}</p>
<div class="chips" style="margin-top:20px">${FK.map(k => `<button class="chip" data-pick="${k}" aria-haspopup="dialog" aria-pressed="${!!sel[k]}">${FACETS[k].name}${sel[k] ? ': ' + esc(TERM[k + '-' + sel[k]].name) : ''}</button>`).join('')}${used.length ? '<button class="chip" data-wipe>Clear all</button>' : ''}</div>
${loosen.length ? `<div class="heard"><h3>Want a few more?</h3><div class="chips" style="margin-top:10px">${loosen.map(([k, c]) => `<button class="chip" data-drop="${k}">Drop ${esc(TERM[k + '-' + sel[k]].name.toLowerCase())} <small>${c} more</small></button>`).join('')}</div></div>` : ''}
${sorter()}<div class="grid many" id="grid">${sorted(l).map(f => card(f)).join('')}</div></div></section>`;
    resort(l);
  },
  directory() {
    look(PALACE);
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">The directory</h1><p class="lede">${TERMS.length} ways in, and every one has its own page.</p><div class="chips" style="margin-top:20px">${FK.filter(k => k !== 'room').map(k => `<button class="chip" data-jump="d-${k}">${FACETS[k].plural}</button>`).join('')}</div>
${FK.filter(k => k !== 'room').map(k => `<section class="facet" id="d-${k}" tabindex="-1"><h2>${FACETS[k].plural}</h2><div class="grid">${TERMS.filter(t => t.facet === k).map(t => `<a class="card" href="#${t.key}">${tcard(t)}<span class="vh">${esc(t.name)}, ${t.films.length} films</span></a>`).join('')}</div></section>`).join('')}</div></section>`;
  },
  map() {
    look({ c: ['#fbe8c0', '#3e160c', '#fff6dd', '#a3301f', '#fff2d6'], face: 'Cinzel Decorative' });
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(34px,5.6vw,70px)">Where in the world?</h1><p class="lede" style="margin-top:8px">Pick a pin and follow the red line. The number is how many films are set there.</p><div id="atlas" style="margin-top:22px"></div><div class="row" style="margin-top:16px"><button class="btn" id="fly">Fly me somewhere</button></div><div id="there" aria-live="polite" style="margin-top:26px"><p class="lede">You're starting from Australia, naturally.</p></div></div></section>`;
    let cur; const a = atlas($('#atlas'), FILMS, k => { cur = k; const t = TERM['place-' + k]; $('#there').innerHTML = `<h2>${esc(t.name)}</h2><p class="sub">${esc(t.line)} <a href="#${t.key}">See its page</a></p><div style="margin-top:16px">${reel(t.films)}</div>`; });
    stopGame = () => $('#atlas')?.stop?.(); const ks = Object.keys(PINS); $('#fly').onclick = () => a.go(pickOne(ks.filter(k => k !== cur)));
  },
  search() {
    look(PALACE); $('#q').value = query; const r = seek(query), word = g => g.keys.map(k => `<a class="chip" href="#${k}">${esc(TERM[k].name)}</a>`).join('');
    const ex = ['funny heist, not violent', 'black and white in Paris', 'sad love story under 100 minutes', 'creepy 1960s', 'road trip with the kids', 'Humphrey Bogart', 'films with a train', 'Billy Wilder', 'Australian comedy', 'detective in the rain', 'something like Casablanca', 'a thriller on a train'];
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(34px,5.6vw,70px)">${query ? `“${esc(query)}”` : 'Describe a film'}</h1>
${r.heard.length || r.refused.length || r.need?.length ? `<div class="heard"><h3>What I took that to mean</h3><div class="chips" style="margin-top:10px">${r.heard.map(word).join('')}${r.need.map(x => `<span class="chip">${esc(x.label)}</span>`).join('')}${r.refused.map(g => `<span class="chip">Not ${esc(g.word)}</span>`).join('')}</div>${r.lost.length ? `<p style="margin-top:10px">I don't know ${r.lost.map(w => `“${esc(w)}”`).join(' or ')} yet.</p>` : ''}</div>` : ''}
<p class="lede" style="margin-top:20px" id="found">${query ? r.hits.length ? r.as ? `${n(r.hits.length, 'film')} for “${esc(r.as)}”.` : `${n(r.hits.length, 'film')} fit${r.hits.length === 1 ? 's' : ''}.` : r.near.length ? 'Nothing fits all of that, but these come close.' : 'Nothing in the building fits that. There are only ${FILMS.length} films here so far.' : 'Try an actor, a director, a title, a keyword like “train”, or a whole sentence.'}</p>
<div class="grid">${r.hits.slice(0, 60).map(f => { const w = because(f, r.as || query); return card(f, w && `<small class="why">${esc(w)}</small>`); }).join('')}</div>
${r.near.length ? `${r.hits.length ? '<h2 style="margin-top:1.6em">Close, but missing something</h2>' : ''}<div class="grid">${r.near.map(f => card(f)).join('')}</div>` : ''}
<h2 style="margin-top:1.6em">Try saying</h2><div class="chips" style="margin-top:18px">${ex.map(x => `<button class="chip" data-say="${esc(x)}">${esc(x)}</button>`).join('')}</div></div></section>`;
  },
  evening() {
    look(PALACE); const l = prog.map(id => FILM[id]); let t = (([h, m]) => h * 60 + +m)(start.split(':')); const clock = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }, t0 = t;
    const rows = l.map((f, i) => { const s = t; t += f.mins; const row = `<li>${art(f)}<div><time>${clock(s)}</time><br><b><a href="#film-${f.id}">${esc(f.title)}</a></b><br>${f.year}, ${hm(f.mins)}</div><span class="mini"><button data-mv="${i},-1" aria-label="Move ${esc(f.title)} earlier" ${i ? '' : 'disabled'}>↑</button><button data-mv="${i},1" aria-label="Move ${esc(f.title)} later" ${i < l.length - 1 ? '' : 'disabled'}>↓</button><button data-add="${f.id}" aria-label="Remove ${esc(f.title)}">✕</button></span></li>`; if (i < l.length - 1) t += 15; return row + (i < l.length - 1 ? '<li class="gap">A 15 minute break</li>' : ''); }).join('');
    main.innerHTML = `<section class="band"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">My evening</h1><p class="lede" style="margin-top:8px">${l.length ? 'Your films in order, with a start time for each and when you\'ll finish.' : 'Plan a film night. Press “Add to my evening” on any film, and this page works out the start times, the breaks and when you\'ll finish. Or start with one of these pairs.'} Films for another day go on your <a href="#wishlist">wishlist</a>.</p>
${l.length ? `<div class="prog"><div class="bookl"><h2 style="text-align:center;margin-bottom:12px">The Argent presents</h2><ol>${rows}</ol><p style="text-align:center;margin-top:16px"><b>Finished by ${clock(t)}</b><br>${hm(t - t0)} altogether</p></div><div><h3>Start time</h3><p style="margin:6px 0 10px"><label for="start">First film starts at</label></p><input type="time" id="start" value="${start}"><div class="row" style="margin-top:20px"><button class="btn" id="copy">Copy the plan</button><button class="btn line" id="empty">Clear it</button></div><p id="copied" aria-live="polite" style="margin-top:10px"></p></div></div>` : ''}
<h2 style="margin-top:1.6em">${l.length ? 'Or change your mind entirely' : 'Two films that go well together'}</h2><ul class="bills">${BILLS.map(bill).join('')}</ul></div></section>`;
    if (!l.length) return;
    $('#start').onchange = e => { if (e.target.value) { start = e.target.value; save('start', start); draw(); $('#start').focus(); } };
    $('#empty').onclick = () => { prog = []; keep(); draw(); $('h1').focus(); };
    $('#copy').onclick = () => { let m = t0; const txt = ['Tonight at The Argent', ...l.map(f => { const s = `${clock(m)}  ${f.title} (${f.year}), ${hm(f.mins)}`; m += f.mins + 15; return s; }), `Finished by ${clock(t)}`].join('\n'); navigator.clipboard.writeText(txt).then(() => $('#copied').textContent = 'Copied.', () => $('#copied').textContent = 'Your browser would not allow copying here.'); };
  },
  wishlist() { look(PALACE); WISH.page(main, { add: addBtn }); },
  about() {
    look(PALACE); main.innerHTML = `<section class="band about"><div class="in"><h1 tabindex="-1" style="font-size:clamp(38px,6vw,76px)">How it was sorted</h1><p class="lede" style="margin-top:12px">Most film sites ask what genre you want. This one asks what you feel like, what should happen, and where you'd like to go.</p>
<h2>What's checked</h2><p>For each of the ${FILMS.length} films, the year, director, cast, crew, country, running time and setting were read on its Wikipedia page on 30 December 2026. Some films exist in several cuts, so running times can differ from your copy.</p>
<h2>What's opinion</h2><p>Moods, stories, looks, occasions and rooms are this site's own judgement, and so is every description. Two follow from the facts: “In bed by ten” is 95 minutes or less, and “Make an evening of it” is 150 or more.</p>
<h2>How films are matched</h2><p>Two films are related by the words they share. Rare words count for more than common ones, so sharing “a long con” means more than sharing “witty”. Nobody's viewing is tracked. Your wishlist and your evening are kept in your own browser.</p>
<h2>The pictures</h2><p>The rooms and the painted posters were drawn for this site. ${POSTER_COUNT} films show their original poster from Wikimedia Commons, which lists it as public domain. That is mostly under US law, so it may still be in copyright elsewhere. The other films show the picture YouTube gives for one of their trailers, sent straight from YouTube, set into a painted poster. Those pictures belong to whoever made or posted the trailer. Each film's page links to where its picture came from. The map outline is from Natural Earth, which is in the public domain. The hotel is drawn with three.js, which is free to use under the MIT licence.</p>
<h2 id="privacy">Trailers and privacy</h2><p>Trailers come from YouTube, in YouTube's own player, and belong to whoever put them there. One plays silently on a film's page until you ask for sound, and you can turn that off on any film's page. When a trailer or a trailer's picture loads, YouTube learns that your device asked for it, so <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube's terms</a> and <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google's privacy policy</a> apply. The lettering comes from Google Fonts.</p><p style="margin-top:12px">This site has no accounts, no adverts and no tracking of its own. Your wishlists, your evening and your choices are saved only in your own browser, on the device you're using. They're never sent to this site, and clearing your browsing data removes them.</p>
<h2>Where the idea comes from</h2><p>Jinni, a film search site that closed to the public in 2015, let people search by mood, plot, style and setting. This is a new site with its own words, look and code, and isn't connected to it.</p></div></section>`;
  },
};
const tally = (l, k) => { const m = {}; for (const f of l) for (const x of f[k]) m[x] = (m[x] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([x, c]) => [TERM[k + '-' + x], c]); };
const hall = (r, s) => `<a class="hall" href="#room-${r.id}">${scene(r.id)}<span><b>${r.name}</b>${s}</span></a>`;
const sorter = () => `<div class="tools"><label for="sort">Order</label><select id="sort">${[['fit', 'As shelved'], ['old', 'Oldest first'], ['new', 'Newest first'], ['short', 'Shortest first'], ['az', 'A to Z']].map(([v, t]) => `<option value="${v}" ${sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
const bare = t => t.replace(/^(The|A) /, '');
const sorted = l => sort === 'fit' ? l : [...l].sort({ old: (a, b) => a.year - b.year, new: (a, b) => b.year - a.year, short: (a, b) => a.mins - b.mins, az: (a, b) => bare(a.title).localeCompare(bare(b.title)) }[sort]);
const resort = l => { const s = $('#sort'); if (s) s.onchange = () => { sort = s.value; $('#grid').innerHTML = sorted(l).map(f => card(f, sort === 'short' ? `, ${f.mins} min` : '')).join(''); }; };
const keep = () => { save('programme', prog); $('#count').textContent = prog.length ? `(${prog.length})` : ''; };

/* ---------- moving between pages ---------- */
const at = () => { const h = decodeURIComponent(location.hash.slice(1)) || 'home'; return h === 'programme' ? 'evening' : h; };   /* its old name */
let fresh = false;   /* true when The Argent itself was pressed: come in at the lobby, not on the floor you left */
const UNDER = { room: 'rooms', mood: 'moods', night: 'moods', made: 'eras', when: 'eras', place: 'map', story: 'directory', look: 'directory' };
function draw() {
  stopGame?.(); stopGame = null; const h = at(), [a, ...b] = h.split('-'), id = b.join('-'), home = !(a === 'film' && FILM[id] || a === 'room' && ROOM[id] || FACETS[a] && TERM[h] || V[h] && !['home', 'film', 'room', 'term'].includes(h));
  if (!home) { LOBBY.hide(); main.hidden = false; } hints();
  if (a === 'film' && FILM[id]) V.film(id); else if (a === 'room' && ROOM[id]) V.room(id); else if (FACETS[a] && TERM[h]) V.term(h); else if (V[h] && !['film', 'room', 'term'].includes(h)) V[h](); else V.home();
  $$('.bar nav a').forEach(x => ['#' + h, '#' + UNDER[a]].includes(x.getAttribute('href')) ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
  watch();
  if (home) return LOBBY.dress();
  STICK.page(a, a === 'film' ? FILM[id]?.room[0] : a === 'room' && ROOM[id] ? id : TERM[h] && tally(TERM[h].films, 'room')[0][0].id);
}
let first = true, px = innerWidth / 2, py = innerHeight / 2;
addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }, true);
function turnPage() {
  const swap = () => { draw(); scrollTo(0, 0); if (!first) (main.hidden ? $('#hotel h1') : $('h1', main) || main).focus({ preventScroll: true }); first = false; };
  if (first || !document.startViewTransition || calm() || self.STEP?.on) return swap();
  const s = document.documentElement.style; s.setProperty('--ix', px + 'px'); s.setProperty('--iy', py + 'px');
  try { const v = document.startViewTransition(swap); v.ready.catch(() => {}); v.finished.catch(() => {}); } catch { swap(); }
}
function go(h) { if (at() === h) turnPage(); else location.hash = h; }
addEventListener('hashchange', turnPage);
/* Clicks that aren't links. */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pick) openPick(d.pick);
  else if (d.clear !== undefined) { sel = {}; save('marquee', sel); LOBBY.fill(sel); $('#hotel [data-pick]').focus({ preventScroll: true }); }
  else if (d.add) { const f = FILM[d.add]; prog = prog.includes(f.id) ? prog.filter(x => x !== f.id) : [...prog, f.id]; keep(); if (at() === 'evening') { draw(); $('h1').focus(); } else $$(`[data-add="${f.id}"]`).forEach(x => { const had = document.activeElement === x; x.insertAdjacentHTML('afterend', addBtn(f)); const nx = x.nextElementSibling; x.remove(); if (had) nx.focus(); }); }
  else if (d.bill) { prog = d.bill.split(','); keep(); go('evening'); }
  else if (d.mv) { const [i, k] = d.mv.split(',').map(Number);[prog[i], prog[i + k]] = [prog[i + k], prog[i]]; keep(); draw(); ($(`[data-mv="${i + k},${k}"]:not(:disabled)`) || $(`[data-mv="${i + k},${-k}"]`))?.focus(); }
  else if (d.lucky) go('film-' + pickOne(TERM[d.lucky].films).id);
  else if (d.put) { const t = TERM[d.put]; sel = { [t.facet]: t.id }; save('marquee', sel); go('home'); }
  else if (d.both) { sel = {}; for (const k of d.both.split(' ')) sel[TERM[k].facet] = TERM[k].id; save('marquee', sel); go('films'); }
  else if (d.wipe !== undefined) { sel = {}; save('marquee', sel); draw(); $('h1').focus(); }
  else if (d.drop) { delete sel[d.drop]; save('marquee', sel); draw(); $('h1').focus(); }
  else if (d.jump) { const s = $('#' + d.jump); s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); }
  else if (d.say) { query = d.say; save('query', query); $('#q').value = query; hints(); go('search'); }
});
/* The Argent always goes back to the lobby: from another page, from a floor, from the moon, or from further down the page. */
$('.brand').onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; if (at() === 'home' && main.hidden) { e.preventDefault(); LOBBY.goHome(); } else fresh = true; };
document.addEventListener('click', e => { const a = e.target.closest('[data-era]'); if (a) ERAS.open(a.dataset.era); });
/* Searching. Films turn up as you type, and in the lobby the floors light up too. Find, or Enter, opens the full page. */
const box = $('#find'), tips = $('#hints');
if (innerWidth < 600) $('#q').placeholder = 'Film or actor';
const hints = l => { tips.hidden = !l; tips.innerHTML = l || ''; if (!l) LOBBY.glow(null); };
$('#q').oninput = e => {
  const q = e.target.value.trim(); if (q.length < 2) return hints(); const r = seek(q), g = guess(q), l = r.hits.length ? r.hits : r.near, group = (h, x) => x ? `<h3>${h}</h3>${x}` : '';
  const who = g.people.slice(0, 3).map(p => `<button type="button" class="word" data-say="${esc(p.name)}"><b>${esc(p.name)}</b><small>${n(p.films.size, 'film')}</small></button>`).join('');
  const heard = r.as ? [] : r.heard.flatMap(x => x.keys).map(k => KEYWORDS.find(w => w.key === k)), words = [...new Set([...g.words, ...heard])].slice(0, who ? 2 : 4).map(w => w.key ? `<a class="word" href="#${w.key}"><b>${esc(w.name)}</b><small>${n(w.films.length, 'film')}</small></a>` : `<button type="button" class="word" data-say="${esc(w.name)}"><b>${esc(w.name[0].toUpperCase() + w.name.slice(1))}</b><small>${n(w.films.length, 'film')}</small></button>`).join('');
  hints(`${group('People', who)}${group('Keywords', words)}${l.length ? `${group(r.hits.length ? 'Films' : 'Nothing fits all of that. These come close', l.slice(0, 5).map(f => `<a href="#film-${f.id}">${poster(f)}<span><b>${esc(f.title)}</b>${f.year}. ${esc(because(f, r.as || q) || 'Directed by ' + f.director)}</span></a>`).join(''))}<a class="all" href="#search">${l.length > 5 ? `See all ${l.length}` : 'Open the search page'}</a>` : who || words ? '' : '<p>Nothing here fits that yet.</p>'}`); LOBBY.glow(r.hits.length ? r.hits : null);
};
$('#q').onfocus = e => e.target.value.trim() && $('#q').oninput(e);
box.onkeydown = e => { const l = [$('#q'), ...$$('a,button', tips)], i = l.indexOf(document.activeElement); if (e.key === 'Escape') { $('#q').focus(); hints(); } else if (!tips.hidden && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus(); } };
box.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; if (a.classList.contains('all')) { query = $('#q').value.trim(); save('query', query); if (at() === 'search') { e.preventDefault(); turnPage(); } } else $('#q').value = ''; if (at() === a.getAttribute('href').slice(1)) hints(); });
document.addEventListener('pointerdown', e => { if (!tips.hidden && !e.target.closest('#find')) hints(); });
box.onsubmit = e => { e.preventDefault(); query = $('#q').value.trim(); save('query', query); hints(); go('search'); };

const off = $('#stickman'), named = () => { off.textContent = STICK.on ? 'Give the stickman a night off' : 'Bring the stickman back'; };
off.onclick = () => { STICK.power(!STICK.on); named(); }; named();

/* Scenes move only while someone is looking: on hover, or in the middle of a touch screen. */
let eyes; const touch = matchMedia('(hover:none)').matches;
function watch() {
  eyes?.disconnect(); eyes = new IntersectionObserver(es => es.forEach(x => x.target.classList.toggle('live', x.isIntersecting)), { rootMargin: '-32% 0px -32% 0px' });
  if (touch) $$('.cell,.hall').forEach(c => eyes.observe(c));
}
if (!touch) for (const [ev, on] of [['pointerover', 1], ['pointerout', 0], ['focusin', 1], ['focusout', 0]]) document.addEventListener(ev, e => { const c = e.target.closest?.('.cell,.hall'); if (c && !(ev === 'pointerout' && c.contains(e.relatedTarget))) c.classList.toggle('live', !!on); });
document.addEventListener('pointermove', e => { if (calm()) return; const s = e.target.closest?.('.stage,.cell,.hall')?.querySelector('.scene'); if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty('--px', ((e.clientX - r.left) / r.width * -2 + 1).toFixed(3)); s.style.setProperty('--py', ((e.clientY - r.top) / r.height * -2 + 1).toFixed(3)); }, { passive: true });
/* On a phone, tilting does the same. Browsers only allow this at a site's own address, so it sleeps until then. */
addEventListener('deviceorientation', e => { if (e.gamma == null || calm()) return; const s = $('.stage .scene'); if (!s) return; const q = v => Math.max(-1, Math.min(1, v)); s.style.setProperty('--px', q(e.gamma / -28).toFixed(3)); s.style.setProperty('--py', q((45 - e.beta) / 35).toFixed(3)); });

keep();
/* Titles are measured to fit their posters, so wait for the lettering, but not for long. */
const faces = Promise.all([...new Set(Object.values(FACE))].map(f => document.fonts.load(`40px "${f}"`).catch(() => {})));
let late = false; const t = setTimeout(() => { late = true; turnPage(); }, 2500);
faces.then(() => { clearTimeout(t); if (late) { for (const k in cache) delete cache[k]; draw(); } else turnPage(); });
}
