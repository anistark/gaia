// Cuts the disputed parts of Kashmir out of the states that hold them, so the map can show them as disputed.
// build-borders.mjs runs this at the end. On its own: node scripts/disputed.mjs
//
// Every shape comes from Cliopatria itself:
//   PoK         the part of Jammu and Kashmir, as it was in 1947, that later lies in Pakistan
//   Aksai Chin  land that turns up in China in 1963, east of Ladakh. Shown from the war of 1962
//   Shaksgam    land that turns up in China in 1963, north of the Karakoram
// Cliopatria moves the border on the Siachen Glacier in 1987. India took it in 1984, so that change comes three years earlier here.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature } from 'topojson-client';
import { DISPUTED } from '../src/disputed.js';
import { area, contains } from '../src/geo.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/data/borders');
const PAKISTAN = 'Islamic Republic of Pakistan';
const CHINA = "People's Republic of China";
const INDIA = 'Republic of India';
const OLD_STATE = 'Kashmir and Jammu';
const CHALK = 12; // the colour in src/mapstyle.js that no state has
const CRUMB = 1000; // km². Smaller pieces only exist because two borders were simplified apart.

const json = async (file) => JSON.parse(await fs.readFile(path.join(DIR, file), 'utf8'));
const pieces = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((coordinates) => ({ type: 'Polygon', coordinates }));
const shape = (geometry) => ({ type: 'Feature', properties: {}, geometry });

export async function carveDisputed() {
  const { default: mapshaper } = await import('mapshaper');
  const { default: polylabel } = await import('polylabel');
  const run = async (command, input) => {
    const out = await mapshaper.applyCommands(`-i in.json ${command} -o out.json format=geojson`, Object.fromEntries(Object.entries(input).map(([k, v]) => [k, JSON.stringify(v)])));
    const g = JSON.parse(out['out.json']);
    return g.features ? g.features[0]?.geometry : g.geometries[0];
  };
  const cut = async (how, from, by) => pieces(await run(`-${how} by.json`, { 'in.json': shape(from), 'by.json': shape(by) }));
  const join = (list) => run('-dissolve2', { 'in.json': { type: 'FeatureCollection', features: list.map(shape) } });

  const spans = (await json('manifest.json')).filter((m) => m.to >= 1947);
  const files = [];
  for (const span of spans) {
    const topo = await json(`${span.id}.json`);
    files.push({ ...span, features: feature(topo, Object.values(topo.objects)[0]).features });
  }
  const all = files.flatMap((f) => f.features);
  if (all.some((f) => f.properties.d)) return console.log('The disputed land is already cut out');
  const row = (name, year) => {
    const found = all.find((f) => f.properties.n === name && !f.properties.g && f.properties.f <= year && f.properties.t >= year);
    if (!found) throw new Error(`No border of ${name} in ${year}`);
    return found.geometry;
  };

  // Where each disputed part lies, in every stretch of years in which it kept its shape.
  const old = row(OLD_STATE, 1947);
  const north = (g) => contains({ type: 'Polygon', coordinates: [[[74, 34], [80, 34], [80, 38], [74, 38], [74, 34]]] }, ...g.coordinates[0][0]);
  const pok = async (year) => {
    const inside = await cut('clip', row(PAKISTAN, year), old);
    const outside = await cut('erase', row(PAKISTAN, year), old);
    return join([...inside.filter((g) => area(g) >= CRUMB), ...outside.filter((g) => area(g) < CRUMB && north(g))]);
  };
  const fresh = await cut('erase', row(CHINA, 1963), row(CHINA, 1962));
  const piece = (lng, lat) => fresh.find((g) => contains(g, lng, lat));
  const later = async (g) => (await cut('clip', g, row(CHINA, 1987))).sort((a, b) => area(b) - area(a))[0];
  const [aksai, shaksgam] = [piece(79.6, 35.2), piece(76.6, 36.1)];
  const parts = [
    ['PoK', 1947, 1962, await pok(1948)], ['PoK', 1963, 1983, await pok(1963)], ['PoK', 1984, 2024, await pok(1987)],
    ['Aksai Chin', 1962, 1983, aksai], ['Aksai Chin', 1984, 2024, await later(aksai)],
    ['Shaksgam', 1963, 1983, shaksgam], ['Shaksgam', 1984, 2024, await later(shaksgam)],
  ].map(([label, f, t, geometry]) => {
    const { n, l, w } = DISPUTED.find((d) => d.l === label);
    const [x, y] = polylabel(pieces(geometry).sort((a, b) => area(b) - area(a))[0].coordinates, 0.05);
    return { type: 'Feature', geometry, properties: { n, l, d: 1, f, t, a: Math.round(area(geometry)), w, c: CHALK, x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) } };
  });
  const partsIn = (year) => parts.filter((p) => p.properties.f <= year && p.properties.t >= year);

  // The states that hold them, without them.
  const changed = new Map();
  const without = async (f) => {
    const p = { ...f.properties };
    if ([PAKISTAN, CHINA, INDIA].includes(p.n)) {
      if (p.t === 1986) p.t = 1983;
      if (p.f === 1987) p.f = 1984;
    }
    const holds = { [PAKISTAN]: ['PoK'], [CHINA]: ['Aksai Chin', 'Shaksgam'], [OLD_STATE]: p.t === 1947 ? ['PoK'] : [] }[p.n] ?? [];
    let rest = pieces(f.geometry);
    for (const part of partsIn(p.f).filter((d) => holds.includes(d.properties.l))) {
      const kept = [];
      for (const g of rest) kept.push(...(await cut('erase', g, part.geometry)));
      rest = p.n === OLD_STATE ? kept.filter((g) => area(g) >= CRUMB) : kept;
    }
    if (!holds.length || !partsIn(p.f).length) return { ...f, properties: p };
    const geometry = await join(rest);
    return { type: 'Feature', geometry, properties: { ...p, a: Math.round(area(geometry)) } };
  };
  const key = (f) => JSON.stringify(f.properties);
  for (const f of all) if ([PAKISTAN, CHINA, INDIA, OLD_STATE].includes(f.properties.n) && f.properties.t >= 1947 && !changed.has(key(f))) changed.set(key(f), await without(f));

  for (const file of files) {
    const next = file.features.map((f) => changed.get(key(f)) ?? f);
    const have = new Set(next.map(key));
    for (const f of [...changed.values(), ...parts]) if (f.properties.f <= file.to && f.properties.t >= file.from && !have.has(key(f))) next.push(f);
    const out = await mapshaper.applyCommands('-i in.json -o out.json format=topojson quantization=100000', { 'in.json': JSON.stringify({ type: 'FeatureCollection', features: next }) });
    await fs.writeFile(path.join(DIR, `${file.id}.json`), out['out.json']);
  }

  const states = await json('states.json');
  const largest = (list) => list.map((f) => f.properties).reduce((a, b) => (b.a > a.a ? b : a));
  for (const n of [PAKISTAN, CHINA]) states.find((s) => s.n === n).a = largest([...changed.values()].filter((f) => f.properties.n === n)).a;
  for (const { n, w } of DISPUTED) {
    const mine = parts.filter((p) => p.properties.n === n);
    const { a, x, y } = largest(mine);
    states.push({ n, w, f: mine[0].properties.f, t: 2024, a, g: 0, peak: 2024, x, y });
  }
  await fs.writeFile(path.join(DIR, 'states.json'), JSON.stringify(states));
  for (const { properties: p } of parts) console.log(`${p.l}, ${p.f} to ${p.t}: ${p.a} km²`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await carveDisputed();
