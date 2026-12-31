// The parts of the film writer. No packages needed: Node 20 or newer runs it as it stands.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SITE = path.dirname(HERE);
export const ADDRESS = { wiki: 'https://en.wikipedia.org/w/api.php', data: 'https://www.wikidata.org/w/api.php', router: 'https://openrouter.ai/api/v1' };
const CONTACT = JSON.parse(fs.readFileSync(path.join(HERE, 'models.json'), 'utf8')).contact;
const AGENT = `FilmEntryDrafter/1.0 (${CONTACT || 'small personal film site; reads one page at a time'})`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l.join('');
const words = s => s.trim().split(/\s+/).filter(Boolean).length;
export class Stop extends Error {}      // ends the whole run
export class Skip extends Error {}      // ends one film

/* ---------- The site as it stands: its films, its labels, its drawings ---------- */
export function readSite(extraRow = '') {
  const pen = { measureText: s => ({ width: s.length * 10 }) };
  const box = vm.createContext({ document: { createElement: () => ({ getContext: () => pen }) } });
  for (const name of ['films', 'emblems', 'posters', 'free-posters', 'taxonomy', 'credits', 'synopses', 'elsewhere']) {
    let code = fs.readFileSync(path.join(SITE, 'js', name + '.js'), 'utf8');
    if (name === 'films' && extraRow) code = code.replace('const ROWS = String.raw`\n', () => 'const ROWS = String.raw`\n' + extraRow + '\n');
    vm.runInContext(code, box, { filename: name + '.js' });
  }
  const s = vm.runInContext('({ FILMS, FILM, TERMS, ROOMS, SYNOPSES, ELSEWHERE, CREDIT_ROWS, THINGS, PAIRS, emblems: Object.keys(EMB), backdrops: Object.keys(COMPS) })', box);
  // The sci-fi room's game keeps every film's place on its chart: far from home across, dread down.
  const chart = fs.readFileSync(path.join(SITE, 'js', 'games.js'), 'utf8').match(/const at = (\{[^}]*\});/);
  if (!chart) throw new Error("js/games.js has changed: the sci-fi chart isn't where the film writer looks for it");
  s.chart = vm.runInContext(`(${chart[1]})`, box);
  const facet = (f, not = []) => s.TERMS.filter(t => t.facet === f && !not.includes(t.id)).map(t => ({ id: t.id, name: t.name, line: t.line }));
  s.labels = {
    rooms: s.ROOMS.map(r => ({ id: r.id, name: r.name, line: r.kind })),
    moods: facet('mood'), stories: facet('story'),
    looks: facet('look', ['bw']),                       // black and white comes from the facts
    occasions: facet('night', ['early', 'long']),       // so do the short and the long ones
    when: facet('when'), place: facet('place'),
    keywords: s.THINGS.map(t => ({ id: t.words[0], name: t.words.slice(0, 4).join(', '), line: '' })),
  };
  return s;
}

/* ---------- Asking the web, politely ---------- */
async function ask(url, options = {}, { tries = 4, wait = 180000, what = 'the page' } = {}) {
  let last;
  for (let n = 0; n < tries; n++) {
    let res;
    try { res = await fetch(url, { ...options, signal: AbortSignal.timeout(wait) }); }
    catch (e) {
      last = new Skip(`${what} didn't answer (${e.name === 'TimeoutError' ? 'took too long' : e.cause?.code || e.message})`);
      if (options.method === 'POST') throw last;        // a model may already have been paid for, so never ask twice blindly
      if (n < tries - 1) await sleep(1500 * 2 ** n); continue;
    }
    if (res.status !== 429 && res.status < 500) return res;
    last = new Skip(`${what} was busy (${res.status})`);
    const after = Number(res.headers.get('retry-after'));
    if (n < tries - 1) { const rest = Math.min(after ? after * 1000 : 2000 * 2 ** n, 60000); console.log(`  ${what} is busy (${res.status}), waiting ${Math.round(rest / 1000)} seconds`); await sleep(rest); }
  }
  throw last;
}
async function json(base, params, what) {
  const res = await ask(base + '?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params }), { headers: { 'User-Agent': AGENT } }, { wait: 40000, tries: 3, what });
  if (!res.ok) throw new Skip(`${what} said ${res.status}`);
  return res.json();
}

/* ---------- Reading a Wikipedia page ---------- */
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…' };
const plain = h => h.replace(/<[^>]+>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n] ?? m).replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[\u200b\u200e\u2060]/g, '');
const drop = h => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<link[^>]*>/g, '')
  .replace(/<sup[^>]*class="[^"]*(?:reference|noprint|Template-Fact)[^"]*"[\s\S]*?<\/sup>/g, '')
  .replace(/<span[^>]*display:\s*none[^>]*>(?:[^<]|<span[^>]*>[^<]*<\/span>)*<\/span>/g, '');
