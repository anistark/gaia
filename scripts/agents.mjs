// Plain text for readers that do not run the page, such as AI agents: llms.txt, one page per chosen year, and one of all myths.
// The globe needs a browser and draws on a canvas, so without these a script would see an empty page.
// Vite calls this on every build and while you develop. Nothing here is kept in the repository. It all comes from the data Gaia already has.
import fs from 'node:fs';
import { disputeOf } from '../src/disputed.js';
import { TRADITIONS, isAhead, mythWhen } from '../src/myths.js';
import { formatRoute } from '../src/route.js';
import { LAST, formatSpan, formatYear } from '../src/time.js';
import { wikiUrl } from '../src/wiki.js';

export const SITE = 'https://anistark.github.io/gaia/';
const CODE = 'https://github.com/anistark/gaia';
const read = (file) => JSON.parse(fs.readFileSync(new URL(`../public/data/${file}`, import.meta.url), 'utf8'));
const DATA_ENDS = 2024; // see inData in src/data.js

const steps = (from, to, by) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);
export const YEARS = [...steps(-3400, -100, 100), ...steps(100, 1700, 100), ...steps(1710, LAST - 1, 10), LAST];
const slug = (year) => `${Math.abs(year)}${year < 0 ? 'bc' : 'ad'}`;
const link = (text, url) => `[${text.replace(/[[\]]/g, '')}](${url.replaceAll('(', '%28').replaceAll(')', '%29')})`;
const place = (lat, lng) => `${Math.abs(lat).toFixed(1)}${lat < 0 ? 'S' : 'N'} ${Math.abs(lng).toFixed(1)}${lng < 0 ? 'W' : 'E'}`;
const gaia = (route) => SITE + formatRoute(route);
const lines = (...parts) => `${parts.flat().filter((p) => p !== null && p !== false).join('\n')}\n`;

const CAVEATS = [
  '- Old borders are estimates, and they get rougher the further back you go.',
  '- A place that is missing here has no state on record. It does not mean nobody lived there.',
];

function yearPage(year, i, borders, events) {
  const y = Math.min(year, DATA_ENDS);
  const states = borders.filter((p) => p.f <= y && p.t >= y).sort((a, b) => b.a - a.a);
  const reach = Math.max(1, Math.ceil(((YEARS[i + 1] ?? year) - (YEARS[i - 1] ?? year)) / 4));
  const best = (list, max) => list.sort((a, b) => b.s - a.s).slice(0, max).sort((a, b) => a.y - b.y);
  const near = best(events.filter((e) => !['person', 'monument', 'learning'].includes(e.k) && Math.abs(e.y - year) <= reach), 40);
  const alive = best(events.filter((e) => e.k === 'person' && e.e && e.y <= year && e.e >= year), 25);
  const event = (e, when) => `- ${when}: ${link(e.n, `https://www.wikidata.org/wiki/${e.i}`)}, ${e.k}, ${place(e.l, e.x)}, ${link('open in Gaia', gaia({ year: e.y, view: { lat: e.l, lng: e.x, zoom: 4 }, picked: { type: 'event', id: e.i } }))}`;
  const nav = [YEARS[i - 1] && link(`Earlier: ${formatYear(YEARS[i - 1])}`, `${slug(YEARS[i - 1])}.md`), YEARS[i + 1] && link(`Later: ${formatYear(YEARS[i + 1])}`, `${slug(YEARS[i + 1])}.md`), link('All years', 'index.md')].filter(Boolean).join(' | ');
  return lines(
    `# The world in ${formatYear(year)}`, '',
    link('See this year on the globe', gaia({ year, view: { lat: 25, lng: 60, zoom: 2 } })), '',
    CAVEATS, '',
    `## States and empires (${states.length})`, '',
    'Largest first: name, area, middle point, the years in which these borders held, Wikipedia, and a link that opens it on the globe.', '',
    states.map((p) => `- ${p.n}: ${Math.round(p.a).toLocaleString('en')} km², ${place(p.y, p.x)}, ${formatSpan(p.f, p.t)}${p.g ? ', an empire or alliance with its members listed on their own' : ''}${p.p ? `, part of ${p.p}` : ''}, ${link('Wikipedia', wikiUrl(p.w ?? p.n))}, ${link('Gaia', gaia({ year, view: { lat: p.y, lng: p.x, zoom: 4 }, picked: { type: 'spot', lat: p.y, lng: p.x } }))}${p.d ? `. Disputed. ${disputeOf(p.n).note}` : ''}`), '',
    near.length > 0 && [`## Events within ${reach} ${reach === 1 ? 'year' : 'years'}`, '', ...near.map((e) => event(e, formatYear(e.y))), ''].join('\n'),
    alive.length > 0 && ['## Known people alive that year', '', ...alive.map((e) => event(e, formatSpan(e.y, e.e))), ''].join('\n'),
    nav, '',
    'Borders: Cliopatria, Seshat Global History Databank, CC BY 4.0, simplified. Events: Wikidata, CC0.',
  );
}

const mythLine = (t) => (s) => `- ${s.name}: ${isAhead(s) ? 'still to come' : mythWhen(s)}${s.estimated ? ' (estimated)' : ''}${s.place ? `, ${s.place}` : ''}, ${link('Wikipedia', wikiUrl(s.wiki))}, ${link('Gaia', gaia({ year: isAhead(s) ? LAST : s.from, view: { lat: s.lat ?? t.home.lat, lng: s.lng ?? t.home.lng, zoom: 4 }, picked: { type: 'myth', t: t.id, id: s.id }, myths: new Set([t.id]) }))}`;

