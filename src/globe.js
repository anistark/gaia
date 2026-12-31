import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { KINDS, lasting } from './data.js';
import { EMPTY, FONT, STYLE, loadImages, starOf } from './mapstyle.js';
import { modernCountries } from './places.js';
import { mythWhen, oneOf } from './myths.js';
import { conflictTitle } from './conflicts.js';

maplibregl.setWorkerUrl?.(workerUrl);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canHover = matchMedia('(hover: hover)');
export const FADE = () => (calm.matches ? 0 : 650);
const QUIET = 0.65; // how far the other states step back when one is picked

// The browser may drop the map's graphics at any time, for example when the graphics driver restarts, and give them back later.
// MapLibre takes no changes in between, and then builds its layers again without the state of single shapes, such as how far they have faded in.
// So the last job for each part of the map is kept here. It waits while the map is away, and runs again once it is back.
function keepDrawn(map) {
  const jobs = new Map();
  const keep = (part, job) => {
    jobs.set(part, job);
    if (keep.live) job();
  };
  keep.live = false;
  map.on('webglcontextlost', () => {
    keep.live = false;
  });
  map.on('style.load', () => {
    keep.live = true;
    for (const job of jobs.values()) job();
  });
  return keep;
}

// Fades single shapes in and out. Shapes that do not change stay perfectly still.
class Fader {
  constructor(map, sources) {
    this.map = map;
    this.sources = sources; // [{ id, make, text }], where text marks the ones that carry names
    this.focus = null;
    this.items = new Map();
    this.waiting = null;
    this.busy = false;
    this.stale = false; // true while the map still holds shapes that have faded out
    this.round = 0; // goes up when the map loses its graphics, so that work from before stops
    map.on('webglcontextlost', () => this.reset());
  }

  // Forgets every shape, because the map has too.
  reset() {
    cancelAnimationFrame(this.frame);
    this.frame = null;
    this.items.clear();
    this.waiting = null;
    this.busy = false;
    this.stale = false;
    this.round++;
  }

  has(id) {
    return this.items.get(id)?.goal > 0;
  }

  // One named state stays bright while the rest step back.
  setFocus(name) {
    if (name === this.focus) return;
    this.focus = name;
    this.aim();
    this.run();
  }

  aim() {
    const live = [...this.items.values()].filter((i) => i.goal > 0);
    const found = this.focus && live.some((i) => i.f.properties.name === this.focus);
    for (const i of live) i.goal = found && i.f.properties.name !== this.focus ? QUIET : 1;
  }

  set(features) {
    if (this.busy) {
      this.waiting = features;
      return;
    }
    for (const item of this.items.values()) item.goal = 0;
    for (const f of features) {
      const item = this.items.get(f.id);
      if (item) item.goal = 1;
      else this.items.set(f.id, { f, o: 0, goal: 1 });
    }
    this.aim();
    this.send(this.sources);
  }

  send(sources) {
    this.busy = true;
    const { round } = this;
    this.load(sources, [...this.items.values()]).then(() => {
      if (round !== this.round) return;
      this.busy = false;
      this.run();
      if (this.waiting) {
        const next = this.waiting;
        this.waiting = null;
        this.set(next);
      }
    });
  }

