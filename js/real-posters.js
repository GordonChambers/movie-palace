/* Shows a film's original poster where there is a free one. The painted poster sits underneath, so it is what
   people see while the real one loads, or where there isn't one. The pictures are in the posters folder. */
const realPoster = f => {
  const w = FREE_POSTERS[f.id];
  return w && { src: `posters/${f.id}.jpg`, page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(w[1])}`, why: WHY_FREE[w[2]] };
};
const POSTER_COUNT = FILMS.filter(realPoster).length;

function art(f, big) {
  const r = realPoster(f);
  if (!r) return poster(f);
  return `<span class="poster real" style="${palCSS(palOf(f))}">${poster(f)}<img src="${r.src}"${big ? '' : ' loading="lazy"'} decoding="async" alt="${big ? `Original poster for ${esc(f.title)}` : ''}"></span>`;
}
const credit = f => {
  const r = realPoster(f);
  return r ? `<figcaption>Public domain poster, because ${r.why}. <a href="${r.page}" target="_blank" rel="noopener">See it on Wikimedia Commons</a></figcaption>` : '';
};

/* Image events don't bubble, so listen on the way down. */
document.addEventListener('load', e => {
  const i = e.target;
  if (!i.matches?.('.real img')) return;
  const shape = i.naturalWidth / i.naturalHeight;
  if (shape < .6 || shape > .8) i.classList.add('whole');
  i.classList.add('here');
}, true);
document.addEventListener('error', e => {
  if (!e.target.matches?.('.real img')) return;
  e.target.closest('figure')?.querySelector('figcaption')?.remove();
  e.target.remove();
}, true);
