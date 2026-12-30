# Gaia

A globe you can move through time. Pick any year from 10,000 BC to today, click anywhere, and read who lived there and what life was like.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer, and an internet connection while the app runs.

```bash
npm install
npm run dev
```

Then open the address it prints.

## Use it

- **Travel in time:** drag the timeline, press play, or click the big year and type one.
- **Explore a place:** click a state, an event or any spot on the globe to read about it.
- **Search:** find an empire, event, person, place or year.
- **Change the view:** turn on 3D terrain, or choose what the map shows under Layers.
- **Share it:** the address bar always links to the year and place you are looking at. The camera button saves a picture.

| Key | What it does |
| --- | --- |
| `←` `→` | One year back or forward, ten with `Shift` |
| `Page Down` `Page Up` | 100 years back or forward |
| `/` | Search |

## Good to know

- Old borders are estimates, and they get rougher the further back you go.
- An empty area means no state is on record there. It does not mean nobody lived there.
- The satellite view shows the land as it is today.
- The live glass and water effects look best in Chrome and similar browsers.

## Credits

- **Borders:** [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria), Seshat Global History Databank, CC BY 4.0, simplified here. Today's borders are from [Natural Earth](https://www.naturalearthdata.com).
- **Peoples and cultures:** [historical-basemaps](https://github.com/aourednik/historical-basemaps) by André Ourednik and contributors, GPL-3.0, loaded from its own repository.
- **Events:** [Wikidata](https://www.wikidata.org), CC0.
- **Articles:** [Wikipedia](https://en.wikipedia.org). Text is CC BY-SA 4.0 and pictures have their own licences.
- **Imagery:** NASA Blue Marble, and [Sentinel-2 cloudless](https://s2maps.eu) by EOX, CC BY 4.0, with modified Copernicus Sentinel data 2016 and 2017.
- **Terrain:** [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) on AWS.
- **Fonts:** JetBrains Mono, and Dune Rise by Fontswan. Both SIL Open Font License 1.1.

## Licence

Gaia's own code is under the [GNU General Public License, version 3](LICENSE). You may use, change and share it. If you share a version of it, changed or not, you have to pass on its source code under the same licence. The data, images and fonts listed above keep their own licences.

Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).
