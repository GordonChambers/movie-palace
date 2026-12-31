# The Perilune

A movie browsing site set in a black and gold art deco hotel. Pick words or search, then ride a lift to one of twelve themed floors. 170 films, and a stickman you can throw.

Plain HTML, CSS and JavaScript, with no build step. Open `index.html` through any web server.

- The hotel on the front page is drawn in 3D with [three.js](https://threejs.org) 0.160.0 (MIT, licence in `js/three-LICENSE.txt`). Where a device can't draw 3D, pictures of it show and everything still works.
- The Eras page is a cinema whose screen, picture and audience change with each decade.
- Facts and credits were read on each film's Wikipedia page. Moods, stories, keywords, descriptions and synopses are this site's own.
- 44 films show their original poster, which Wikimedia Commons lists as public domain. Each film's page links to its source. The rest are drawn by the site around a picture from the film's trailer.
- Trailers and their pictures come from YouTube each time. None are stored here.
- Pages open quickly because the site loads ahead (`js/ahead.js`): a few pictures behind the links on screen, all of them for a link someone points at, and the 3D hotel. It starts once the first page has settled, loads nothing early with data saver on, and never loads trailers early.
- Between pages a circle closes and opens (`js/iris.js`). It starts closing at the press, not the click, and opens again if the press turns into a drag or a scroll.
- Each film page links to that film on IMDb and Rotten Tomatoes (`js/elsewhere.js`). They are links only: no scores or logos are shown.
- A film's details show above or below its poster, never over the films either side (`js/details.js`, `css/details.css`) when the mouse rests on it, when the keyboard reaches it, or on the first touch. The second touch opens the film. It finds posters by their `#film-` links, so new pages need nothing extra, and it loads nothing.
- The stickman lands by how fast he falls: on his feet, then in a way of his own for each costume, then in a heap. Touch him and each of his 37 costumes has a game (`js/stick-play.js`). Links and buttons always come before the game. `stickman.html` is a page for trying every costume, landing and game, and it checks them all. It isn't in the menu.
- The wishlist (`js/wishlist.js`, `css/wishlist.css`) is for films to see some day. Lists are saved in the visitor's own browser under `argent-wishlists`, and nothing is sent anywhere. The site used to be called The Argent, and everything it saves in browsers still has a name starting `argent-`: keep those names, or people lose their lists. Any new film card should be wrapped in `WISH.pin(film, html)` so it gets its heart.

## New films

`writer/` holds a script that drafts film entries through OpenRouter and compares models side by side. It only writes drafts and is started by hand (`.github/workflows/film-writer.yml`). See `writer/README.md`.

## Hosting

The site is served as it stands, from the top folder of `main`. GitHub Pages does that by itself. `vercel.json` tells Vercel the same: no framework, nothing to install, nothing to build. It also lets browsers keep pictures, and any css or js file asked for with a `?v=` number, for a day, so raise that number whenever a file changes.
