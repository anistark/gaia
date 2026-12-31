<img src="public/logo.svg" width="128" alt="Gaia logo: two stone rings engraved with runes, around the Earth">

# Gaia

A globe you can move through time. Pick any year from 10,000 BC to today, click anywhere, and read who lived there and what life was like. Add myths, and the timeline stretches as far as they go.

**[Open Gaia](https://anistark.github.io/gaia/)**

[![India from 330 BC to 2026: empires and kingdoms appear, grow, shrink and disappear as the years pass](assets/gaia-india.gif)](https://anistark.github.io/gaia/)

## Run it

You need [Node.js](https://nodejs.org) 26 or newer, [pnpm](https://pnpm.io/installation), [just](https://just.systems), and an internet connection while the app runs.

```bash
just install
just dev
```

Then open the address it prints.

## Use it

- **Travel in time:** drag the timeline, press play, or click the big year and type one.
- **Explore a place:** click a state, an event or any spot on the globe to read about it.
- **Search:** find an empire, event, person, place or year.
- **Lay myths over history:** the star button lists ten traditions, such as Greek, Norse and Indian. Tick any of them and their stories and kingdoms appear on the globe and the timeline, in stripes, on top of the real ones.
- **Add anime set in real history:** the same button lists Vinland Saga, Kingdom, The Elusive Samurai, The Rose of Versailles and Golden Kamuy. Their scenes appear at their years and places, over the real borders. The cards do not give the plot away, and the Wikipedia article stays closed until you open it.
- **Slide through a story:** pick the Mahabharata, the Greek age of heroes, the road from Aeneas to the last king of Rome, or the Norse saga kings. The timeline zooms in on those years, and you can watch kingdoms grow, split and fall. The Ramayana shows Rama's journey from Ayodhya to Lanka instead, because tradition gives it no years.
- **Settle conflicts:** when two ticked traditions claim the same place in the same years, it turns red with a lock. Open it, read both accounts and decide. Your decision stays in your browser.
- **Change the view:** turn on 3D terrain, or choose what the map shows under Layers.
- **Share it:** the address bar always links to the year and place you are looking at. The camera button saves a picture.

| Key | What it does |
| --- | --- |
| `←` `→` | One year back or forward, ten with `Shift`. More outside recorded history |
| `Page Down` `Page Up` | 100 years back or forward |
| `/` | Search |
| `Esc` | Close the open menu, then the card |

## Good to know

- Old borders are estimates, and they get rougher the further back you go.
- The parts of Kashmir that Pakistan and China hold are shown as disputed: PoK from 1947, Aksai Chin from 1962 and the Shaksgam valley from 1963. Click one to see how it changed. The shapes are cut out of the same border data, so they are rough.
- An empty area means no state is on record there. It does not mean nobody lived there.
- Many myths have a date in their own tradition, and the card names the source. Where nobody recorded one, the year is a guess and is marked "estimated".
- The timeline always ends in the present year. The small rings next to +100 take you there. A myth that is still to come, such as Kalki, has a card but no place on the line.
- The timeline grows when a ticked myth is older than 10,000 BC, and shrinks back when you untick it. Indian myths reach back to 3.9 million BC. Out there the line is dashed, the steps are bigger, and only myths show, because no map covers those years.
- The places of myths come from tradition. Some of these beliefs are living religions today.
- No old map shows a kingdom of myth. Each land is drawn from the words of a source. The card tells you which words, and which lines are a guess. It is a drawing, not a recorded border.
- The satellite view shows the land as it is today.
- Scripts and AI agents can read Gaia as plain text. Start at [llms.txt](https://anistark.github.io/gaia/llms.txt).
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

Gaia's own code is under the [MIT License](LICENSE). You may use, change and share it, also commercially, as long as you keep the copyright and licence notice. The data, images and fonts listed above keep their own licences.

Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).
