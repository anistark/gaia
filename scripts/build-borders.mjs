// Turns the Cliopatria dataset into small files the browser can load on demand.
// Usage: just borders /path/to/cliopatria.geojson
//
// Output, in public/data/borders:
//   manifest.json   which file covers which years
//   states.json     one row per state, used for search and "World now"
//   <n>.json        TopoJSON with every border valid at some point in that span
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carveDisputed } from './disputed.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/data/borders');
const MAX_POINTS = 260_000; // before simplification, per file
const WORKERS = 4;

if (!isMainThread) {
  const { default: mapshaper } = await import('mapshaper');
  parentPort.on('message', async ({ id, json }) => {
    const out = await mapshaper.applyCommands(
      '-i in.json -simplify interval=2500 keep-shapes -o out.json format=topojson quantization=100000',
      { 'in.json': json },
    );
    await fs.writeFile(path.join(OUT, `${id}.json`), out['out.json']);
    parentPort.postMessage({ id, bytes: out['out.json'].length });
  });
} else {
  await main();
}

async function main() {
  const { default: polylabel } = await import('polylabel');
  const input = process.argv[2];
  if (!input || !existsSync(input)) {
    console.error('Pass the path to cliopatria.geojson');
    process.exit(1);
  }
  const raw = JSON.parse(await fs.readFile(input, 'utf8'));

  const rows = raw.features
    .filter((f) => f.geometry)
    .map((f) => {
      const p = f.properties;
      const group = p.Type === 'RELATION';
      return {
        name: p.Name.replace(/^\((.*)\)$/, '$1').trim(),
        from: Number(p.FromYear),
        to: Number(p.ToYear),
        area: Math.round(Number(p.Area)),
        wiki: p.Wikipedia || '',
        group,
        partOf: (p.MemberOf || '').split(';')[0].replace(/^\(|\)$/g, '').trim(),
        geometry: f.geometry,
        points: countPoints(f.geometry.coordinates),
        bbox: bboxOf(f.geometry),
        label: labelPoint(f.geometry, polylabel),
      };
    });

  const colour = assignColours(rows);
  const spans = splitYears(rows);
  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });

  const jobs = spans.map(({ from, to, members }, id) => ({
    id,
    json: JSON.stringify({
      type: 'FeatureCollection',
      features: members.map((r) => ({
        type: 'Feature',
        geometry: r.geometry,
        properties: {
          n: r.name,
          f: r.from,
          t: r.to,
          a: r.area,
          w: r.wiki === r.name ? undefined : r.wiki,
          g: r.group ? 1 : undefined,
          p: r.partOf && r.partOf !== r.name ? r.partOf : undefined,
          c: colour.get(r.name),
          x: r.label[0],
          y: r.label[1],
        },
      })),
    }),
  }));
  const total = await runPool(jobs);

  await fs.writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify(spans.map(({ from, to }, id) => ({ id, from, to }))),
  );
  const states = summarise(rows);
  await fs.writeFile(path.join(OUT, 'states.json'), JSON.stringify(states));
  console.log(`${spans.length} files, ${(total / 1e6).toFixed(1)} MB, ${states.length} states`);
  await carveDisputed();
}

function countPoints(c) {
  return typeof c[0] === 'number' ? 1 : c.reduce((n, k) => n + countPoints(k), 0);
}

function polygonsOf(g) {
  return g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
}

function bboxOf(g) {
  const b = [180, 90, -180, -90];
  for (const poly of polygonsOf(g))
    for (const [x, y] of poly[0]) {
      if (x < b[0]) b[0] = x;
      if (y < b[1]) b[1] = y;
      if (x > b[2]) b[2] = x;
      if (y > b[3]) b[3] = y;
    }
  return b;
}

function ringArea(ring) {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    s += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  const mid = ring.reduce((n, p) => n + p[1], 0) / ring.length;
  return Math.abs(s / 2) * Math.cos((mid * Math.PI) / 180);
}