  // Waits until every tile holds the new shapes. Swapping shapes again before that makes MapLibre mix the two sets up.
  async load(sources, items) {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const until = performance.now() + 4000;
    const { round } = this;
    await Promise.race([
      Promise.all(sources.map((s) => this.map.getSource(s.id).setData({ type: 'FeatureCollection', features: items.map((i) => s.make(i.f, !i.goal)) }))).catch(() => {}),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
    // The tiles only start to reload on the frame after the data has arrived.
    await frame();
    do await frame();
    while (round === this.round && performance.now() < until && !sources.every((s) => this.map.isSourceLoaded(s.id)));
  }

  run() {
    if (this.frame) return;
    let last = performance.now();
    const tick = (now) => {
      const step = FADE() ? Math.min(0.2, (now - last) / FADE()) : 1;
      last = now;
      let moving = false;
      for (const [id, item] of this.items) {
        if (item.o === item.goal) {
          if (item.goal === 0) this.stale = this.items.delete(id);
          continue;
        }
        item.o = item.goal > item.o ? Math.min(item.goal, item.o + step) : Math.max(item.goal, item.o - step);
        const o = item.o * item.o * (3 - 2 * item.o);
        for (const s of this.sources) this.map.setFeatureState({ source: s.id, id }, { o });
        moving = true;
      }
      this.frame = moving ? requestAnimationFrame(tick) : null;
      // Take the names of what has faded out off the map. Nobody sees them, but they would still keep other names away.
      if (!moving && this.stale && !this.busy) {
        this.stale = false;
        this.send(this.items.size ? this.sources.filter((s) => s.text) : this.sources);
      }
    };
    this.frame = requestAnimationFrame(tick);
  }
}

const mythProps = (s) => ({ key: s.id, t: s.t.id, name: s.name, colour: s.t.colour, guess: s.estimated, tip: `${s.name}, ${oneOf(s.t)}, ${mythWhen(s)}${s.estimated ? ' (estimated)' : ''}` });
function circle(lng, lat, km) {
  const r = km / 111.2;
  const ring = Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    return [lng + (r * Math.cos(a)) / Math.cos((lat * Math.PI) / 180), lat + r * Math.sin(a)];
  });
  return { type: 'Polygon', coordinates: [ring] };
}

const asIs = (f) => f;
// A name that is on its way out gives its room to the new ones.
const asName = (f, leaving) => ({ type: 'Feature', id: f.id, geometry: { type: 'Point', coordinates: [f.properties.x, f.properties.y] }, properties: { ...f.properties, leaving: leaving ? 1 : 0 } });
const asSeat = (f) => ({ type: 'Feature', id: f.id, geometry: f.properties.seat && { type: 'Point', coordinates: f.properties.seat }, properties: { colour: f.properties.colour } });