const mythsPage = () => lines(
  '# Myths and anime in Gaia', '',
  'These are stories laid over the real map. They are not history. Some of these beliefs are living religions today. "Estimated" means that nobody recorded a date and the year is Gaia\'s own guess.', '',
  TRADITIONS.map((t) => lines(
    `## ${t.name}${t.anime ? ' (anime set in real history)' : ''}`, '', `Id: \`${t.id}\`. ${t.order}`, '',
    t.sagas.length > 0 && [...t.sagas.map((g) => `- Story to slide through: ${link(g.name, gaia({ year: g.year ?? g.steps[0].year ?? g.from, view: { lat: g.home[0], lng: g.home[1], zoom: g.home[2] }, picked: { type: 'saga' }, myths: new Set([t.id]), saga: g.id }))}`), ''].join('\n'),
    t.realms.length > 0 && ['### Kingdoms', '', ...t.realms.map(mythLine(t)), ''].join('\n'),
    t.ages.map((a) => ['', `### ${a.title}`, '', ...a.stories.map(mythLine(t))].join('\n')),
  )),
);

const llms = () => lines(
  '# Gaia', '',
  '> A globe you can move through time. Pick any year from 10,000 BC to today, click anywhere, and read who lived there. Myths of ten traditions and five anime can be laid over real history.', '',
  'The globe itself needs a browser with JavaScript and WebGL. The pages below hold the same states, events and myths as plain text, and are made from the same data at every build. Article text is not copied here. Follow the Wikipedia links for that.', '',
  CAVEATS,
  '- Myths are never mixed with history. On the globe they are striped, and here they have a page of their own.', '',
  '## Plain text', '',
  `- ${link('All years', `${SITE}text/index.md`)}: one page per century from 3400 BC, and one per decade from 1700`,
  `- ${link('The world today', `${SITE}text/${slug(LAST)}.md`)}: an example of a year page. The address is the year and \`bc\` or \`ad\`, such as \`text/500bc.md\` or \`text/1790ad.md\``,
  `- ${link('Myths and anime', `${SITE}text/myths.md`)}: every story and kingdom of myth, with its years, place and source article`, '',
  '## Link to a place in time', '',
  'Any view of the globe has an address. Build one like this and give it to a person, or open it in a browser. Changing the part after `#` moves the globe without a reload.', '',
  `- \`${SITE}#/YEAR/LAT,LNG,ZOOMz\`: a year is a number with \`bc\` or \`ad\`, and zoom runs from about 1 (the whole globe) to 10`,
  `- \`${SITE}#/YEAR/LAT,LNG,ZOOMz/at/LAT,LNG\`: the same, with the card of whoever held that spot in that year`,
  `- \`...?myths=greek,norse\`: with myths ticked. The ids are ${TRADITIONS.map((t) => `\`${t.id}\``).join(', ')}`,
  `- Example: ${link('Rome in 100 BC', gaia({ year: -100, view: { lat: 41.9, lng: 12.5, zoom: 4 }, picked: { type: 'spot', lat: 41.9, lng: 12.5 } }))}`, '',
  '## Data', '',
  `- ${link('All states', `${SITE}data/borders/states.json`)}: JSON. \`n\` name, \`w\` Wikipedia title, \`f\` and \`t\` first and last year, \`a\` largest area in km², \`x\` and \`y\` longitude and latitude, \`g\` 1 for an empire or alliance. Negative years are BC, and there is no year 0`,
  `- ${link('Border files', `${SITE}data/borders/manifest.json`)}: which file holds which years. File 3 is \`data/borders/3.json\`, in TopoJSON, with the same property names`,
  `- ${link('Events', `${SITE}data/events.json`)}: JSON. \`i\` Wikidata id, \`k\` kind, \`n\` name, \`y\` year, \`e\` last year, \`x\` and \`l\` longitude and latitude, \`s\` how widely known it is`, '',
  '## Optional', '',
  `- ${link('Source code', CODE)}: MIT licence`,
  `- ${link('Sources and licences', `${CODE}#credits`)}: name Cliopatria (CC BY 4.0) when you reuse the borders`,
);

export function agentPages() {
  const borders = new Map();
  for (const { id } of read('borders/manifest.json')) {
    for (const { properties: p, type } of Object.values(read(`borders/${id}.json`).objects)[0].geometries) if (type) borders.set([p.n, p.f, p.t, p.x, p.y].join('|'), p);
  }
  const all = [...borders.values()];
  const events = read('events.json').filter((e) => e.y <= LAST);
  return new Map([
    ['llms.txt', llms()],
    ['text/index.md', lines('# The world, year by year', '', 'Every page lists the states of that year, the events around it and well known people who were alive. Take the nearest year, and open the globe for the exact one.', '', YEARS.map((y) => `- ${link(formatYear(y), `${slug(y)}.md`)}`), '', link('Myths and anime', 'myths.md'))],
    ['text/myths.md', mythsPage()],
    ...YEARS.map((y, i) => [`text/${slug(y)}.md`, yearPage(y, i, all, events)]),
  ]);
}

// The Vite plugin: writes the pages next to the site, and serves them while you develop.
export const forAgents = () => ({
  name: 'gaia-for-agents',
  generateBundle() {
    for (const [fileName, source] of agentPages()) this.emitFile({ type: 'asset', fileName, source });
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const file = req.url.split('?')[0].slice(1);
      if (file !== 'llms.txt' && !file.startsWith('text/')) return next();
      const page = agentPages().get(file);
      if (!page) return next();
      res.setHeader('Content-Type', `text/${file.endsWith('.md') ? 'markdown' : 'plain'}; charset=utf-8`);
      res.end(page);
    });
  },
});
