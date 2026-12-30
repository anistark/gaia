// Builds an index of notable events from Wikidata: title, date, place and type.
// The descriptions are not stored. The app reads them from Wikipedia when needed.
// Usage: npm run data:events
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/data/events.json');
const PARALLEL = 5; // Wikidata allows five queries at once per address

// `min` is the number of Wikipedia languages covering it, a rough measure of how well known it is.
const HERE = 'wdt:P625 ?c';
const AT = 'wdt:P276/wdt:P625 ?c';
const QUERIES = [
  { type: 'battle', cls: ['Q178561'], min: 14, place: HERE },
  { type: 'battle', cls: ['Q1261499'], min: 14, place: HERE },
  { type: 'siege', cls: ['Q188055'], min: 9, place: HERE },
  { type: 'war', cls: ['Q198', 'Q8465', 'Q831663', 'Q180684'], min: 15, place: HERE },
  { type: 'war', cls: ['Q198', 'Q8465', 'Q831663'], min: 25, place: AT },
  { type: 'politics', cls: ['Q131569', 'Q625298', 'Q864737'], min: 10, place: AT },
  { type: 'politics', cls: ['Q10931', 'Q124734', 'Q45382', 'Q6107280'], min: 10, place: HERE },
  { type: 'politics', cls: ['Q10931', 'Q124734', 'Q45382', 'Q51645', 'Q1140229'], min: 14, place: AT },
  { type: 'disaster', cls: ['Q7944', 'Q7692360', 'Q8065', 'Q168983', 'Q8070', 'Q3199915', 'Q3839081'], min: 14, place: HERE },
  { type: 'disaster', cls: ['Q44512', 'Q12184', 'Q168247', 'Q3199915'], min: 12, place: AT },
  { type: 'monument', heritage: true, min: 28, place: HERE },
  { type: 'learning', cls: ['Q3918', 'Q875538', 'Q7075', 'Q28564'], min: 45, place: HERE },
];

// People with this many Wikipedia languages are few, so starting from that count keeps the query quick.
const PERSON_RANKS = [[95, 110], [110, 130], [130, 170], [170, 1000]];

export function buildQuery(q) {
  const date = q.heritage || q.type === 'learning' ? ['P571'] : ['P585', 'P580'];
  const what = q.heritage
    ? '?e wdt:P1435 wd:Q9259 .'
    : `VALUES ?k { ${q.cls.map((c) => `wd:${c}`).join(' ')} } ?e wdt:P31 ?k .`;
  return `SELECT ?e ?c ?t ?r ?s ?a WHERE {
    ${what}
    ?e ${q.place} ; wikibase:sitelinks ?s . FILTER(?s >= ${q.min})
    { ${date.map((p) => `?e p:${p}/psv:${p} ?v .`).join(' } UNION { ')} }
    ?v wikibase:timeValue ?t ; wikibase:timePrecision ?r .
    ?a schema:about ?e ; schema:isPartOf <https://en.wikipedia.org/> .
  }`;
}

export function personQuery([from, to]) {
  return `SELECT ?e ?c ?t ?r ?d ?s ?a WHERE {
    hint:Query hint:optimizer "None" .
    ?e wikibase:sitelinks ?s . hint:Prior hint:rangeSafe true .
    FILTER(?s >= ${from} && ?s < ${to})
    ?e wdt:P31 wd:Q5 ; p:P569/psv:P569 ?v . ?v wikibase:timeValue ?t ; wikibase:timePrecision ?r .
    FILTER(YEAR(?t) < ${from >= 130 ? 1900 : 1700})
    ?e wdt:P19/wdt:P625 ?c .
    OPTIONAL { ?e wdt:P570 ?d }
    ?a schema:about ?e ; schema:isPartOf <https://en.wikipedia.org/> .
  }`;
}

// Wikidata's RDF counts 1 BC as year 0. We use the everyday form: -1 is 1 BC and there is no year 0.
export function parseDate(value, precision) {
  const m = /^([+-]?\d+)-(\d\d)-(\d\d)T/.exec(value);
  if (!m) return null;
  let [year, month, day] = m.slice(1).map(Number);
  if (precision >= 11) [year, month, day] = toJulian(year, month, day);
  if (year <= 0) year -= 1;
  return { year, month: precision >= 10 ? month : 0, day: precision >= 11 ? day : 0, approx: precision < 9 };
}