const items = cell => plain(drop(cell).replace(/<\/li>|<br\s*\/?>|<\/div>/g, '\n')).split('\n')
  .map(s => s.replace(/\((?:see|uncredited|credited|also|adaptation|screenplay|story|dialogue|dialogues|scenario|novel|English|Japanese|original|UK|US|U\.S\.)[^)]*\)/gi, '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim().replace(/[,;]$/, ''))
  .filter(s => s && !/^\(.*\)$/.test(s) && !/^[\s:•&]*$/.test(s) && !/:$/.test(s));

export function readPage(html, title) {
  const at = html.search(/<table[^>]*class="[^"]*infobox/);
  if (at < 0) throw new Skip(`the Wikipedia page "${title}" has no film box`);
  const box = {};
  for (const m of html.matchAll(/<th[^>]*infobox-label[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*infobox-data[^>]*>([\s\S]*?)<\/td>/g)) {
    const k = plain(drop(m[1]).replace(/<br\s*\/?>/g, ' ')).replace(/\s+/g, ' ').trim().toLowerCase();
    if (k && !(k in box)) box[k] = m[2];
  }
  if (!box['directed by']) throw new Skip(`the Wikipedia page "${title}" isn't about a film`);
  const list = (...ks) => [...new Set(ks.flatMap(k => box[k] ? items(box[k]) : []))];
  const years = (plain(box['release date'] || box['release dates'] || '').match(/\b(?:18|19|20)\d\d\b/g) || []).map(Number);
  const mins = plain(drop(box['running time'] || '')).match(/(\d{2,3})\s*(?:minutes|mins?\b)/);
  const image = html.match(/infobox-image[\s\S]*?<img[^>]*src="([^"]+)"/)?.[1] || '';
  const based = list('based on').join(' ').replace(/^“|”$/g, '').trim();

  // The words of the article, cut at its headings.
  const body = drop(html);
  const cut = body.split(/<h2[^>]*>([\s\S]*?)<\/h2>/);
  const paras = h => [...h.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => plain(m[1]).replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  const lead = paras(cut[0].slice(cut[0].lastIndexOf('</table>') + 1));
  let plot = '', cast = '', extra = '';
  for (let i = 1; i < cut.length; i += 2) {
    const name = plain(cut[i]).trim();
    if (/^(plot|synopsis|premise|story|storyline|summary|plot summary|plot synopsis)$/i.test(name)) plot += paras(cut[i + 1]) + '\n';
    else if (/^(voice )?cast( and characters)?$|^characters/i.test(name)) cast = [...cut[i + 1].matchAll(/<li>([\s\S]*?)<\/li>/g)].slice(0, 12).map(m => plain(m[1]).replace(/\s+/g, ' ').trim().slice(0, 220)).join('\n');
    else if (/style|theme|cinemat|music|visual|analysis|production|interpret/i.test(name) && extra.length < 3000) extra += paras(cut[i + 1]).slice(0, 1500) + '\n';
  }
  return {
    title: title.replace(/ \([^)]*\)$/, ''),            // the box sometimes has the original-language title
    year: years.length ? Math.min(...years) : null, minutes: mins ? +mins[1] : null,
    directors: list('directed by'), countries: list('country', 'countries').map(c => /^(Weimar Republic|Nazi Germany|German Reich)$/.test(c) ? 'Germany' : c), stars: list('starring'),
    producers: list('produced by'), writers: list('written by', 'screenplay by', 'story by', 'dialogue by'), based,
    music: list('music by'), camera: list('cinematography'), editing: list('edited by'),
    image: image.replace(/\?.*/, ''), lead, plot: plot.trim(), cast, extra: extra.trim(), all: plain(body).replace(/\s+/g, ' '),
  };
}