export async function createGlobe({ view, onPick, onMove, onTravel, onProblem }) {
  // Map labels are drawn from the page font, so it has to be there first. The sample covers accented letters.
  await Promise.all(['700', 'italic 400'].map((f) => document.fonts.load(`${f} 24px "${FONT}"`, 'Aa\u016b\u0113\u1e25'))).catch(() => {});
  const map = new maplibregl.Map({
    container: 'map', style: STYLE, center: [view.lng, view.lat], zoom: view.zoom, minZoom: 0.6, maxZoom: 13.5, maxPitch: 75,
    attributionControl: false, fadeDuration: 350, canvasContextAttributes: { antialias: true },
  });
  const keep = keepDrawn(map);
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  const foldCredits = () => map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
  map.once('sourcedata', foldCredits);
  map.once('load', foldCredits);
  let warned = false;
  map.on('error', (e) => {
    console.warn(e.error?.message ?? e);
    if (!warned && /earth|gibs/.test(`${e.sourceId} ${e.error?.url}`)) {
      warned = true;
      onProblem('Some of the satellite imagery did not load.');
    }
  });
  await new Promise((r) => (map.isStyleLoaded() ? r() : map.once('style.load', r)));
  const images = await loadImages();
  keep('images', () => images.forEach(([name, img]) => map.hasImage(name) || map.addImage(name, img, { pixelRatio: 2 })));

  const states = new Fader(map, [{ id: 'states', make: asIs }, { id: 'tints', make: asIs }, { id: 'names', make: asName, text: true }]);
  const peoples = new Fader(map, [{ id: 'peoples', make: asIs }, { id: 'peopleNames', make: asName, text: true }]);
  const realms = new Fader(map, [{ id: 'realms', make: asIs }, { id: 'realmNames', make: asName, text: true }, { id: 'seats', make: asSeat }]);
  const myths = new Fader(map, [{ id: 'myths', make: asIs, text: true }]);
  // The lock sits on the top edge of the red circle, clear of the names inside it.
  const conflicts = new Fader(map, [{ id: 'conflicts', make: asIs }, { id: 'locks', make: asName, text: true }]);
  const tip = document.getElementById('tip');
  let hover = null;

  map.on('webglcontextlost', () => {
    hover = null;
  });

  const at = (point) => {
    if (!keep.live) return null;
    const near = [[point.x - 5, point.y - 5], [point.x + 5, point.y + 5]];
    const asMyth = (f, more) => ({ myth: { t: f.properties.t, id: f.properties.key }, name: f.properties.tip, ...more });
    const clash = (box, layer) => {
      const f = map.queryRenderedFeatures(box, { layers: [layer] }).find((c) => conflicts.has(c.id));
      return f && { source: 'conflicts', id: f.id, conflict: f.properties.key, name: f.properties.tip };
    };
    const lock = clash(near, 'locks');
    if (lock) return lock;
    const star = map.queryRenderedFeatures(near, { layers: ['myths'] }).find((f) => myths.has(f.id));
    if (star) return asMyth(star);
    const event = map.queryRenderedFeatures(near, { layers: ['events'] })[0];
    if (event) return { event: event.properties.id, name: event.properties.name };
    const red = clash(point, 'conflicts');
    if (red) return red;
    const realm = map.queryRenderedFeatures(point, { layers: ['realms', 'realm-names'] }).find((f) => realms.has(f.id));
    if (realm) return asMyth(realm, { source: 'realms', id: realm.id });
    const state = map.queryRenderedFeatures(point, { layers: ['states'] }).filter((f) => states.has(f.id)).sort((a, b) => a.properties.area - b.properties.area)[0];
    if (state) return { source: 'states', id: state.id, state: state.properties, name: state.properties.name };
    const people = map.queryRenderedFeatures(point, { layers: ['peoples'] }).find((f) => peoples.has(f.id));
    return people ? { source: 'peoples', id: people.id, people: people.properties, name: people.properties.name } : null;
  };

  const setHover = (hit) => {
    if (hover?.id === hit?.id && hover?.source === hit?.source) return; // no change, so no redraw
    if (hover && (hover.id !== hit?.id || hover.source !== hit?.source)) map.setFeatureState({ source: hover.source, id: hover.id }, { hover: false });
    hover = hit?.source ? hit : null;
    if (hover) map.setFeatureState({ source: hover.source, id: hover.id }, { hover: true });
  };
  let pointer = null; // where the mouse rests on the globe
  const look = () => {
    if (!pointer) return;
    const hit = at(pointer);
    setHover(hit);
    map.getCanvasContainer().classList.toggle('over', Boolean(hit)); // the CSS picks the pointer
    tip.hidden = !hit;
    if (hit) {
      tip.textContent = hit.name;
      tip.style.transform = `translate(${pointer.x + 16}px, ${pointer.y + 16}px)`;
    }
  };
  map.on('mousemove', (e) => {
    pointer = e.point;
    look();
  });
  // The globe can also change under a mouse that stays still.
  map.on('idle', () => canHover.matches && look());
  map.on('mouseout', () => {
    pointer = null;
    tip.hidden = true;
    setHover(null);
  });
  map.on('click', (e) => onPick({ ...at(e.point), lng: e.lngLat.wrap().lng, lat: e.lngLat.lat }));
  map.on('move', () => onTravel(map.getCenter().wrap()));
  map.on('moveend', () => {
    const c = map.getCenter().wrap();
    onMove({ lng: c.lng, lat: c.lat, zoom: map.getZoom() });
  });

  const setData = (id, data) => keep(id, () => map.getSource(id).setData(data));
  const setTerrain = (on) => keep('terrain', () => map.setTerrain(on ? { source: 'terrain', exaggeration: 1.5 } : null));

  drawSpace(map);
  let pickedId = null;
  let padding = { top: 0, bottom: 0, left: 0, right: 0 };
  let flight = null;
  const travel = (to) => {
    const km = map.getCenter().distanceTo(new maplibregl.LngLat(...to.center)) / 1000;
    const move = { ...to, padding, duration: calm.matches ? 0 : Math.min(3200, 700 + 450 * Math.abs(to.zoom - map.getZoom()) + km / 6) };
    // MapLibre's flyTo can freeze when only the zoom changes, and its maxDuration makes long flights jump. So neither is used.
    if (km < 1) map.easeTo(move);
    else map.flyTo({ ...move, curve: 1.3 });
    flight = map.isMoving() ? to : null; // set after the call, because it ends any earlier flight first
  };
  map.on('moveend', () => {
    flight = null;
  });

  return {
    map,
    setBorders: (list) => keep('states', () => states.set(list)),
    setPeoples: (list) => keep('peoples', () => peoples.set(list)),
    setPicked(id, name) {
      states.setFocus(id === undefined || id === null ? null : name);
      keep('picked', () => {
        if (pickedId !== null) map.setFeatureState({ source: 'states', id: pickedId }, { picked: false });
        pickedId = id ?? null;
        if (pickedId !== null) map.setFeatureState({ source: 'states', id: pickedId }, { picked: true });
      });
    },
    setSpot(lng, lat) {
      setData('spot', lng === undefined ? EMPTY : { type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: {} });
    },
    // Heat is 1 in the event's own year and 0 at the edge of the time window.
    setEvents(list, month, year, span) {
      setData('events', {
        type: 'FeatureCollection',
        features: list.map((e) => {
          const stays = lasting(e);
          const heat = stays ? 0 : 1 - Math.abs(e.y - year) / (span + 1);
          const dim = !month || stays || e.m === month ? 1 : 0.25;
          return {
            type: 'Feature', geometry: { type: 'Point', coordinates: [e.x, e.l] },
            properties: {
              id: e.i, name: e.n, kind: e.k, colour: KINDS[e.k].colour, heat, dim,
              ink: dim * (stays ? 0.7 : 0.4 + 0.6 * heat),
              order: (stays ? 1000 : 0) - e.s - heat * 60,
              size: Math.min(1.35, 0.7 + e.s / 150) * (stays ? 0.58 : 0.75 + 0.35 * heat),
            },
          };
        }),
      });
    },
    // Myths of this year, with real history still underneath.
    setMyths(list) {
      const near = new Map();
      const spots = list.filter((s) => s.place && !s.km).map((s) => {
        const key = `${s.lat},${s.lng}`;
        near.set(key, (near.get(key) ?? -1) + 1);
        return { type: 'Feature', id: s.n, geometry: { type: 'Point', coordinates: [s.lng, s.lat] }, properties: { ...mythProps(s), icon: starOf(s), nth: near.get(key) } };
      });
      // The key makes a star that moves over for another one count as a new shape.
      const stars = spots.map((f) => ({ ...f, id: f.id * 10 + Math.min(9, f.properties.nth) }));
      keep('myths', () => myths.set(stars));
      // Smaller kingdoms lie on top of larger ones, so each can be picked.
      const size = (s) => s.area ?? Math.PI * s.km ** 2;
      const lands = list.filter((s) => s.km).sort((a, b) => size(b) - size(a)).map((s) => ({ type: 'Feature', id: s.n, geometry: s.shape ?? circle(s.lng, s.lat, s.km), properties: { ...mythProps(s), lean: s.n % 2 ? '' : '-back', x: s.middle?.[0] ?? s.lng, y: s.middle?.[1] ?? s.lat, drawn: Boolean(s.shape), order: s.n, seat: s.shape && s.kind === 'Kingdom' ? [s.lng, s.lat] : null } }));
      keep('realms', () => realms.set(lands));
    },
    // The stops of a journey, joined in order. null takes it off the map.
    setRoute(saga) {
      const point = (s) => [s.lng, s.lat];
      setData('route', saga ? { type: 'FeatureCollection', features: [
        { type: 'Feature', geometry: { type: 'LineString', coordinates: saga.steps.map(point) }, properties: { colour: saga.t.colour } },
        ...saga.steps.map((s, i) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: point(s) }, properties: { colour: saga.t.colour, nth: String(i + 1) } })),
      ] } : EMPTY);
    },
    setConflicts(list) {
      const circles = list.map((c) => ({
        type: 'Feature', id: c.n, geometry: circle(c.lng, c.lat, c.km),
        properties: { key: c.id, tip: `${conflictTitle(c)}. Needs review`, claims: c.sides.map((s) => `${s.list[0].name} (${s.t.name})`).join('\n'), x: c.lng, y: c.lat + c.km / 111.2 },
      }));
      keep('conflicts', () => conflicts.set(circles));
    },
    show(layers, visible) {
      for (const id of layers) keep(`show ${id}`, () => map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none'));
    },
    async showModern(visible) {
      if (visible) setData('modern', await modernCountries());
      keep('show modern', () => map.setLayoutProperty('modern', 'visibility', visible ? 'visible' : 'none'));
    },
    setTilt(on) {
      setTerrain(on);
      map.easeTo({ pitch: on ? 60 : 0, bearing: on ? map.getBearing() : 0, zoom: on ? Math.max(map.getZoom(), 6.5) : map.getZoom(), duration: calm.matches ? 0 : 1600 });
    },
    // Backs out until the whole globe fits the free space, facing the same side of the Earth.
    showWhole() {
      setTerrain(false);
      const box = map.getContainer();
      const c = map.getCenter();
      const lat = Math.max(-35, Math.min(35, c.lat));
      const room = 0.44 * Math.min(box.clientWidth - padding.left - padding.right, box.clientHeight - padding.top - padding.bottom);
      travel({ center: [c.lng, lat], zoom: Math.max(map.getMinZoom(), zoomForRadius(map, room, lat)), pitch: 0, bearing: 0 });
    },
    flyTo(lng, lat, zoom) {
      travel({ center: [lng, lat], zoom: zoom ?? map.getZoom() });
    },
    // Opening the panel mid-flight must not cancel the flight, so it carries on with the new padding.
    setPadding(next) {
      padding = next;
      if (flight) travel(flight);
      else map.easeTo({ padding, duration: calm.matches ? 0 : 600 });
    },
  };
}

