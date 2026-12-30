/* Finding films: combining words, reading a typed sentence, and explaining why two films belong together. */
const FK = ['mood', 'story', 'place', 'when', 'look', 'night', 'made', 'room'];
const matches = (sel, skip) => FILMS.filter(f => FK.every(k => k === skip || !sel[k] || f[k].includes(sel[k])));

/* Read a typed request. Returns the words understood, the ones refused ("not scary"), and films in order of fit. */
const STOP = new Set('a an and the of in on at to for with from by film films movie movies picture pictures something anything some any about that is are it its i me my want show find give really very but or like set made who where which one ones please good great best watch story stories ending endings tonight kind type sort lots thing things feel feels feeling'.split(' '));
const NAMES = TERMS.flatMap(t => [[t.name.toLowerCase(), t.key], [t.id.replace(/-/g, ' '), t.key]]).concat(Object.entries(SAY).flatMap(([k, v]) => v.split(' ').filter(Boolean).map(w => [w.replace(/-/g, ' '), k])));
const LEX = {};
for (const [w, k] of NAMES) (LEX[w] ||= new Set()).add(k);
const PHRASES = Object.keys(LEX).sort((a, b) => b.split(' ').length - a.split(' ').length || b.length - a.length);
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9&]+/g, ' ').trim();
const LEXP = PHRASES.map(p => [plain(p), LEX[p]]);
const directors = f => f.director.split(/, | and /), crew = f => { const c = CREDITS[f.id]; return [...directors(f), ...f.cast.split(', '), ...c.cast, ...c.producers, ...c.writers, ...c.music, ...c.camera, ...c.editing]; };
const BY_NAME = {};
for (const f of FILMS) for (const x of crew(f)) (BY_NAME[plain(x)] ||= new Set()).add(f);
const WORDS = Object.fromEntries(FILMS.map(f => [f.id, { t: ' ' + plain(f.title) + ' ', n: ' ' + crew(f).map(plain).join(' | ') + ' ', d: ' ' + plain(f.text + ' ' + f.setting) + ' ', s: ' ' + plain(SYNOPSES[f.id] + ' ' + CREDITS[f.id].from) + ' ' }]));
function ask(q) {
  let s = ' ' + plain(q) + ' ', need = [], heard = [], refused = [];
  const raw = s.trim();
  if (!raw) return { heard, refused, hits: [], near: [] };
  // "something like Casablanca" means its closest relatives
  const lk = / (?:like|similar to) (.+?) $/.exec(s), twin = lk && FILMS.filter(f => (WORDS[f.id].t).includes(` ${lk[1]} `)).sort((a, b) => a.title.length - b.title.length)[0];
  if (twin) return { heard, refused, need: [{ label: 'close to ' + twin.title }], lost: [], hits: like(twin).slice(0, 12).map(x => x.g), near: [] };
  const take = (re, f, label) => { s = s.replace(re, (...m) => { const t = f(...m); need.push({ label: label(...m), test: t }); return ' '; }); };
  take(/ (?:under|less than|shorter than|below|max|within) (\d+) (?:hours|hour|hrs|hr|h) /g, (_, n) => f => f.mins <= n * 60, (_, n) => `${n} hours or less`);
  take(/ (?:under|less than|shorter than|below|max|within) (\d+)(?: (?:minutes|minute|mins|min|m))? /g, (_, n) => f => f.mins <= +n, (_, n) => `${n} minutes or less`);
  take(/ (?:over|more than|longer than) (\d+) (?:minutes|minute|mins|min) /g, (_, n) => f => f.mins >= +n, (_, n) => `${n} minutes or more`);
  take(/ (?:19|20)?(\d)0s /g, (m, d) => { const y = m.trim().length > 3 ? +m.trim().slice(0, 4) : (+d < 3 ? 2000 : 1900) + d * 10; return f => Math.floor(f.year / 10) * 10 === y; }, m => 'the ' + m.trim());
  take(/ (?:before|pre) (\d{4}) /g, (_, y) => f => f.year < +y, (_, y) => 'before ' + y);
  take(/ (?:after|since|post) (\d{4}) /g, (_, y) => f => f.year >= +y, (_, y) => 'since ' + y);
  take(/ (\d{4}) /g, (_, y) => f => f.year === +y || WORDS[f.id].t.includes(` ${y} `), (_, y) => y);
  // a whole title or a name comes first
  const direct = raw.length > 1 ? FILMS.filter(f => WORDS[f.id].t.includes(` ${raw} `) || WORDS[f.id].n.includes(` ${raw} `) || (raw.length > 3 && WORDS[f.id].t.includes(' ' + raw))) : [];
  for (const t of THINGS) for (const w of t.words) {
    const m = new RegExp(`( (?:not|no|without)(?: any)?)? ${w} `).exec(s); if (!m) continue;
    s = s.replace(m[0], ' '); need.push(m[1] ? { label: 'no ' + w, test: f => !t.films.has(f.id) } : { label: w, test: f => t.films.has(f.id) });
  }
  for (const [p, keys] of LEXP) {
    if (!p || STOP.has(p)) continue;
    const at = s.indexOf(` ${p} `);
    if (at < 0) continue;
    const no = / (?:not|no|without|isnt|never|nothing)(?: too| very| so| at all)?$/.exec(s.slice(0, at));
    const ks = [...keys];
    (no ? refused : heard).push({ word: p, keys: ks });
    s = (no ? s.slice(0, no.index) : s.slice(0, at)) + ' ' + s.slice(at + p.length + 1);
    s = s.replace(/ +/g, ' ');
  }
  const left = s.trim().split(' ').filter(w => w && !STOP.has(w) && !/^(not|no|without|too|very|so)$/.test(w));
  const total = heard.length + need.length + left.length;
  const score = f => {
    if (refused.some(g => g.keys.some(k => TERM[k].films.includes(f)))) return -1;
    let n = 0;
    for (const g of heard) if (g.keys.some(k => TERM[k].films.includes(f))) n += 1; else if (WORDS[f.id].t.includes(` ${g.word} `) || WORDS[f.id].d.includes(` ${g.word} `)) n += .9;
    for (const g of need) { if (g.test(f)) n += 1; else return -1; }
    for (const w of left) { const W = WORDS[f.id]; if (W.n.includes(` ${w} `) || W.t.includes(` ${w} `)) n += 1; else if (W.d.includes(' ' + w)) n += .95; else if (W.s.includes(` ${w} `)) n += .92; }
    return n;
  };
  const all = FILMS.map(f => [f, score(f)]).filter(x => x[1] > 0 && !direct.includes(x[0])).sort((a, b) => b[1] - a[1] || a[0].n - b[0].n);
  const full = all.filter(x => x[1] >= total - .5).map(x => x[0]);
  const near = all.filter(x => x[1] < total - .5 && x[1] >= total / 2).slice(0, 12).map(x => x[0]);
  if (!heard.length && !need.length && !left.length && refused.length) full.push(...FILMS.filter(f => score(f) === 0));
  const lost = left.filter(w => !FILMS.some(f => (WORDS[f.id].n + WORDS[f.id].t).includes(` ${w} `) || WORDS[f.id].d.includes(' ' + w) || WORDS[f.id].s.includes(` ${w} `)));
  return { heard, refused, need, lost, hits: [...direct, ...full], near };
}

