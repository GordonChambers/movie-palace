#!/usr/bin/env node
// Drafts entries for The Perilune through OpenRouter. It never changes the site: everything lands in writer/out.
//   node writer/write.mjs compare                      the ten test films through every model that is on
//   node writer/write.mjs draft "The Dish (2000)"      a draft for a film, by one model
//   node writer/write.mjs facts                        checks the Wikipedia reading against the site; no model, no cost
// Add --practice to run without OpenRouter: free, with made-up answers. The key is read from OPENROUTER_API_KEY.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import * as W from './lib.mjs';

const { values: o, positionals } = parseArgs({ allowPositionals: true, options: {
  films: { type: 'string', default: '' }, models: { type: 'string', default: '' }, model: { type: 'string', default: '' },
  max: { type: 'string', default: '' }, practice: { type: 'boolean', default: false }, out: { type: 'string', default: '' } } });
const [job, ...rest] = positionals;
const settings = JSON.parse(fs.readFileSync(path.join(W.HERE, 'models.json'), 'utf8'));
const styleOf = m => fs.readFileSync(path.join(W.HERE, m.style || 'style.md'), 'utf8');
const site = W.readSite();
const key = (process.env.OPENROUTER_API_KEY || '').trim();
const FEE = 1.055;                                            // OpenRouter's 5.5% on buying credit
const split = s => s.split(/[\n;]+|,(?=\s*[a-z0-9-]+\s*(?:,|$))/).map(x => x.trim()).filter(Boolean);
const usd = n => 'US$' + (n >= 10 ? n.toFixed(0) : n >= 0.995 ? n.toFixed(2) : n >= 0.01 ? n.toFixed(3) : n.toFixed(5));
const quit = m => { console.error('\n' + m); process.exitCode = 1; throw new W.Stop(m); };
const folder = o.out || path.join(W.HERE, 'out', new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-'));
const save = (name, text) => { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, name), text); };
const summary = text => { if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); };
const md = s => String(s ?? '').replace(/([\\`*_{}[\]<>|#])/g, '\\$1');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function chooseModels(asked) {
  const want = split(asked);
  if (!want.length) return settings.models.filter(m => m.on);
  return want.map(w => {
    const hit = settings.models.filter(m => m.id === w || (m.id + ' ' + m.name).toLowerCase().includes(w.toLowerCase()));
    if (hit.length !== 1) quit(hit.length ? `"${w}" fits ${hit.map(m => m.name).join(' and ')}. Say which.` : `No model called "${w}" in writer/models.json.`);
    return hit[0];
  });
}
// The practice run's stand-in: the site's own entry. Its costs are a guess: the real size of the question at four letters a token,
// and 1,700 tokens back, of which 1,000 are thinking.
function standIn(id) {
  return async (model, messages) => {
    const base = site.FILM[id] ? W.entryOf(site, id) : W.entryOf(site, 'the-castle');
    const size = Math.round((messages.reduce((n, m) => n + m.content.length, 0) + JSON.stringify(W.shape(site)).length) / 4);
    return { text: JSON.stringify(base), ended: 'stop', used: { in: size, out: 1700, thought: 1000, seconds: 0, provider: 'practice', cost: (size * model.in + 1700 * model.out) / 1e6 } };
  };
}
const options = purse => ({ key, purse, thinking: settings.thinking });
function begin(models) {
  if (!o.practice && !key) quit('No OpenRouter key found. Put it in OPENROUTER_API_KEY (writer/README.md says how), or add --practice to try it free.');
  const max = o.max ? Number(o.max) : settings.maxSpend;
  if (!(max > 0)) quit(`"${o.max}" isn't an amount in US dollars.`);
  console.log(`${o.practice ? 'PRACTICE RUN, no model is called and nothing is spent.' : `Stops once US$${max.toFixed(2)} is spent.`} ${models.length} model${models.length > 1 ? 's' : ''}.`);
  return new W.Purse(max);
}

/* ---------- compare ---------- */
async function compare() {
  const ids = split(o.films).length ? split(o.films) : settings.testFilms;
  const lost = ids.filter(id => !site.FILM[id]);
  if (lost.length) quit(`The comparison uses films already on the site, by their short names. Not found: ${lost.join(', ')}`);
  const models = chooseModels(o.models).map(m => ({ ...m })), purse = begin(models);
  const prices = o.practice ? null : await W.livePrices();
  for (const m of models) { m.live = prices?.[m.id] || null; if (prices && !m.live) console.log(`Note: OpenRouter's list doesn't show ${m.id}. Trying it anyway.`); }

  const pages = {}, noPage = {};
  for (const id of ids) {
    try { pages[id] = await W.wikiPage(decodeURIComponent(site.FILM[id].wiki)); console.log(`Read Wikipedia: ${site.FILM[id].title}`); }
    catch (e) {
      if (!(e instanceof W.Skip)) throw e;
      noPage[id] = e.message; console.log(`Skipped ${id}: ${e.message}`);
      if (Object.keys(noPage).length > 2 && !Object.keys(pages).length) quit("Wikipedia can't be read from here, so nothing was asked and nothing was spent.");
    }
  }
  const results = {}; let stopped = '';
  await Promise.all(models.map(async m => {
    results[m.id] = {};
    for (const id of ids) {
      if (!pages[id]) continue;
      try {
        const talk = W.question(site, pages[id], styleOf(m), m.examples || settings.examples, id);
        const r = results[m.id][id] = await W.writeEntry(site, pages[id], m, talk, { ...options(purse), ...(o.practice ? { answer: standIn(id) } : {}) });
        console.log(`${m.name}: ${site.FILM[id].title}: ${r.failed ? 'failed, ' + r.failed : (r.wrong.length ? 'finished with problems' : 'ok') + ', ' + usd(r.used.cost)}`);
      } catch (e) { if (!(e instanceof W.Stop)) throw e; stopped = e.message; return; }
    }
  }));

  const rows = models.map(m => {
    const all = Object.entries(results[m.id]), got = all.filter(([, r]) => r.entry), good = got.filter(([, r]) => !r.wrong.length);
    const sum = f => all.reduce((n, [, r]) => n + (f(r) || 0), 0);
    let same = 0, picked = 0, room = 0;
    for (const [id, r] of got) {
      const own = W.entryOf(site, id);
      for (const k of ['rooms', 'moods', 'stories', 'looks', 'occasions', 'keywords']) { picked += r.entry[k].length; same += r.entry[k].filter(x => own[k].includes(x)).length; }
      room += r.entry.rooms[0] === own.rooms[0];
    }
    const cost = sum(r => r.used.cost);
    return { id: m.id, name: m.name, live: m.live, good: good.length, tried: all.length, second: all.filter(([, r]) => r.goes > 1).length,
      flagged: got.filter(([, r]) => r.look.length).length, agree: picked ? Math.round(100 * same / picked) : 0, room, got: got.length,
      in: sum(r => r.used.in), out: sum(r => r.used.out), thought: sum(r => r.used.thought), cost, guessed: all.some(([, r]) => r.used.guessed),
      each: all.length ? cost / all.length : 0, seconds: all.length ? sum(r => r.used.seconds) / all.length : 0 };
  });
  const about = { made: new Date().toISOString(), practice: o.practice, stopped, spent: purse.spent, unseen: purse.unseen, noPage, films: ids, rows, results };
  save('results.json', JSON.stringify(about, null, 1));
  const text = compareText(about, models);
  save('plots.txt', ids.filter(id => pages[id]).map(id => `=== ${site.FILM[id].title}: the plot as Wikipedia tells it, for checking (CC BY-SA 4.0, en.wikipedia.org/wiki/${site.FILM[id].wiki})\n${pages[id].plot}`).join('\n\n') + '\n');
  save('compare.md', text); save('compare.html', comparePage(about, models)); summary(text);
  console.log(`\n${o.practice ? 'Practice only: the costs are a guess.' : `Spent ${usd(purse.spent)} of credit.`} Results are in ${folder}`);
  if (stopped) { console.log('Stopped early: ' + stopped); process.exitCode = 1; }
  else if (!rows.some(r => r.good)) process.exitCode = 1;
}
const notes = a => [
  a.practice && 'PRACTICE RUN. No model was called. The writing is the site\'s own. The costs are a guess from the size of the real questions and the prices in models.json.',
  a.stopped && `Stopped early: ${a.stopped}.`,
  a.unseen && `${a.unseen} call${a.unseen > 1 ? 's' : ''} got no answer in time, and may still have cost something. OpenRouter's Activity page shows the true total.`,
  ...Object.entries(a.noPage).map(([id, why]) => `${site.FILM[id].title} was left out: ${why}.`)].filter(Boolean);
const flags = r => [...r.wrong, ...r.look].join('; ');
const picks = e => [e.rooms, e.moods, e.stories, e.looks, e.occasions, [e.when, e.place], [`art: ${e.emblem} on ${e.backdrop}`], ...(e.keywords.length ? [[`keywords: ${e.keywords.join(', ')}`]] : []), ...(e.couple.length ? [[`couple: ${e.couple.join(' and ')}`]] : []), ...(e.chart.length ? [[`sci-fi chart: ${e.chart.join(', ')}`]] : []), ...(e.stop ? [[`about: ${e.about}`], [`meant to stop at: ${e.stop}`]] : [])].map(l => l.join(', ')).join(' · ');
const priceOf = r => r.live ? `${+r.live.in.toFixed(3)} / ${+r.live.out.toFixed(3)}` : 'not listed';

function compareText(a, models) {
  let t = `# Film writer: ${models.length} models, ${a.films.length} films\n\n${notes(a).map(n => `> ${md(n)}\n`).join('\n')}\n`;
  t += `| Model | 1,000 films would cost | This run | Usable | Needed a second go | To check | Labels like the site's | Same first room | Seconds a film |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const r of [...a.rows].sort((x, y) => x.each - y.each)) t += `| **${md(r.name)}** | ${r.each ? usd(r.each * 1000 * FEE) : '-'} | ${usd(r.cost)}${r.guessed ? ' (worked out)' : ''} | ${r.good} of ${r.tried} | ${r.second} | ${r.flagged} | ${r.agree}% | ${r.room} of ${r.got} | ${r.seconds.toFixed(0)} |\n`;
  t += `\nThe 1,000-film figure is this run's own cost per film, second goes included, plus OpenRouter's 5.5% on buying credit.\n\n<details><summary>Tokens and list prices</summary>\n\n| Model | In | Out | Of which thinking | List price in / out, US$ per million |\n|---|---|---|---|---|\n`;
  for (const r of a.rows) t += `| ${md(r.name)} | ${r.in.toLocaleString('en')} | ${r.out.toLocaleString('en')} | ${r.thought.toLocaleString('en')} | ${priceOf(r)} |\n`;
  t += '\n</details>\n';
  for (const id of a.films) {
    if (a.noPage[id]) continue;
    const f = site.FILM[id], own = W.entryOf(site, id);
    t += `\n## ${md(f.title)} (${f.year})\n\n**On the site now**\n\n${md(own.synopsis)}\n\n*${md(own.description)}*\n\n<sub>${md(picks(own))}</sub>\n`;
    for (const m of models) {
      const r = a.results[m.id]?.[id]; if (!r) continue;
      t += `\n**${md(m.name)}**\n\n`;
      if (!r.entry) { t += `No entry: ${md(r.failed || flags(r))}\n`; continue; }
      t += `${md(r.entry.synopsis)}\n\n*${md(r.entry.description)}*\n\n<sub>${md(picks(r.entry))}</sub>\n${flags(r) ? `\nCheck: ${md(flags(r))}\n` : ''}`;
    }
  }
  return t;
}
function comparePage(a, models) {
  const cards = a.films.filter(id => !a.noPage[id]).map(id => {
    const f = site.FILM[id], own = W.entryOf(site, id);
    const card = (name, e, note, cls = '') => `<article class="${cls}"><h3>${esc(name)}</h3>${e ? `<p>${esc(e.synopsis)}</p><p class="d">${esc(e.description)}</p><p class="l">${esc(picks(e))}</p>` : ''}${note ? `<p class="n">${esc(note)}</p>` : ''}</article>`;
    return `<section><h2>${esc(f.title)} <small>${f.year}</small></h2><div class="row">${card('On the site now', own, '', 'own')}${models.map(m => { const r = a.results[m.id]?.[id]; return r ? card(m.name, r.entry, r.failed || flags(r)) : ''; }).join('')}</div></section>`;
  }).join('');
  const table = [...a.rows].sort((x, y) => x.each - y.each).map(r => `<tr><th>${esc(r.name)}</th><td>${r.each ? usd(r.each * 1000 * FEE) : '-'}</td><td>${usd(r.cost)}</td><td>${r.good} of ${r.tried}</td><td>${r.second}</td><td>${r.flagged}</td><td>${r.agree}%</td><td>${r.in.toLocaleString('en')}</td><td>${r.out.toLocaleString('en')}</td><td>${r.thought.toLocaleString('en')}</td><td>${r.seconds.toFixed(0)}</td></tr>`).join('');
  return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Film writer comparison</title><style>
:root{color-scheme:light dark}body{font:16px/1.5 Georgia,serif;margin:0;padding:20px;background:light-dark(#faf6ec,#14120e);color:light-dark(#221c10,#efe6d0)}h1,h2,h3,table{font-family:system-ui,sans-serif}h1{font-size:24px}h2{font-size:20px;margin:32px 0 8px}small{opacity:.7;font-weight:400}h3{font-size:14px;margin:0 0 6px}.wrap{overflow-x:auto}table{border-collapse:collapse;font-size:14px}td,th{padding:6px 12px 6px 0;text-align:left;border-bottom:1px solid #8886;white-space:nowrap}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px}article{border:1px solid #8886;border-radius:8px;padding:14px}article.own{border-color:#b98d2c;border-width:2px}article p{margin:0 0 8px}.d{font-style:italic}.l,.n{font:12px/1.4 system-ui,sans-serif;opacity:.8}.n,.warn{color:light-dark(#9a3412,#fdba74);opacity:1}
</style><h1>${models.length} models, ${a.films.length} films</h1>${notes(a).map(n => `<p class="warn">${esc(n)}</p>`).join('')}<div class="wrap"><table><tr><th>Model</th><th>1,000 films</th><th>This run</th><th>Usable</th><th>Second goes</th><th>To check</th><th>Labels like the site's</th><th>Tokens in</th><th>Out</th><th>Thinking</th><th>Seconds</th></tr>${table}</table></div>${cards}</html>`;
}

/* ---------- draft ---------- */
async function draft() {
  const asked = [...rest, ...o.films.split(/[\n;]+/)].map(s => s.trim()).filter(Boolean);
  if (!asked.length) quit('Say which film, for example: node writer/write.mjs draft "The Dish (2000)"');
  const [model] = chooseModels(o.model || settings.draftWith), purse = begin([model]);
  const done = [], failed = []; let stopped = '';
  const found = new Map(), miss = (name, e) => { if (!(e instanceof W.Skip)) throw e; failed.push({ name, why: e.message }); console.log(`${name}: ${e.message}`); };
  for (const name of asked) {
    try {
      const p = await W.findFilm(name);
      const twin = site.FILMS.find(f => W.flat(f.title) === W.flat(p.title) && Math.abs(f.year - p.year) <= 1);
      if (twin) throw new W.Skip(`${twin.title} (${twin.year}) is already on the site`);
      found.set(name, p); console.log(`Read Wikipedia: ${p.page}`);
    } catch (e) { miss(name, e); }
  }
  await W.moreFacts([...found.values()]);
  for (const [name, p] of found) {
    try {
      const talk = W.question(site, p, styleOf(model), model.examples || settings.examples, '');
      const r = await W.writeEntry(site, p, { ...model }, talk, { ...options(purse), ...(o.practice ? { answer: standIn('') } : {}) });
      if (!r.entry) throw new W.Skip(r.failed || flags(r));
      done.push({ title: p.title, year: p.year, page: p.page, model: model.name, cost: r.used.cost, check: [...r.wrong, ...r.look], entry: r.entry, ...W.rowsFor(site, p, r.entry) });
      console.log(`Drafted ${p.title} (${p.year}), ${usd(r.used.cost)}`);
    } catch (e) {
      if (e instanceof W.Stop) { stopped = e.message; break; }
      miss(name, e);
    }
  }
  let t = `# Film drafts\n\nDrafts only. Nothing on the site has changed.${o.practice ? ' **PRACTICE RUN: the writing is borrowed from The Castle, and only the facts are real.**' : ` Written by ${md(model.name)} for ${usd(purse.spent)}.`}\n`;
  if (stopped) t += `\n> Stopped early: ${md(stopped)}\n`;
  for (const d of done) t += `\n## ${md(d.title)} (${d.year})\n\n${md(d.entry.synopsis)}\n\n*${md(d.entry.description)}*\n\n<sub>${md(picks(d.entry))}</sub>\n\nTo check:\n${[...d.check, ...d.todo].map(x => `- ${md(x)}`).join('\n')}\n\n<details><summary>Rows for the site's files</summary>\n\n${Object.entries(d.rows).map(([f, r]) => `${f}\n\n\`\`\`\`\n${r}\n\`\`\`\``).join('\n\n')}\n\n</details>\n`;
  if (failed.length) t += `\n## Not drafted\n\n${failed.map(f => `- ${md(f.name)}: ${md(f.why)}`).join('\n')}\n`;
  save('drafts.md', t); save('drafts.json', JSON.stringify({ practice: o.practice, stopped, spent: purse.spent, done, failed }, null, 1)); summary(t);
  console.log(`\n${done.length} drafted, ${failed.length} not. ${o.practice ? 'Practice only.' : `Spent ${usd(purse.spent)} of credit.`} Drafts are in ${folder}`);
  if (stopped || !done.length) process.exitCode = 1;
}

/* ---------- facts: how well the Wikipedia reading matches what's on the site ---------- */
async function facts() {
  const ids = split(o.films).length ? split(o.films) : site.FILMS.map(f => f.id), off = [], miss = {}, near = (a, b) => W.flat(String(a)) === W.flat(String(b));
  let n = 0;
  const tally = {}, mark = (id, what, ok, was, now) => { (tally[what] ||= [0, 0])[ok ? 0 : 1]++; if (!ok) off.push(`${id} | ${what} | site: ${was} | read: ${now}`); };
  const read = {};
  for (const id of ids) {
    const f = site.FILM[id]; if (!f) quit(`No film called ${id} on the site.`);
    try { read[id] = await W.wikiPage(decodeURIComponent(f.wiki)); if (++n % 20 === 0) console.log(`${n} pages read`); } catch (e) { if (!(e instanceof W.Skip)) throw e; miss[id] = e.message; }
  }
  await W.moreFacts(Object.values(read));
  for (const [id, p] of Object.entries(read)) {
    const f = site.FILM[id];
    mark(id, 'title', near(f.title, p.title), f.title, p.title);
    mark(id, 'year', f.year === p.year, f.year, p.year);
    mark(id, 'director', near(f.director, W.and(p.directors)), f.director, W.and(p.directors));
    mark(id, 'minutes', Math.abs(f.mins - p.minutes) <= 2, f.mins, p.minutes);
    mark(id, 'country', near(f.country, p.countries.join(', ')), f.country, p.countries.join(', '));
    mark(id, 'cast', near(f.cast.split(', ')[0], p.stars[0] || ''), f.cast, p.stars.slice(0, 3).join(', '));
    mark(id, 'black and white', f.bw === !!p.bw, f.bw, p.bw);
    mark(id, 'IMDb', site.ELSEWHERE[id][0] === p.imdb, site.ELSEWHERE[id][0], p.imdb);
    mark(id, 'Rotten Tomatoes', site.ELSEWHERE[id][1] === p.tomatoes, site.ELSEWHERE[id][1], p.tomatoes);
    mark(id, 'plot found', p.plot.length > 400, '', p.plot.length);
    mark(id, 'credits found', !!(p.writers.length && p.producers.length), '', `${p.writers.length} writers, ${p.producers.length} producers`);
  }
  const t = `# Facts read from Wikipedia and Wikidata, against the site\n\n${n} of ${ids.length} films read.\n\n| | Same | Different |\n|---|---|---|\n${Object.entries(tally).map(([k, [a, b]]) => `| ${k} | ${a} | ${b} |`).join('\n')}\n\n${Object.entries(miss).map(([k, v]) => `- ${k}: ${md(v)}`).join('\n')}\n\n<details><summary>Differences</summary>\n\n${off.map(x => '- ' + md(x)).join('\n')}\n\n</details>\n`;
  save('facts.md', t); summary(t); console.log(t);
}

try {
  if (job === 'compare') await compare(); else if (job === 'draft') await draft(); else if (job === 'facts') await facts();
  else { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exitCode = 1; }
} catch (e) { if (!(e instanceof W.Stop)) throw e; if (!process.exitCode) { console.error(e.message); process.exitCode = 1; } }
