# The film writer

Drafts entries for the site through [OpenRouter](https://openrouter.ai), and compares models side by side first. It only writes drafts. Nothing here changes the site, and none of it is served with the site on Vercel.

Code does the facts: title, year, director, cast, credits, minutes and country come from the film's Wikipedia page, and the IMDb and Rotten Tomatoes pages and black and white from Wikidata. The model writes the synopsis and the short description, and picks the room, moods, stories, looks, occasions, time, place, keywords, emblem and backdrop from the site's own lists. For a romance it also writes the couple for that room's quiz, and for science fiction the film's place on that room's chart. Code then checks every pick against those lists, counts the words, and points out names that aren't on the Wikipedia page and lines copied from it. A draft with a real fault goes back to the model once.

Wikipedia lets a stranger read only so many pages a minute. When it says to wait, the script waits and carries on.

It can't tell whether a synopsis gives the ending away, so read each one. It never supplies a trailer: find one and play it on the site first. A film's page won't open without one. A keyword the site doesn't have yet, a new emblem, and a free poster's picture file are also added by hand.

## On a phone or any browser

1. On OpenRouter, buy a little credit and create an API key with a credit limit on it, such as US$2.
2. In this project on GitHub, open **Settings**, then **Secrets and variables**, then **Actions**, then **New repository secret**. The name is `OPENROUTER_API_KEY` and the secret is the key.
3. Open **Actions**, then **Film writer**, then **Run workflow**. Pick what to do and press the green button.
4. Open the run when it finishes. The results are on its summary page, and `film-writer-results` there holds the same as a page, `compare.html`.

This project is public, so anyone can read a run's results. The key can't be read by anyone, and only people who can change this project can start a run.

## On a computer

Needs Node 20 or newer and nothing else. Set `OPENROUTER_API_KEY` in the terminal, never in a file here.

    node writer/write.mjs compare --practice          free, with made-up answers
    node writer/write.mjs compare                     ten films from the site, every model that is on
    node writer/write.mjs compare --films=alien,heat --models=deepseek,kimi --max=0.20
    node writer/write.mjs draft "The Dish (2000)"     drafts one film; paste a Wikipedia address if the title is shared
    node writer/write.mjs facts                       free; checks the fact reading against the films on the site
    node --test writer/test.mjs                       free; tests the script itself

Results go in `writer/out`.

## Changing it

- `models.json`: the models, which one drafts (`draftWith`, Claude Sonnet 5.6 since 31 December 2026), the ten test films, the finished entries used as examples, how hard the models think, and the spending limit for a run. `contact` is empty: Wikipedia asks scripts to say who runs them, so before drafting hundreds of films put the site's address there.
- `style.md`: what the models are told about the writing. `style-haiku.md` is Claude Haiku's own version, stricter about giving plots away.
