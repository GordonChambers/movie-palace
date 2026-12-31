/* Test only. Serves the site to speed/run/ as it is or with the files in speed/after/, over a pretend connection. */
const HERE = new URL('./', self.location), ROOT = new URL('../', HERE), AFTER = ['index.html', 'js/ahead.js', 'js/lobby.js', 'js/real-posters.js', 'css/site.css'];
let cfg = { after: false, rtt: 0, kbs: 1e9 }, free = 0, got = new Set(), kb = 0, log = [];
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('message', e => { if (e.data.set) { cfg = e.data.set; free = 0; got = new Set(); kb = 0; log = []; } e.ports[0].postMessage({ kb: Math.round(kb), log }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function carry(e, url, name) {
  const cross = !name, r = cross ? await fetch(e.request) : await fetch(url, { cache: 'no-cache' });
  if (got.has(url)) return r; got.add(url);
  const size = r.type === 'opaque' ? (/ytimg/.test(url) ? 12000 : 4000) : +r.headers.get('content-length') || (await r.clone().arrayBuffer()).byteLength * (/\.(js|css|html)/.test(url) ? .29 : 1);
  const now = performance.now(); free = Math.max(now, free) + size / cfg.kbs; kb += size / 1000; log.push([Math.round(size / 1000), url.replace(/.*\//, '').slice(0, 40)]); await sleep(free + cfg.rtt - now);
  return r;
}
/* A new address for every picture on every run, so nothing comes out of the browser's memory. */
async function fresh(n, name, p) {
  const r = await p; if (name !== 'js/real-posters.js') return r;
  return new Response((await r.text()).replace('/mqdefault.jpg`', `/mqdefault.jpg?r=${n}\``), { headers: { 'content-type': 'text/javascript' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), run = new URL('run/', HERE).pathname;
  if (u.origin !== HERE.origin) return e.respondWith(carry(e, e.request.url));
  if (!u.pathname.startsWith(run)) return;
  const [n, ...rest] = u.pathname.slice(run.length).split('/'), name = rest.join('/') || 'index.html';
  e.respondWith(fresh(n, name, carry(e, new URL(cfg.after && AFTER.includes(name) ? 'after/' + name : name, cfg.after && AFTER.includes(name) ? HERE : ROOT).href, name)));
});
