# Contributing to Gaia

Thanks for helping. Gaia is plain JavaScript with [MapLibre GL JS](https://maplibre.org) for the globe and [Vite](https://vite.dev) to run and build it. There is no framework and no server.

## Set up

You need [Node.js](https://nodejs.org) 26 or newer, [pnpm](https://pnpm.io/installation) and [just](https://just.systems). `just` on its own lists every command.

```bash
just install
just dev
```

Each `just` command runs a pnpm one, so you can also use pnpm directly.

| just | pnpm | What it does |
| --- | --- | --- |
| `just install` | `pnpm install` | Gets the packages Gaia needs |
| `just dev` | `pnpm dev` | Runs the app and reloads it as you edit |
| `just test` | `pnpm test` | Checks the date, text, myth and link logic |
| `just check-myths` | `pnpm check:myths` | Checks every myth article and place against Wikipedia |
| `just build` | `pnpm build` | Makes a static site in `dist/` that any web host can serve |
| `just preview` | `pnpm preview` | Serves that build so you can try it |
| `just borders <file>` | `pnpm data:borders <file>` | Rebuilds the borders |
| `just events` | `pnpm data:events` | Rebuilds the events |
| `just shapes` | `pnpm data:shapes` | Redraws the kingdoms of myth |

Add packages with `pnpm add`. pnpm does not let a package run code while it installs unless `pnpm-workspace.yaml` allows it.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/main.js` | Connects everything, holds the current state, runs search |
| `src/globe.js` | Map behaviour, border fades, stars and sunlight |
| `src/mapstyle.js` | The look of the map: colours, borders, lettering and markers |
| `src/timeline.js`, `src/pin.js` | The timeline and its pin |
| `src/myths.js`, `src/mythlayer.js` | The myths with their dates, and the checklist and timeline bands that show them |
| `src/anime.js` | Anime set in real history, with scenes, years and stories to slide through |
| `src/realms.js` | The kingdoms of myth, how they changed, and the stories to slide through |
| `src/shapes.json` | The land of those kingdoms. `scripts/build-shapes.mjs` writes it, so never edit it by hand |
| `src/geo.js` | Distance, area, and whether a point lies in a shape |
| `src/conflicts.js`, `src/reviews.js` | Finds places that two traditions claim at once, and the decisions people made about them |
| `src/time.js` | Year maths, the timeline scale and how far it stretches, eras and date text |
| `src/panel.js`, `src/wiki.js` | The details card and reading Wikipedia |
| `src/data.js`, `src/places.js` | Borders, events, peoples and regions |
| `src/route.js` | Shareable links, such as `#/100bc/22.00,79.00,2.2z?myths=greek,norse` |
| `src/fix.js` | The live coordinates |
| `src/picture.js` | Saving a picture |
| `src/brand.js`, `src/glass.js` | The water lettering and the glass effect |
| `src/dom.js` | A small helper that builds page elements |
| `src/style.css`, `src/cursors/` | Page styles and mouse pointers |
| `src/logic.test.js` | The tests |
| `public/logo.svg` | The logo |
| `public/logo-clear.svg` | The logo without its black tile, for dark backgrounds only |
| `public/favicon.svg`, `public/favicon.ico` | The browser tab icon, with plain rings because runes blur when small |
| `public/apple-touch-icon.png` | The logo for iPhone home screens |
| `public/data/` | Generated border and event files |
| `scripts/` | The scripts that generate them, and the myth check |

## Rules that are easy to miss

- Years are whole numbers. Negative means BC, and there is no year 0. Use the helpers in `src/time.js` instead of adding years by hand.
- Do not store article text. Read it live from Wikipedia, and add it to the page as text, never as HTML.
- Every myth has a year and a source for it. If nobody recorded a date, start the source with `~` and give the reason for your guess, and the page marks it "estimated". Never pass a guess off as a traditional date. Leave the place out when nobody knows it. Run `just check-myths` after a change. A myth may have any year, however far back. The timeline stretches to hold it as soon as its tradition is ticked, so there is no range to change. It always ends in the present year, so a myth set after that only gets a card.
- A kingdom of myth gets a shape only if a source says how far it reached, or at least names places to draw it around. Say which lines are a guess. Without a shape it is a circle. Put its points in `scripts/build-shapes.mjs`, run `just shapes`, then name the shape in `src/realms.js` with the words it follows and where they come from: `(Wikipedia, Article)`, or the text itself, such as `(Mahabharata, Adi Parva 140)`. Section numbers follow the English translations on Project Gutenberg: Ganguli for the Mahabharata, Griffith for the Ramayana, Dutt for the Vishnu Purana, Butler for the Iliad and the Odyssey, Seaton for the Argonautica, Crawley for Thucydides, Falconer for Strabo, Shilleto for Pausanias, Spillan for Livy, Mackail for the Aeneid, Laing for the Saga of Harald Fairhair, Elton for Saxo and Hall for Beowulf. Dionysius of Halicarnassus follows Cary, on LacusCurtius. The Ynglinga saga follows Laing, on Wikisource. The Hervarar saga and the Tale of Ragnar's Sons follow the Old Norse on heimskringla.no, and the Sögubrot follows it on snerpa.is. The Shu King follows Legge, the Kojiki Chamberlain and the Nihongi Aston, all on Wikisource, where Sima Qian is read in Chinese. The Annals of the Four Masters and Keating follow the translations on CELT, the Shabaka Stone the one on attalus.org. Diodorus and Plutarch follow LacusCurtius, the Táin follows Dunn on Project Gutenberg. The Sumerian King List and Gilgamesh and Aga follow the Electronic Text Corpus of Sumerian Literature. The Annals of Cuauhtitlan and the Florentine Codex are read in the passages translated at pages.ucsd.edu, and Bancroft on Project Gutenberg. Plato follows Jowett, also there, and Apollodorus follows Frazer on theoi.com. If a text names a land without a border, say in the edge note that the line is a guess. Without a source it stays a circle. When a kingdom grows or splits, add another entry with its own years. When one ends in the year the next begins, only the next one shows in that year.
- Stripes mean myth or anime. Do not use them for anything real.
- Anime goes in `src/anime.js` and needs a story set in real years and places. Give the season or say that only the manga has it, and say where the records differ. No spoilers: name the place and the event, never who dies, who wins or how it ends. It never takes part in conflicts.
- A conflict between myths is settled by a person, never by a script or an AI. Settle it on its card, press "Copy for the project", paste the line into `src/reviews.js` and open a pull request. If a conflict gains or loses a myth, its old review no longer counts and the tests ask for a new one.
- Do not edit `public/data/` by hand. Change the script and rebuild.
- Every data source needs its credit in the README, in the About window, on the map and in saved pictures. Check the licence before adding a new one.
- Keep `License.txt` next to the Dune Rise font. Its licence requires it.
- The coordinates and the name are drawn twice, once on the page and once in saved pictures. Change both.

## Rebuild the data

Borders: download and unzip `cliopatria.geojson.zip` from [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria), then run:

```bash
just borders /path/to/cliopatria.geojson
```

Events come straight from Wikidata:

```bash
just events
```

## Disputed land

`src/disputed.js` holds the text and the years for the disputed parts of Kashmir. `scripts/disputed.mjs` cuts their shapes out of the border data, and `just borders` runs it at the end. Name a source for every date, and keep the wording neutral about who is right.

## Text for agents

`scripts/agents.mjs` writes `llms.txt` and the pages in `text/` from the map data. Vite runs it on every build, and `just dev` serves them too. Nothing is kept in the repository.

## Deploy

`.github/workflows/deploy.yml` tests, builds and publishes the site to GitHub Pages. It runs on every push to `main`, so anything merged there goes live once the tests and the build pass. Maintainers can also start it by hand from the Actions tab. In a fork, turn on Pages first (Settings, Pages, Source: GitHub Actions).

The live site counts visits with Google Analytics, through the Google Tag Manager container named in `index.html`. It only loads on `anistark.github.io`, so local runs and forks send nothing. To count visits to your own copy, change the address and the container there.

## Licence

Gaia's code is under the [MIT License](LICENSE). By sending a change you agree to share it under the same licence. Only add code and packages whose licence allows that, so no GPL code.

## Before you send a change

1. Run `just test` and `just build`.
2. Try it at desktop and phone size, over dark sea and over bright land.
3. Check that it works with the keyboard and with reduced motion turned on.
4. Keep each change to one topic, and say what it does and why. Add a screenshot if it changes the look.