// Wikidata converts dates before October 1582 to the Gregorian calendar, but history books use the Julian one.
// Without this the Battle of Hastings lands on 20 October instead of the 14th.
export function toJulian(year, month, day) {
  if (year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)))) return [year, month, day];
  const y = month <= 2 ? year - 1 : year;
  const ahead = Math.floor(y / 100) - Math.floor(y / 400) - 2;
  const date = new Date(Date.UTC(2000, 0, 1));
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCDate(date.getUTCDate() - ahead);
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
}

async function ask(query, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch('https://query.wikidata.org/sparql', {
        method: 'POST',
        headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'history-globe-build/0.1' },
        body: new URLSearchParams({ query }),
        signal: AbortSignal.timeout(62_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()).results.bindings;
    } catch (err) {
      if (i === tries) throw err;
      await new Promise((r) => setTimeout(r, 3000 * i));
    }
  }
}

async function main() {
  const jobs = [
    ...QUERIES.map((q) => ({ type: q.type, name: `${q.type} ${q.cls?.[0] ?? 'heritage'}`, query: buildQuery(q) })),
    ...PERSON_RANKS.map((s) => ({ type: 'person', name: `people in ${s.join(' to ')} languages`, query: personQuery(s) })),
  ];
  const failed = [];
  const queue = [...jobs];
  const run = async () => {
    for (let job; (job = queue.shift()); ) {
      const t = Date.now();
      try {
        job.rows = await ask(job.query);
        console.log(`${job.name}: ${job.rows.length} rows, ${((Date.now() - t) / 1000).toFixed(1)}s`);
      } catch (err) {
        failed.push(job.name);
        console.log(`${job.name}: FAILED ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, run));

  // Merged in a fixed order, so the result does not depend on which query finished first.
  const found = new Map();
  for (const job of jobs) for (const row of job.rows ?? []) add(found, job.type, row);
  const events = [...found.values()].sort((a, b) => a.y - b.y || b.s - a.s || (a.i < b.i ? -1 : 1));
  await fs.writeFile(OUT, JSON.stringify(events));
  const tally = {};
  events.forEach((e) => (tally[e.k] = (tally[e.k] ?? 0) + 1));
  console.log(events.length, 'events', tally);
  if (failed.length) {
    console.error('Incomplete. Failed:', failed.join(', '));
    process.exitCode = 1;
  }
}

// Some events list several dates. Take the exact one first, then the earliest, then the most detailed.
export const betterDate = (a, b) =>
  a.approx - b.approx || a.year - b.year || (b.day > 0) - (a.day > 0) || (b.month > 0) - (a.month > 0) || a.month - b.month || a.day - b.day;

function add(found, type, row) {
  const precision = Number(row.r.value);
  const date = parseDate(row.t.value, precision);
  const at = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(row.c.value);
  if (!date || !at || precision < 7) return;
  const id = row.e.value.split('/').pop();
  const place = [Number(Number(at[1]).toFixed(3)), Number(Number(at[2]).toFixed(3))];
  const end = row.d ? parseDate(row.d.value, 9)?.year : undefined;
  const old = found.get(id);
  // The first type found wins. Of several places or death years, keep the lowest so every run agrees.
  const spot = old && (old.x - place[0] || old.l - place[1]) < 0 && old.k === type ? [old.x, old.l] : old && old.k !== type ? [old.x, old.l] : place;
  const best = old && betterDate(old.date, date) <= 0 ? old.date : date;
  const event = {
    i: id, k: old?.k ?? type,
    n: decodeURIComponent(row.a.value.split('/wiki/')[1]).replaceAll('_', ' '),
    y: best.year, x: spot[0], l: spot[1], s: Number(row.s.value),
  };
  if (best.month) event.m = best.month;
  if (best.day) event.d = best.day;
  if (best.approx) event.a = 1;
  const died = [old?.e, end].filter((y) => y !== undefined);
  if (died.length) event.e = Math.min(...died);
  Object.defineProperty(event, 'date', { value: best }); // kept out of the JSON
  found.set(id, event);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
