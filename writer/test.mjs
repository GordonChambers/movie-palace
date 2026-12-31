// Runs the film writer against stand-ins for Wikipedia, Wikidata and OpenRouter on this machine. Nothing leaves it.
//   node --test writer/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import * as W from './lib.mjs';

const site = W.readSite();
const PAGE = `<div><table class="infobox vevent"><tbody><tr><th colspan="2" class="infobox-above summary">The Kite Shop</th></tr>
<tr><td colspan="2" class="infobox-image"><img src="//upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Kite_shop%2C_1931.jpg/250px-Kite_shop%2C_1931.jpg?utm=1"/></td></tr>
<tr><th scope="row" class="infobox-label">Directed by</th><td class="infobox-data"><style>.x li{margin:0}</style><div class="plainlist"><ul><li><a href="#">Ana Ruiz</a></li><li>Bo Lund<sup id="r" class="reference"><a>[1]</a></sup></li><li>C. Dee</li></ul></div></td></tr>
<tr><th scope="row" class="infobox-label">Screenplay by</th><td class="infobox-data">Ana Ruiz<br />Eve O&#39;Neil <small>(uncredited)</small></td></tr>
<tr><th scope="row" class="infobox-label">Based on</th><td class="infobox-data"><i>Kites</i><br />by Lou Hart</td></tr>
<tr><th scope="row" class="infobox-label">Starring</th><td class="infobox-data"><ul><li>Mia Fox</li><li>Tom Reed</li><li>(<a href="#Cast">see cast</a>)</li></ul></td></tr>
<tr><th scope="row" class="infobox-label"><div>Release dates</div></th><td class="infobox-data"><ul><li>3&#160;May&#160;1931<span style="display: none;">&#160;(<span class="bday">1931-05-03</span>)</span> (Berlin)</li><li>1932 (US)</li></ul></td></tr>
<tr><th scope="row" class="infobox-label"><div>Running time</div></th><td class="infobox-data">91 minutes</td></tr>
<tr><th scope="row" class="infobox-label">Country</th><td class="infobox-data">Germany</td></tr></tbody></table>
<p><i>The Kite Shop</i> is a 1931 film set in Hamburg.</p><h2 id="Plot">Plot</h2><p>Greta mends kites for sailors until a stranger called Otto asks her to hide a letter in one of them.</p><h2 id="Cast">Cast</h2><ul><li>Mia Fox as Greta</li></ul></div>`;
const GOOD = { synopsis: 'Greta mends kites above the harbour in Hamburg, where the wind never rests and the sailors pay in stories. ' + 'She has built a small, careful life among paper and string, and wants nothing to disturb it. '.repeat(2) + 'Then Otto climbs her stairs with a sealed letter and a favour to ask, and the bright shapes over the water begin to carry something heavier than air, while the whole city watches the sky.', description: 'A kite mender does one small favour for a man she has just met. The wind takes an interest, and so do the police.',
  rooms: ['suspense'], moods: ['tense', 'tender'], stories: ['stranger'], looks: ['shadows'], occasions: ['midnight'], when: 'twenties', place: 'europe', setting: 'Hamburg, 1931', emblem: 'kite', backdrop: 'waves', drawing: '', keywords: ['letters'], couple: [], chart: [] };
const MODEL = () => ({ id: 'test/model', name: 'Test model', in: 1, out: 2, ceiling: { in: 1, out: 2 } });
const reply = (e, cost = 0.01) => ({ choices: [{ finish_reason: 'stop', message: { content: typeof e === 'string' ? e : JSON.stringify(e) } }], provider: 'Somewhere', usage: { prompt_tokens: 100, completion_tokens: 50, completion_tokens_details: { reasoning_tokens: 20 }, cost } });

