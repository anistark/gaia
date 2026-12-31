import { feature } from 'topojson-client';
import { contains } from './geo.js';
import { LAST, pace, recorded } from './time.js';

const ROOT = `${import.meta.env?.BASE_URL ?? './'}data/`;
const getJson = (url) => fetch(url).then((r) => {
  if (!r.ok) throw new Error(`${url} answered ${r.status}`);
  return r.json();
});

// A stable number for each border shape, so the map can fade it in and out.
export function hash(text) {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (0x1fffff & b) + (a >>> 0);
}

// ---- States, from Cliopatria ----
const manifest = getJson(`${ROOT}borders/manifest.json`);
export const states = getJson(`${ROOT}borders/states.json`);
export const events = getJson(`${ROOT}events.json`).then((list) => list.filter((e) => e.y <= LAST)); // some sites have an opening planned
const files = new Map();

function loadFile(id) {
  if (!files.has(id)) {
    const job = getJson(`${ROOT}borders/${id}.json`).then((topo) =>
      feature(topo, Object.values(topo.objects)[0]).features.filter((f) => f.geometry).map((f) => {
        const p = f.properties;
        return {
          type: 'Feature', id: hash([p.n, p.f, p.t, p.x, p.y].join('|')), geometry: f.geometry,
          properties: { name: p.n, from: p.f, to: p.t, area: p.a, wiki: p.w ?? p.n, group: p.g ? 1 : 0, partOf: p.p ?? '', disputed: p.d ? 1 : 0, label: p.l ?? p.n, colour: p.c, x: p.x, y: p.y },
        };
      }),
    );
    job.catch(() => files.delete(id));
    files.set(id, job);
  }
  return files.get(id);
}

// The dataset ends in 2024, so later years show the last known borders.
const inData = (year) => Math.min(year, 2024);

export async function bordersAt(year) {
  if (!recorded(year)) return []; // no map is that old
  const y = inData(year);
  const list = await manifest;
  const i = list.findIndex((m) => y >= m.from && y <= m.to);
  if (i < 0) return [];
  const all = await loadFile(list[i].id);
  for (const n of [list[i - 1], list[i + 1]]) if (n) loadFile(n.id).catch(() => {});
  return all.filter((f) => f.properties.from <= y && f.properties.to >= y);
}

// Land that two countries claim today, if this spot lies in it.
export const disputedAt = async (lng, lat) => (await bordersAt(LAST)).find((b) => b.properties.disputed && contains(b.geometry, lng, lat))?.properties ?? null;

// Everyone who held one spot, through all recorded time.
export async function rulersOf(lng, lat) {
  const all = await Promise.all((await manifest).map((m) => loadFile(m.id)));
  const rows = [];
  const seen = new Set();
  for (const f of all.flat()) {
    if (f.properties.group || seen.has(f.id)) continue;
    seen.add(f.id);
    if (contains(f.geometry, lng, lat)) rows.push(f.properties);
  }
  rows.sort((a, b) => a.from - b.from || a.to - b.to);
  const merged = [];
  for (const r of rows) {
    const last = merged.findLast((m) => m.name === r.name);
    if (last && r.from <= last.to + 2) last.to = Math.max(last.to, r.to);
    else merged.push({ name: r.name, wiki: r.wiki, from: r.from, to: r.to, colour: r.colour });
  }
  return merged;
}

// ---- Peoples without a state, from historical-basemaps, read from their own repository ----
const SNAPSHOTS = [-10000, -8000, -5000, -4000, -3000, -2000, -1500, -1000, -700, -500, -400, -323, -300, -200, -100, -1, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1279, 1300, 1400, 1492, 1500, 1530, 1600, 1650, 1700, 1715, 1783, 1800, 1815, 1880, 1900];
const SNAPSHOT_ROOT = 'https://cdn.jsdelivr.net/gh/aourednik/historical-basemaps@2bc211ee968eef5706857a171e68c199ae47c80f/geojson/';
const STATE_WORDS = /\b(empires?|kingdoms?|republic|dynasty|sultanate|caliphate|khanate|duchy|principality|colony|territory|province|viceroyalty|minor states|states?|company|hindu|emirate|england|france|spain|portugal|russia|ottoman|usa|canada|brazil|mexico)\b/i;
const snapshots = new Map();

