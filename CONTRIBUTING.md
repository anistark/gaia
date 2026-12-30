# Contributing to Gaia

Thanks for helping. Gaia is plain JavaScript with [MapLibre GL JS](https://maplibre.org) for the globe and [Vite](https://vite.dev) to run and build it. There is no framework and no server.

## Set up

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the app and reloads it as you edit |
| `npm test` | Checks the date, text and link logic |
| `npm run build` | Makes a static site in `dist/` that any web host can serve |
| `npm run preview` | Serves that build so you can try it |

## Where things are

| Path | What it holds |
| --- | --- |
| `src/main.js` | Connects everything, holds the current state, runs search |
| `src/globe.js` | Map behaviour, border fades, stars and sunlight |
| `src/mapstyle.js` | The look of the map: colours, borders, lettering and markers |
| `src/timeline.js`, `src/pin.js` | The timeline and its pin |
| `src/time.js` | Year maths, eras and date text |
| `src/panel.js`, `src/wiki.js` | The details card and reading Wikipedia |
| `src/data.js`, `src/places.js` | Borders, events, peoples and regions |
| `src/route.js` | Shareable links, such as `#/100bc/22.00,79.00,2.2z` |
| `src/fix.js` | The live coordinates |
| `src/picture.js` | Saving a picture |
| `src/brand.js`, `src/glass.js` | The water lettering and the glass effect |
| `src/dom.js` | A small helper that builds page elements |
| `src/style.css`, `src/cursors/` | Page styles and mouse pointers |
| `src/logic.test.js` | The tests |
| `public/data/` | Generated border and event files |
| `scripts/` | The scripts that generate them |

## Rules that are easy to miss

- Years are whole numbers. Negative means BC, and there is no year 0. Use the helpers in `src/time.js` instead of adding years by hand.
- Do not store article text. Read it live from Wikipedia, and add it to the page as text, never as HTML.
- Do not edit `public/data/` by hand. Change the script and rebuild.
- Every data source needs its credit in the README, in the About window, on the map and in saved pictures. Check the licence before adding a new one.
- Keep `License.txt` next to the Dune Rise font. Its licence requires it.
- The coordinates and the name are drawn twice, once on the page and once in saved pictures. Change both.

## Rebuild the data

Borders: download and unzip `cliopatria.geojson.zip` from [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria), then run:

```bash
npm run data:borders -- /path/to/cliopatria.geojson
```

Events come straight from Wikidata:

```bash
npm run data:events
```

## Deploy

`.github/workflows/deploy.yml` tests, builds and publishes the site to GitHub Pages. It never runs on its own. Maintainers turn on Pages once (Settings, Pages, Source: GitHub Actions), then start it from the Actions tab.

## Licence

Gaia's code is under the [MIT License](LICENSE). By sending a change you agree to share it under the same licence. Only add code and packages whose licence allows that, so no GPL code.

## Before you send a change

1. Run `npm test` and `npm run build`.
2. Try it at desktop and phone size, over dark sea and over bright land.
3. Check that it works with the keyboard and with reduced motion turned on.
4. Keep each change to one topic, and say what it does and why. Add a screenshot if it changes the look.