let script = [], asked = [];
const server = http.createServer(async (q, r) => {
  let body = ''; for await (const c of q) body += c;
  const url = new URL(q.url, 'http://x'), send = (code, v) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(v)); };
  if (url.pathname === '/chat/completions') { asked.push({ auth: q.headers.authorization, body: JSON.parse(body) }); const n = script.shift(); return send(n.code || 200, n.code ? n.body : n); }
  if (url.pathname === '/data') return send(200, { entities: { Q1: { claims: { P345: [{ rank: 'normal', mainsnak: { datavalue: { value: 'tt0000001' } } }], P1258: [{ rank: 'normal', mainsnak: { datavalue: { value: 'm/kite_shop' } } }], P462: [{ rank: 'normal', mainsnak: { datavalue: { value: { id: 'Q838368' } } } }] } } } });
  if (url.searchParams.get('list')) return send(200, { query: { search: [{ title: 'The Kite Shop' }, { title: 'The Kite Shop (novel)' }, { title: 'Kite' }] } });
  if (url.searchParams.get('prop') === 'imageinfo') return send(200, { query: { pages: [{ imageinfo: [{ extmetadata: { LicenseShortName: { value: 'Public domain' } } }] }] } });
  send(200, { parse: { title: 'The Kite Shop', text: PAGE, properties: { wikibase_item: 'Q1' } } });
});
await new Promise(d => server.listen(0, '127.0.0.1', d));
const at = `http://127.0.0.1:${server.address().port}`;
Object.assign(W.ADDRESS, { wiki: at + '/wiki', data: at + '/data', router: at });
test.after(() => server.close());
const film = async () => (await W.moreFacts([await W.findFilm('The Kite Shop (1931)')]))[0];
const go = async (answers, max = 1) => { script = answers; asked = []; const purse = new W.Purse(max), p = await film(); return { purse, p, r: await W.writeEntry(site, p, MODEL(), W.question(site, p, 'STYLE', ['arrival'], ''), { key: 'sk-test', thinking: 'low', purse, schema: W.shape(site) }) }; };

