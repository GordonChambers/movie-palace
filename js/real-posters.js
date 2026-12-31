/* Shows a film's original poster where there is a free one, and otherwise the picture YouTube shows for its
   trailer, set into the painted poster. The painted poster sits underneath both, so it is what people see
   while a picture loads, or when it can't. The posters are in the posters folder. The trailer pictures come
   straight from YouTube each time: its rules say to name it as the source and not to keep or alter them. */
const realPoster = f => {
  const w = FREE_POSTERS[f.id];
  return w && { src: `posters/${f.id}.jpg`, page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(w[1])}`, why: WHY_FREE[w[2]] };
};
const POSTER_COUNT = FILMS.filter(realPoster).length;

/* Usually the first trailer's picture. These films have a better one on another of their trailers. */
const BETTER = { 'nosferatu': 'OXHsGhv2JDs', 'suspiria': 'wZ8FGO0fzcM', 'the-shining': 'OEQ78fVzgCY', 'wall-e': 'CZ1CATNbXg0', 'eternal-sunshine': 'euQTZEB6oNo', 'the-grand-budapest-hotel': 'GHJ7SMvfxoY', 'the-umbrellas-of-cherbourg': '7H-fl3njp5s', 'priscilla': 'ef7s9vmhln4' };
let stills = true;
const still = f => BETTER[f.id] || TRAILERS[f.id]?.[0];
const stillSrc = v => `https://i.ytimg.com/vi/${v}/mqdefault.jpg`;
document.addEventListener('securitypolicyviolation', e => { if (/ytimg/.test(e.blockedURI)) stills = false; });

function art(f, big) {
  const r = realPoster(f), v = still(f);
  if (!r && (!v || !stills)) return poster(f);
  if (!r) { const p = poster(f); return `<span class="poster still" style="${palCSS(palOf(f))};--y:${(f.gap / 3.4).toFixed(2)}%">${p}<span><img src="${stillSrc(v)}" data-film="${f.id}" width="320" height="180"${big ? '' : ' loading="lazy"'} decoding="async" alt="${big ? `A picture from the trailer for ${esc(f.title)}` : ''}"><i>YouTube</i></span></span>`; }
  return `<span class="poster real" style="${palCSS(palOf(f))}">${poster(f)}<img src="${r.src}"${big ? '' : ' loading="lazy"'} decoding="async" alt="${big ? `Original poster for ${esc(f.title)}` : ''}"></span>`;
}
const credit = f => {
  const r = realPoster(f);
  if (!r && stills && still(f)) return `<figcaption class="by">Picture from <a href="https://www.youtube.com/watch?v=${still(f)}" target="_blank" rel="noopener">a trailer on YouTube</a></figcaption>`;
  return r ? `<figcaption>Public domain poster, because ${r.why}. <a href="${r.page}" target="_blank" rel="noopener">See it on Wikimedia Commons</a></figcaption>` : '';
};

/* Image events don't bubble, so listen on the way down. */
document.addEventListener('load', e => settle(e.target), true);
/* Puts a loaded picture up. js/ahead.js passes its own copy as size when it has the picture before the page does. */
function settle(i, size = i) {
  if (i.matches?.('.still img')) return size.naturalWidth > 120 ? i.closest('.still').classList.add('here') : another(i);
  if (!i.matches?.('.real img')) return;
  const shape = size.naturalWidth / size.naturalHeight;
  if (shape < .6 || shape > .8) i.classList.add('whole');
  i.classList.add('here');
}
document.addEventListener('error', e => {
  if (e.target.matches?.('.still img')) return another(e.target);
  if (!e.target.matches?.('.real img')) return;
  e.target.closest('figure')?.querySelector('figcaption')?.remove();
  e.target.remove();
}, true);
/* When a trailer has been taken down YouTube sends a small grey picture instead. Try the film's other trailers. */
function another(i) {
  const list = TRAILERS[i.dataset.film]; let k = +(i.dataset.k || 0); if (stillSrc(list[k]) === i.src) k++; const v = stills && list[k];
  if (v) { i.dataset.k = k + 1; const a = i.closest('figure')?.querySelector('.by a'); if (a) a.href = `https://www.youtube.com/watch?v=${v}`; return i.src = stillSrc(v); }
  i.closest('figure')?.querySelector('.by')?.remove(); i.parentNode.remove();
}