/* Likeness: shared words, rarer ones counting for more. */
const WEIGHT = { mood: 1, story: 1.35, look: .8, room: .9, when: .45, place: .5, night: .3 };
function shared(a, b) {
  const out = [];
  for (const k in WEIGHT) for (const x of a[k]) if (b[k].includes(x)) { const t = TERM[k + '-' + x]; if (k === 'place' && x === 'usa') continue; out.push([t, WEIGHT[k] * Math.log(FILMS.length / t.films.length)]); }
  return out.sort((p, q) => q[1] - p[1]);
}
const like = f => FILMS.filter(g => g !== f).map(g => { const s = shared(f, g); return { g, why: s.map(x => x[0]), n: s.reduce((t, x) => t + x[1], 0) }; }).sort((a, b) => b.n - a.n);
/* Three ways out of any film, each keeping one thing and changing another. */
function waysOut(f) {
  const used = new Set([f]), pick = (score, title, say) => {
    const c = FILMS.filter(g => !used.has(g)).map(g => [g, score(g)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0];
    if (!c) return null; used.add(c[0]); return { g: c[0], title, say: say(c[0]) };
  };
  const both = (k, g) => f[k].filter(x => g[k].includes(x)), nm = (k, x) => TERM[k + '-' + x].name.toLowerCase();
  return [
    pick(g => both('story', g).length && !both('mood', g).length ? both('story', g).length * 2 + (g.room[0] !== f.room[0] ? 2 : 0) : 0, 'Same story, another mood', g => `Also about ${TERM['story-' + both('story', g)[0]].sign}, but ${nm('mood', g.mood[0])}.`),
    pick(g => both('mood', g).length >= Math.min(2, f.mood.length) ? both('mood', g).length * 14 + Math.abs(g.year - f.year) / 2 : 0, 'Same mood, another age', g => `${both('mood', g).map((x, i) => i ? nm('mood', x) : TERM['mood-' + x].name).join(' and ')} too, made ${Math.abs(g.year - f.year)} years ${g.year > f.year ? 'later' : 'earlier'}.`),
    pick(g => (f.place[0] === g.place[0] ? 3 : 0) + (f.when[0] === g.when[0] ? 2 : 0) + (f.place[0] === g.place[0] && !both('room', g).length ? 3 : 0) - (f.place[0] !== g.place[0] ? 1.5 : 0), 'Down the hall', g => f.place[0] === g.place[0] ? `Same corner of the world, different room: ${ROOM[g.room[0]].name.toLowerCase().replace('the ', '')}.` : `Another story from ${TERM['when-' + f.when[0]].sign}.`),
  ].filter(Boolean);
}