function labelPoint(g, polylabel) {
  let best;
  let size = -1;
  for (const poly of polygonsOf(g)) {
    const a = ringArea(poly[0]);
    if (a > size) [best, size] = [poly, a];
  }
  const p = polylabel(best, Math.max(0.05, Math.sqrt(size) / 50));
  return [Number(p[0].toFixed(2)), Number(p[1].toFixed(2))];
}

// Neighbours that exist at the same time get different palette slots.
function assignColours(rows, slots = 12) {
  const byName = new Map();
  for (const r of rows) {
    if (!byName.has(r.name)) byName.set(r.name, []);
    byName.get(r.name).push(r);
  }
  const weight = (list) => Math.max(...list.map((r) => r.area));
  const names = [...byName.keys()].sort((a, b) => weight(byName.get(b)) - weight(byName.get(a)));
  const colour = new Map();
  const usage = Array(slots).fill(0);
  const pad = 0.5;
  for (const name of names) {
    const mine = byName.get(name);
    const from = Math.min(...mine.map((r) => r.from));
    const to = Math.max(...mine.map((r) => r.to));
    const clash = Array(slots).fill(0);
    for (const [other, c] of colour) {
      let touches = 0;
      for (const o of byName.get(other)) {
        if (o.to < from || o.from > to) continue;
        for (const m of mine) {
          if (o.to < m.from || o.from > m.to) continue;
          if (o.bbox[0] - pad < m.bbox[2] && o.bbox[2] + pad > m.bbox[0] &&
              o.bbox[1] - pad < m.bbox[3] && o.bbox[3] + pad > m.bbox[1]) touches++;
        }
      }
      clash[c] += touches;
    }
    let pick = 0;
    for (let i = 1; i < slots; i++)
      if (clash[i] < clash[pick] || (clash[i] === clash[pick] && usage[i] < usage[pick])) pick = i;
    usage[pick]++;
    colour.set(name, pick);
  }
  return colour;
}

// Halve a span until its file is small enough. Recent centuries end up in shorter spans.
function splitYears(rows) {
  const out = [];
  const walk = (from, to) => {
    const members = rows.filter((r) => r.from <= to && r.to >= from);
    const points = members.reduce((n, r) => n + r.points, 0);
    if (points > MAX_POINTS && to - from >= 8) {
      const starts = members.map((r) => r.from).filter((y) => y > from && y <= to).sort((a, b) => a - b);
      const mid = starts[starts.length >> 1] ?? Math.floor((from + to) / 2);
      walk(from, mid - 1);
      walk(mid, to);
    } else out.push({ from, to, members });
  };
  walk(Math.min(...rows.map((r) => r.from)), Math.max(...rows.map((r) => r.to)));
  return out;
}

function summarise(rows) {
  const map = new Map();
  for (const r of rows) {
    const s = map.get(r.name) ?? { n: r.name, w: r.wiki, f: r.from, t: r.to, a: 0, g: r.group ? 1 : 0 };
    s.f = Math.min(s.f, r.from);
    s.t = Math.max(s.t, r.to);
    if (r.area > s.a) Object.assign(s, { a: r.area, peak: Math.max(r.from, Math.min(r.to, Math.round((r.from + r.to) / 2))), x: r.label[0], y: r.label[1] });
    map.set(r.name, s);
  }
  return [...map.values()].sort((a, b) => b.a - a.a);
}

function runPool(jobs) {
  return new Promise((resolve, reject) => {
    let next = 0;
    let done = 0;
    let bytes = 0;
    const workers = Array.from({ length: Math.min(WORKERS, jobs.length) }, () => {
      const w = new Worker(fileURLToPath(import.meta.url));
      const feed = () => next < jobs.length && w.postMessage(jobs[next++]);
      w.on('message', (m) => {
        bytes += m.bytes;
        if (++done === jobs.length) {
          workers.forEach((k) => k.terminate());
          resolve(bytes);
        } else feed();
      });
      w.on('error', reject);
      feed();
      return w;
    });
  });
}