test('reads the facts from a Wikipedia page', async () => {
  const p = await film();
  assert.deepEqual([p.title, p.year, p.minutes, p.countries, p.based], ['The Kite Shop', 1931, 91, ['Germany'], 'Kites by Lou Hart']);
  assert.deepEqual(p.directors, ['Ana Ruiz', 'Bo Lund', 'C. Dee']);
  assert.deepEqual(p.writers, ['Ana Ruiz', "Eve O'Neil"]);
  assert.deepEqual(p.stars, ['Mia Fox', 'Tom Reed']);
  assert.deepEqual([p.imdb, p.tomatoes, p.bw, p.poster.file, p.poster.folder], ['tt0000001', 'kite_shop', true, 'Kite_shop,_1931.jpg', 'a/ab']);
  assert.match(p.plot, /^Greta mends/); assert.match(p.lead, /set in Hamburg/); assert.match(p.cast, /as Greta/);
});
test('the labels offered are the site\'s own, and its own entries pass the check', () => {
  for (const f of site.FILMS) {
    const e = W.clean(W.entryOf(site, f.id));
    const hard = W.check(site, e, { all: '' }).wrong;
    assert.deepEqual(hard, [], f.id);
  }
});
test('a good answer is kept, and its real cost counted', async () => {
  const { r, purse } = await go([reply(GOOD, 0.0123)]);
  assert.deepEqual(r.wrong, []); assert.equal(r.goes, 1); assert.equal(purse.spent, 0.0123); assert.equal(r.used.thought, 20);
  assert.equal(asked[0].auth, 'Bearer sk-test'); assert.equal(asked[0].body.provider.max_price.completion, 2);
  assert.ok(asked[0].body.messages[1].content.includes('Greta mends kites'));
});
test('a made-up label or broken answer gets one second go', async () => {
  const { r, purse } = await go([reply({ ...GOOD, moods: ['spooky'] }), reply('```json\n' + JSON.stringify(GOOD) + '\n```')]);
  assert.equal(r.goes, 2); assert.deepEqual(r.wrong, []); assert.equal(purse.spent, 0.02);
  assert.match(asked[1].body.messages.at(-1).content, /spooky/);
  const bad = await go([reply('sorry'), reply('sorry')]);
  assert.equal(bad.r.entry, null); assert.equal(bad.r.wrong.length, 1);
});
test('a film no emblem suits is flagged for a new drawing', async () => {
  const { r } = await go([reply({ ...GOOD, drawing: 'a letter sewn into a kite' })]);
  assert.deepEqual(r.wrong, []); assert.ok(r.look.some(x => x.includes('sewn into a kite')));
});
test('keywords, the couple and the chart are checked and get their rows', async () => {
  const both = { ...GOOD, rooms: ['scifi', 'romcom'], couple: ['a kite mender', 'a man with a letter.'], chart: [38, 62] };
  const bad = await go([reply({ ...both, keywords: ['zeppelins'], chart: [38] }), reply(both)]);
  assert.match(asked[1].body.messages.at(-1).content, /zeppelins[\s\S]*chart needs/); assert.deepEqual(bad.r.wrong, []);
  const { rows } = W.rowsFor(site, bad.p, bad.r.entry), get = k => rows[Object.keys(rows).find(x => x.includes(k))];
  assert.equal(get('THINGS'), 'the-kite-shop: letters'); assert.match(get('PAIRS'), /"a man with a letter"/);
  const [x, y] = JSON.parse(get('chart').split(': ')[1]);
  assert.ok(Object.values(site.chart).every(([a, b]) => Math.hypot(a - x, b - y) >= 7));
  assert.deepEqual(W.clean({ ...GOOD, couple: ['x', 'y'], chart: [1, 2] }).couple, []);
});
test('invented names and copied lines are pointed out', async () => {
  const { r } = await go([reply({ ...GOOD, synopsis: GOOD.synopsis.replace('among paper', 'beside old Wilhelm among paper').replace('Then Otto climbs', 'Then a stranger called Otto asks her to hide things and climbs') })]);
  assert.ok(r.look.some(x => x.includes('Wilhelm')), r.look.join()); assert.ok(r.look.some(x => x.includes('copied')), r.look.join());
});
test('a model that can\'t take the strict form is asked more simply', async () => {
  const no = { code: 404, body: { error: { code: 404, message: 'No endpoints found' } } };
  const { r } = await go([no, no, reply(GOOD)]);
  assert.deepEqual(r.wrong, []); assert.ok(!asked[2].body.response_format); assert.ok(asked[0].body.provider.require_parameters);
});
test('it stops at the spending limit, at a bad key and at empty credit', async () => {
  await assert.rejects(go([reply('no', 0.6), reply(GOOD)], 0.5), /limit of US\$0.50/);
  await assert.rejects(go([{ code: 401, body: { error: { code: 401, message: 'bad sk-test' } } }]), e => /accept the key/.test(e.message) && !e.message.includes('sk-test'));
  await assert.rejects(go([{ code: 402, body: { error: { code: 402, message: 'low' } } }]), /credit/);
});
test('a draft\'s rows load in the site\'s own code', async () => {
  const { r, p } = await go([reply(GOOD)]);
  const d = W.rowsFor(site, p, r.entry), f = W.readSite(d.rows['js/films.js']).FILM['the-kite-shop'];
  assert.deepEqual([f.title, f.year, f.director, f.bw, f.room[0], f.emblem, f.comp], ['The Kite Shop', 1931, 'Ana Ruiz, Bo Lund and C. Dee', true, 'suspense', 'kite', 'waves']);
  assert.equal(d.rows['js/films.js'].split('|').length, 19); assert.equal(d.rows['js/credits.js'].split('|').length, 8);
  assert.ok(d.todo.some(x => /Trailer/.test(x)));
});