export async function wikiPage(page) {
  const got = await json(ADDRESS.wiki, { action: 'parse', page, prop: 'text|properties', redirects: '1', disableeditsection: '1' }, 'Wikipedia');
  if (got.error) throw new Skip(`Wikipedia has no page called "${page}"`);
  const p = readPage(got.parse.text, got.parse.title);
  p.page = got.parse.title;
  p.item = got.parse.properties?.wikibase_item || null;
  return p;
}

const even = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const flat = s => even(s).replace(/^(the|a|an) /, ''), slug = s => even(s).replace(/ /g, '-');
// From "Title", "Title (1998)" or a Wikipedia address to the right page.
export async function findFilm(asked) {
  const link = asked.match(/wikipedia\.org\/wiki\/([^?#]+)/);
  if (link) return wikiPage(decodeURIComponent(link[1]));
  const [, title, year] = asked.trim().match(/^(.*?)(?:\s*\((\d{4})\))?$/);
  const got = await json(ADDRESS.wiki, { action: 'query', list: 'search', srsearch: `${title} ${year || ''} film`, srlimit: '12' }, 'Wikipedia');
  if (got.query?.search?.some(s => s.title === asked)) { try { return await wikiPage(asked); } catch (e) { if (!(e instanceof Skip)) throw e; } }
  const near = (got.query?.search || []).map(s => s.title).filter(t => flat(t.replace(/ \([^)]*\)$/, '')) === flat(title) && !/\((?!.*film)[^)]*\)$/.test(t));
  const films = [];
  for (const t of near.slice(0, 5)) { try { const p = await wikiPage(t); if (!year || Math.abs(p.year - year) <= 1) films.push(p); } catch (e) { if (!(e instanceof Skip)) throw e; } }
  const seen = films.filter((f, i) => films.findIndex(g => g.page === f.page) === i);
  if (seen.length === 1) return seen[0];
  if (seen.length > 1) throw new Skip(`there are several films called "${title}": ${seen.map(f => `${f.page}, ${f.year}`).join('; ')}. Ask again with the year, or paste the Wikipedia address`);
  throw new Skip(`no film called "${asked}" turned up on Wikipedia. Try the year in brackets, or paste its Wikipedia address`);
}

/* ---------- The rest of the facts: IMDb and Rotten Tomatoes pages, black and white, a free poster ---------- */
export async function moreFacts(films) {
  const claims = {}; let busy = '';
  const ids = [...new Set(films.map(p => p.item).filter(Boolean))];
  for (let i = 0; i < ids.length; i += 40) {               // many films to a request, so Wikidata is asked as little as possible
    try { const got = await json(ADDRESS.data, { action: 'wbgetentities', ids: ids.slice(i, i + 40).join('|'), props: 'claims' }, 'Wikidata'); for (const [k, e] of Object.entries(got.entities || {})) claims[k] = e.claims || {}; }
    catch (e) { if (!(e instanceof Skip)) throw e; busy = e.message; }
  }
  for (const p of films) {
    const c = claims[p.item] || {};
    const v = id => (c[id] || []).filter(x => x.rank !== 'deprecated').sort((a, b) => (b.rank === 'preferred') - (a.rank === 'preferred')).map(x => x.mainsnak?.datavalue?.value).filter(Boolean);
    p.imdb = v('P345').find(x => /^tt\d+$/.test(x)) || null;
    p.tomatoes = v('P1258').find(x => /^m\//.test(x))?.slice(2) || null;
    const colour = v('P462').map(x => x.id);
    p.bw = colour.length ? colour.includes('Q838368') && colour.length === 1 : null;
    p.busy = claims[p.item] ? '' : busy;
    try { p.poster = await freePoster(p); } catch (e) { if (!(e instanceof Skip)) throw e; p.poster = null; }
  }
  return films;
}
async function freePoster(p) {
  const m = p.image.match(/wikipedia\/commons\/(?:thumb\/)?(\w\/\w\w)\/([^/]+)/);
  if (!m) return null;
  const file = decodeURIComponent(m[2]);
  const got = await json(ADDRESS.wiki, { action: 'query', titles: 'File:' + file, prop: 'imageinfo', iiprop: 'extmetadata' }, 'Wikimedia Commons');
  const licence = got.query?.pages?.[0]?.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value || '';
  return /public domain|^cc0|^pd/i.test(licence) ? { folder: m[1], file, licence } : null;
}

/* ---------- What a model is asked, and the shape it answers in ---------- */
export function shape(site, model = {}) {
  const L = site.labels, one = a => ({ type: 'string', enum: a.map(x => x.id ?? x) }), many = a => ({ type: 'array', items: one(a) });
  const properties = {
    ...(model.style ? { about: { type: 'string' }, stop: { type: 'string' } } : {}),   // where the telling stops, settled before the writing
    synopsis: { type: 'string' }, description: { type: 'string' },
    rooms: many(L.rooms), moods: many(L.moods), stories: many(L.stories), looks: many(L.looks), occasions: many(L.occasions),
    keywords: many(L.keywords), when: one(L.when), place: one(L.place), setting: { type: 'string' }, emblem: one(site.emblems), backdrop: one(site.backdrops),
    drawing: { type: 'string' }, couple: { type: 'array', items: { type: 'string' } }, chart: { type: 'array', items: { type: 'integer' } },
  };
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
}
export const entryOf = (site, id) => {
  const f = site.FILM[id];
  return { synopsis: site.SYNOPSES[id], description: f.text, rooms: [...f.room], moods: [...f.mood], stories: [...f.story],
    looks: f.look.filter(x => x !== 'bw'), occasions: f.night.filter(x => x !== 'early' && x !== 'long'),
    keywords: site.THINGS.filter(t => t.films.has(id)).map(t => t.words[0]), when: f.when[0], place: f.place[0], setting: f.setting, emblem: f.emblem, backdrop: f.comp, drawing: '',
    couple: [...(site.PAIRS[id] || [])], chart: [...(site.chart[id] || [])] };
};
export function question(site, p, style, exampleIds, self) {
  const list = Object.entries(site.labels).map(([k, a]) => `${k}:\n` + a.map(x => k === 'keywords' ? `  ${x.name}` : `  ${x.id} = ${x.name}. ${x.line}`).join('\n')).join('\n');
  const examples = exampleIds.filter(id => id !== self && site.FILM[id]).map(id => `${site.FILM[id].title} (${site.FILM[id].year})\n${JSON.stringify(entryOf(site, id))}`).join('\n\n');
  const system = `${style.trim()}\n\nTHE LISTS\n${list}\nemblem: ${site.emblems.join(', ')}\nbackdrop: ${site.backdrops.join(', ')}\n\nFINISHED ENTRIES, for the tone and the shape\n\n${examples}`;
  const user = `Write the entry for this film.\n\n${p.title} (${p.year}), directed by ${and(p.directors)}. ${p.minutes} minutes. ${p.countries.join(', ')}.\n\n=== ARTICLE STARTS ===\n${p.lead.slice(0, 5000)}\n\nPLOT\n${(p.plot || '(the page has no plot section)').slice(0, 9000)}\n\nCAST\n${p.cast}\n\nMORE\n${p.extra}\n=== ARTICLE ENDS ===`;
  return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

/* ---------- Checking an answer ---------- */
const COMMON = new Set('I A An The And But Or So If In On At By To Of For From With As He She It They We You His Her Its Their Then When While Where There Here This That These Those What Who Why How Not No Yes Now Once Soon Before After Until Every Each All Both One Two Three Four Five Six Seven Eight Nine Ten Between Behind Beneath Beyond Under Over Into Out Up Down Only Still Yet Even Just Somewhere Someone Nobody Nothing Everyone Everything Instead Meanwhile Mr Mrs Dr'.split(' '));
export function clean(a) {
  const tidy = s => String(s ?? '').replace(/\s*[—–]\s*/g, ', ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  const out = { ...a };
  for (const k of ['synopsis', 'description', 'setting']) out[k] = tidy(a[k]);
  for (const k of ['rooms', 'moods', 'stories', 'looks', 'occasions', 'keywords']) out[k] = [...new Set([].concat(a[k] ?? []).map(x => String(x).trim()))];
  for (const k of ['when', 'place', 'emblem', 'backdrop']) out[k] = String(a[k] ?? '').trim();
  out.drawing = tidy(a.drawing);
  out.couple = out.rooms.includes('romcom') ? [].concat(a.couple ?? []).map(x => tidy(x).replace(/\.$/, '')).filter(Boolean) : [];
  out.chart = out.rooms.includes('scifi') ? [].concat(a.chart ?? []).map(Number) : [];
  return out;
}
export function check(site, a, p) {
  const wrong = [], look = [], L = site.labels;               // wrong: ask again. look: tell the reader.
  const range = { rooms: [1, 3], moods: [1, 3], stories: [1, 3], looks: [1, 4], occasions: [1, 4], keywords: [0, 6] };
  for (const [k, [lo, hi]] of Object.entries(range)) {
    const bad = a[k].filter(x => !L[k].some(t => t.id === x));
    if (bad.length) wrong.push(`${k} has names that aren't on the list: ${bad.join(', ')}`);
    if (a[k].length < lo || a[k].length > hi) wrong.push(`${k} needs ${lo} to ${hi}, not ${a[k].length}`);
  }
  for (const k of ['when', 'place']) if (!L[k].some(t => t.id === a[k])) wrong.push(`${k} "${a[k]}" isn't on the list`);
  if (!site.emblems.includes(a.emblem)) wrong.push(`emblem "${a.emblem}" isn't on the list`);
  if (!site.backdrops.includes(a.backdrop)) wrong.push(`backdrop "${a.backdrop}" isn't on the list`);
  if (!a.setting) wrong.push('setting is empty');
  if (a.rooms.includes('romcom') && (a.couple.length !== 2 || a.couple.some(x => words(x) > 14 || /[|`\\<]|\$\{/.test(x)))) look.push("no usable couple for the romance room's quiz, so it stays out of the quiz");
  if (a.rooms.includes('scifi')) {
    if (a.chart.length !== 2 || a.chart.some(x => !Number.isInteger(x) || x < 5 || x > 95)) wrong.push('chart needs two whole numbers from 5 to 95, because rooms has scifi');
  }
  for (const k of ['synopsis', 'description', 'setting']) if (/[|`\\]|\$\{|<|https?:/.test(a[k])) wrong.push(`${k} has signs that would break the site`);
  if (a.drawing) look.push(`no emblem on the site suits it. New drawing: ${a.drawing.slice(0, 160)}`);
  const n = words(a.synopsis), d = words(a.description);
  if (n < 70 || n > 105) wrong.push(`the synopsis is ${n} words; it needs 80 to 95`);
  else if (n < 76 || n > 98) look.push(`synopsis is ${n} words`);
  if (d < 10 || d > 36) wrong.push(`the description is ${d} words; it needs 15 to 28`);

  const page = p.all.toLowerCase(), both = a.synopsis + ' ' + a.description;
  const names = [...new Set((both.match(/\b[\p{Lu}][\p{L}']+/gu) || []).map(w => w.replace(/'s$|'$/, '')))]
    .filter(w => !COMMON.has(w) && !page.includes(w.toLowerCase()) && !new RegExp(`(?:^|[.?!:]\\s+"?)${w}\\b`).test(both));
  if (names.length) look.push(`not on its Wikipedia page: ${names.join(', ')}`);
  const nums = [...new Set(both.match(/\b\d{2,4}\b/g) || [])].filter(x => !page.includes(x));
  if (nums.length) look.push(`numbers not on its Wikipedia page: ${nums.join(', ')}`);
  const bare = s => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean);
  const src = ' ' + bare(p.all).join(' ') + ' ', mine = bare(a.synopsis);
  for (let i = 0; i + 7 <= mine.length; i++) { const run = mine.slice(i, i + 7).join(' '); if (src.includes(' ' + run + ' ')) { look.push(`copied from Wikipedia: "${run}"`); break; } }
  return { wrong, look };
}
export function parseAnswer(text) {
  const s = String(text || ''), a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { const v = JSON.parse(s.slice(a, b + 1)); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

/* ---------- OpenRouter ---------- */
export async function livePrices() {
  try {
    const res = await ask(ADDRESS.router + '/models', {}, { tries: 2, wait: 30000, what: 'OpenRouter' });
    const got = await res.json();
    return Object.fromEntries(got.data.map(m => [m.id, { in: m.pricing.prompt * 1e6, out: m.pricing.completion * 1e6 }]));
  } catch { return null; }
}
export class Purse {
  constructor(max) { this.max = max; this.spent = 0; this.unseen = 0; }
  open() { if (this.stopped) throw new Stop(this.stopped); if (this.spent >= this.max) throw new Stop(`spending reached the limit of US$${this.max.toFixed(2)}`); }
}
// Three ways to ask, strictest first. What works for a model is kept for its next film.
const WAYS = [{ strict: true, form: true }, { strict: false, form: true }, { strict: false, form: false }];
export async function callModel(model, messages, schema, { key, thinking, purse }) {
  for (let w = model.way || 0; w < WAYS.length; w++) {
    purse.open();
    const body = {
      model: model.id, messages, max_tokens: 8000, reasoning: { effort: model.thinking || thinking },
      provider: { sort: 'price', max_price: { prompt: model.ceiling.in, completion: model.ceiling.out }, ...(WAYS[w].strict ? { require_parameters: true } : {}) },
      ...(WAYS[w].form ? { response_format: { type: 'json_schema', json_schema: { name: 'film_entry', strict: true, schema } } } : {}),
    };
    const start = Date.now();
    let res;
    try { res = await ask(ADDRESS.router + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, { what: model.name }); }
    catch (e) { purse.unseen++; throw e; }
    const got = await res.json().catch(() => ({}));
    const err = got.error || got.choices?.[0]?.error;
    const u = got.usage || {};
    const used = { in: u.prompt_tokens || 0, out: u.completion_tokens || 0, thought: u.completion_tokens_details?.reasoning_tokens || 0, seconds: (Date.now() - start) / 1000, provider: got.provider || '' };
    used.cost = typeof u.cost === 'number' ? u.cost : (used.in * model.in + used.out * model.out) / 1e6;
    used.guessed = typeof u.cost !== 'number' && used.in > 0;
    purse.spent += used.cost;
    if (!err && res.ok) { model.way = w; return { text: got.choices?.[0]?.message?.content || '', ended: got.choices?.[0]?.finish_reason, used }; }
    const code = err?.code || res.status, said = String(err?.message || res.status).slice(0, 200).replaceAll(key, '[key]');
    if (code === 401) throw new Stop(purse.stopped = `OpenRouter didn't accept the key (${said})`);
    if (code === 402) throw new Stop(purse.stopped = `OpenRouter says there isn't enough credit, or the key's limit is used up (${said})`);
    if ((code === 400 || code === 404 || code === 422) && w < WAYS.length - 1) continue;
    throw new Skip(`${model.name}: ${said}`);
  }
}
export async function writeEntry(site, p, model, talk, opts) {
  const messages = [...talk], total = { in: 0, out: 0, thought: 0, cost: 0, seconds: 0, provider: '', guessed: false };
  let last = null;
  for (let go = 1; go <= 2; go++) {
    let r;
    try { r = await (opts.answer || callModel)(model, messages, shape(site, model), opts); }
    catch (e) { if (e instanceof Stop) throw e; if (last) { last.used = total; last.look.push(`second go failed: ${e.message}`); return last; } return { goes: go, used: total, failed: e.message }; }
    for (const k of ['in', 'out', 'thought', 'cost', 'seconds']) total[k] += r.used[k];
    total.provider = r.used.provider || total.provider; total.guessed ||= r.used.guessed;
    const raw = parseAnswer(r.text);
    const entry = raw && clean(raw);
    const { wrong, look } = entry ? check(site, entry, p) : { wrong: [r.ended === 'length' ? 'the answer was cut off' : 'the answer was not a JSON object'], look: [] };
    if (entry || !last) last = { entry, wrong, look, goes: go, used: total }; else last.goes = go;
    if (!wrong.length) break;
    messages.push({ role: 'assistant', content: r.text || '(nothing)' }, { role: 'user', content: `Fix these and send the whole JSON object again:\n- ${wrong.join('\n- ')}` });
  }
  return last;
}

/* ---------- The rows a finished film needs on the site ---------- */
// Moves a film's light on the sci-fi chart to the nearest spot that doesn't cover another film's.
export function space(site, [x, y]) {
  const free = (a, b) => Object.values(site.chart).every(([c, d]) => Math.hypot(a - c, b - d) >= 7);
  for (let r = 0; r < 60; r++) for (let k = 0; k < 16; k++) {
    const a = Math.round(x + r * Math.cos(k * Math.PI / 8)), b = Math.round(y + r * Math.sin(k * Math.PI / 8));
    if (a >= 5 && a <= 95 && b >= 5 && b <= 95 && free(a, b)) return [a, b];
  }
  return [x, y];
}
export function rowsFor(site, p, a) {
  const id0 = slug(p.title), id = site.FILM[id0] ? `${id0}-${p.year}` : id0;
  const dash = l => l.length ? l.join('; ') : '-', safe = s => String(s ?? '').replace(/[|`\\]|\$\{/g, ' ').replace(/\s+/g, ' ').trim();
  const row = (...c) => c.map(safe).join('|');
  const todo = p.busy ? [`Wikidata was busy, so look up the IMDb and Rotten Tomatoes pages by hand, or draft it again later.`] : [];
  for (const [name, v] of [['year', p.year], ['minutes', p.minutes], ['director', p.directors.length], ['country', p.countries.length], ['cast', p.stars.length], ['IMDb page', p.imdb], ['Rotten Tomatoes page', p.tomatoes], ['plot (Wikipedia has none, so read the synopsis with care)', p.plot]]) if (!v && !(p.busy && / page$/.test(name))) todo.push(`Not found: ${name}.`);
  if (p.bw === null) todo.push(`Black and white or colour: Wikidata doesn't say. The row has colour.`);
  todo.push("Trailer: find one on YouTube and play it on the site before it goes in. Some are blocked on other sites, and a film's page won't open without one.");
  todo.push(p.poster ? `Poster: Commons lists one as "${p.poster.licence}". Check that it's free in Australia too before using it.` : 'Poster: no free one found, so the site paints its own.');
  return { id, todo, rows: {
    'js/films.js': row(id, p.title, p.year || '', and(p.directors), p.minutes || '', p.countries.join(', '), p.stars.slice(0, 3).join(', '), p.bw ? 1 : 0, a.rooms.join(' '), a.moods.join(' '), a.stories.join(' '), a.looks.join(' '), a.occasions.join(' '), a.when, a.place, a.setting, `${a.emblem}/${a.backdrop}`, a.description, encodeURIComponent(p.page.replace(/ /g, '_')).replace(/'/g, '%27').replace(/%2C/g, ',').replace(/%3A/g, ':')),
    'js/synopses.js': row(id, a.synopsis),
    'js/credits.js': row(id, dash(p.producers), dash(p.writers), p.based || '-', dash(p.music), dash(p.camera), dash(p.editing), dash(p.stars.slice(0, 10))),
    ...(a.keywords.length ? { 'js/taxonomy.js (THINGS: add the film to these lines)': `${id}: ${a.keywords.join(', ')}` } : {}),
    ...(a.couple.length === 2 ? { 'js/films.js (PAIRS)': `  ${JSON.stringify(id)}: ${JSON.stringify(a.couple)},` } : {}),
    ...(a.chart.length === 2 ? { 'js/games.js (the sci-fi chart)': `${JSON.stringify(id)}: ${JSON.stringify(space(site, a.chart))}` } : {}),
    'js/elsewhere.js': `  ${JSON.stringify(id)}: [${JSON.stringify(p.imdb || '')}, ${JSON.stringify(p.tomatoes || '')}],`,
    ...(p.poster ? { 'js/free-posters.js': `  ${JSON.stringify(id)}: [${JSON.stringify(p.poster.folder)}, ${JSON.stringify(p.poster.file)}, '?'],` } : {}),
  } };
}
export { flat, words, and };