// The globe seen from distance d above its surface has an outline of d * r / sqrt((d + r)^2 - r^2) pixels.
const eyeDistance = (map) => (0.5 * map.getContainer().clientHeight) / Math.tan((map.getVerticalFieldOfView() * Math.PI) / 360);
const outline = (d, r) => (d * r) / Math.sqrt((d + r) ** 2 - r ** 2);

function zoomForRadius(map, radius, lat) {
  const d = eyeDistance(map);
  let low = 1;
  let high = 1e5;
  for (let i = 0; i < 50; i++) {
    const r = (low + high) / 2;
    if (outline(d, r) < radius) low = r;
    else high = r;
  }
  return Math.log2((low * 2 * Math.PI * Math.cos((lat * Math.PI) / 180)) / 512);
}

// Stars behind the globe, and sunlight from the upper left across it.
function drawSpace(map) {
  const stars = document.getElementById('stars');
  const sun = document.getElementById('sun');
  const box = map.getContainer();
  const paintStars = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    const w = box.clientWidth * 1.3;
    const h = box.clientHeight * 1.3;
    stars.width = w * ratio;
    stars.height = h * ratio;
    const g = stars.getContext('2d');
    g.scale(ratio, ratio);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < (w * h) / 1500; i++) {
      const bright = rnd() ** 5;
      g.fillStyle = `hsla(${rnd() < 0.5 ? 215 : 38}, 70%, 88%, ${0.18 + bright * 0.8})`;
      g.beginPath();
      g.arc(rnd() * w, rnd() * h, 0.35 + bright * 1.1, 0, 7);
      g.fill();
    }
  };
  const place = () => {
    const c = map.getCenter();
    stars.style.transform = `translate(${-11.5 + ((c.lng % 180) / 180) * 3}%, ${-11.5 + (c.lat / 90) * 4}%)`;
    const zoom = map.getZoom();
    const strength = Math.max(0, Math.min(1, (4.6 - zoom) / 1.6)) * (map.getPitch() > 25 ? 0 : 1);
    sun.style.opacity = strength;
    if (!strength) return;
    const r = (512 * 2 ** zoom) / (2 * Math.PI) / Math.cos((c.lat * Math.PI) / 180);
    const radius = outline(eyeDistance(map), r);
    const p = map.project(c);
    sun.style.width = sun.style.height = `${radius * 2}px`;
    sun.style.transform = `translate(${p.x - radius}px, ${p.y - radius}px)`;
  };
  paintStars();
  place();
  map.on('move', place);
  map.on('resize', () => {
    paintStars();
    place();
  });
}