export const snapshotFor = (year) => SNAPSHOTS.findLast((y) => y <= year) ?? null;

export async function peoplesAt(year, borders) {
  const y = snapshotFor(year);
  if (y === null || year > 1920) return [];
  if (!snapshots.has(y)) {
    const job = getJson(`${SNAPSHOT_ROOT}world_${y < 0 ? 'bc' : ''}${Math.abs(y)}.geojson`).then((g) =>
      g.features.filter((f) => f.properties.NAME && f.geometry).map((f) => ({ name: f.properties.NAME.trim(), geometry: f.geometry, at: middle(f.geometry) })),
    );
    job.catch(() => snapshots.delete(y));
    snapshots.set(y, job);
  }
  const list = await snapshots.get(y);
  const named = new Set(borders.map((b) => b.properties.name.toLowerCase()));
  return list
    .filter((p) => year < -3400 || (!STATE_WORDS.test(p.name) && !named.has(p.name.toLowerCase()) &&
      !borders.some((b) => !b.properties.group && contains(b.geometry, ...p.at))))
    .map((p) => ({
      type: 'Feature', id: hash(`${p.name}|${y}|${p.at}`), geometry: p.geometry,
      properties: { name: p.name, year: y, colour: hash(p.name) % 12, x: p.at[0], y: p.at[1] },
    }));
}

// A point inside the largest part: scan across the middle and take the widest stretch.
export function middle(geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = polygons[0];
  let size = -1;
  for (const p of polygons) {
    const xs = p[0].map((c) => c[0]);
    const ys = p[0].map((c) => c[1]);
    const s = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    if (s > size) [best, size] = [p, s];
  }
  const ys = best[0].map((c) => c[1]);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  let out = best[0][0];
  let width = -1;
  for (const k of [0.5, 0.4, 0.6, 0.3, 0.7]) {
    const lat = lo + (hi - lo) * k + 1e-7;
    const cuts = [];
    for (const ring of best)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
        if (ring[i][1] > lat !== ring[j][1] > lat)
          cuts.push(((ring[j][0] - ring[i][0]) * (lat - ring[i][1])) / (ring[j][1] - ring[i][1]) + ring[i][0]);
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2)
      if (cuts[i + 1] - cuts[i] > width) {
        width = cuts[i + 1] - cuts[i];
        out = [(cuts[i] + cuts[i + 1]) / 2, lat];
      }
  }
  return out;
}

// ---- Events ----
export const KINDS = {
  battle: { label: 'Battles', one: 'Battle', colour: '#ff6b45' },
  siege: { label: 'Sieges', one: 'Siege', colour: '#ff9466' },
  war: { label: 'Wars and campaigns', one: 'War or campaign', colour: '#e9503c' },
  politics: { label: 'Treaties and uprisings', one: 'Treaty or uprising', colour: '#8ccbd6' },
  disaster: { label: 'Disasters', one: 'Disaster', colour: '#f5c04e' },
  monument: { label: 'Monuments', one: 'Monument', colour: '#f2ece0' },
  learning: { label: 'Universities and libraries', one: 'University or library', colour: '#b9d3a6' },
  person: { label: 'Birthplaces of people alive', one: 'Person', colour: '#c9b0e6' },
};

// Things that stay on the map for years, unlike a battle.
export const lasting = (e) => e.k === 'monument' || e.k === 'learning' || e.k === 'person';

export const autoWindow = (year) => (!recorded(year) ? Math.max(50, 5 * pace(year)) : year < -500 ? 50 : year < 1500 ? 25 : year < 1800 ? 10 : 5);

// Monuments stay once built, people show while they live, the rest shows near its date.
export function isActive(e, year, span) {
  if (!recorded(year)) return false;
  if (e.k === 'monument' || e.k === 'learning') return e.y <= year;
  if (e.k === 'person') return e.y <= year && year <= (e.e ?? e.y + 80);
  return Math.abs(e.y - year) <= span;
}
