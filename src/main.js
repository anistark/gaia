import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/jetbrains-mono/wght-italic.css';
import './style.css';
import { el } from './dom.js';
import { createGlobe } from './globe.js';
import { STATE_LAYERS, iconSvg } from './mapstyle.js';
import { createTimeline } from './timeline.js';
import { createPanel, plain } from './panel.js';
import { KINDS, autoWindow, bordersAt, events as eventsJob, isActive, peoplesAt, states as statesJob } from './data.js';
import { centuryOf, clampYear, eraOf, formatSpan, formatYear, parseYear } from './time.js';
import { contains, modernCountries } from './places.js';
import { findPlace } from './wiki.js';
import { createFix } from './fix.js';
import { download, slug, takePicture } from './picture.js';
import { liquidGlass } from './glass.js';
import { addBrand } from './brand.js';
import { formatRoute, parseRoute } from './route.js';

const $ = (id) => document.getElementById(id);
addBrand();
const saved = parseRoute(location.hash);
const state = {
  year: saved.year ?? -100,
  month: 0,
  view: saved.view ?? { lng: 79, lat: 22, zoom: innerWidth < 700 ? 1.1 : 2.2 },
  borders: [],
  bordersYear: null, // the year those borders belong to
  picked: null, // { type: 'state' | 'event' | 'spot' | 'world', ... }
  kinds: new Set(Object.keys(KINDS).filter((k) => k !== 'person')),
  peoples: true,
  span: 'auto',
};

const say = (text) => {
  const n = $('notice');
  n.textContent = text;
  n.hidden = false;
  clearTimeout(say.timer);
  say.timer = setTimeout(() => (n.hidden = true), 6000);
};

const fix = createFix($('fix'), state.view, state.year);
const globe = await createGlobe({
  view: state.view,
  onPick: pick,
  onMove(view) {
    state.view = view;
    writeUrl();
  },
  onTravel: fix.place,
  onProblem: say,
}).catch((err) => {
  document.body.append(el('p', { class: 'fatal' }, 'The globe could not start. This page needs WebGL, which may be turned off in your browser.'));
  throw err;
});

if (import.meta.env.DEV) window.gaia = globe; // for measuring from the console

document.querySelectorAll('.glass').forEach(liquidGlass);
const panel = createPanel({
  onClose: closePanel,
  onEvent: openEvent,
  onState(feature) {
    globe.flyTo(feature.properties.x, feature.properties.y, zoomFor(feature.properties.area));
    openState(feature, { lng: feature.properties.x, lat: feature.properties.y });
  },
  onYear(year, lng, lat) {
    state.picked = { type: 'spot', lng, lat };
    timeline.go(year);
    if (year === state.year) refreshPanel();
  },
});

const [events, allStates] = await Promise.all([eventsJob, statesJob]).catch(() => {
  say('The history data did not load. Reload the page to try again.');
  return [[], []];
});
const eventById = new Map(events.map((e) => [e.i, e]));

const timeline = createTimeline({
  year: state.year,
  month: 0,
  onYear(year) {
    state.year = year;
    writeUrl();
    update();
  },
  onGlide: fix.time,
  onMonth(month) {
    state.month = month;
    drawEvents();
  },
});
timeline.setMarks(events.filter((e) => e.k !== 'person'));

const span = () => (state.span === 'auto' ? autoWindow(state.year) : Number(state.span));
const activeEvents = () => events.filter((e) => isActive(e, state.year, span()));
const drawEvents = () => globe.setEvents(activeEvents().filter((e) => state.kinds.has(e.k)), state.month, state.year, span());

let wanted = 0;
let settle;
async function update() {
  const mine = ++wanted;
  drawEvents();
  clearTimeout(settle);
  try {
    const list = await bordersAt(state.year);
    if (mine !== wanted) return;
    state.borders = list;
    state.bordersYear = state.year;
    globe.setBorders(list);
  } catch {
    if (mine === wanted) say('The borders for this year did not load. Move the timeline to try again.');
    return;
  }
  // Slower work waits until the timeline rests.
  settle = setTimeout(() => {
    drawPeoples(mine);
    refreshPanel();
  }, 220);
}

async function drawPeoples(mine = wanted) {
  try {
    const list = state.peoples ? await peoplesAt(state.year, state.borders) : [];
    if (mine === wanted) globe.setPeoples(list);
  } catch {
    // This layer is an extra. The map still works without it.
  }
}

async function cultureAt(lng, lat) {
  const here = (await peoplesAt(state.year, state.borders)).filter((f) => contains(f.geometry, lng, lat));
  return here[0]?.properties ?? null;
}

const stateAt = (lng, lat) => state.borders.filter((b) => !b.properties.group && contains(b.geometry, lng, lat)).sort((a, b) => a.properties.area - b.properties.area)[0];

function pick(hit) {
  timeline.stop();
  if (hit.event) return openEvent(eventById.get(hit.event), false);
  const feature = hit.id && hit.source === 'states' ? state.borders.find((b) => b.id === hit.id) : null;
  if (feature) return openState(feature, hit);
  state.picked = { type: 'spot', lng: hit.lng, lat: hit.lat };
  globe.setPicked(null);
  refreshPanel();
}

function openState(feature, spot) {
  state.picked = { type: 'spot', lng: spot.lng, lat: spot.lat, name: feature.properties.name };
  refreshPanel();
}

function openEvent(e, move = true) {
  state.picked = { type: 'event', id: e.i };
  if (!isActive(e, state.year, span())) timeline.go(e.k === 'person' ? clampYear(e.y + 30) : e.y);
  if (move) globe.flyTo(e.x, e.l, Math.max(state.view.zoom, 4.2));
  refreshPanel();
}

function openWorld() {
  state.picked = { type: 'world' };
  refreshPanel();
}

function closePanel() {
  state.picked = null;
  shownKey = '';
  globe.setPicked(null);
  globe.setSpot();
  panel.close();
  pad();
  writeUrl();
}

// A picked spot stays picked while time moves, so the panel tells the story of one place.
let shownKey = '';
function refreshPanel() {
  const p = state.picked;
  if (!p) return;
  pad();
  // The borders still belong to another year. update() comes back here once the right ones are in.
  if (p.type !== 'event' && state.bordersYear !== state.year) return;
  const key = JSON.stringify([p, p.type === 'event' ? 0 : state.year]);
  if (key === shownKey) return;
  shownKey = key;
  if (p.type === 'spot') {
    const feature = (p.name && state.borders.find((b) => b.properties.name === p.name && contains(b.geometry, p.lng, p.lat))) || stateAt(p.lng, p.lat);
    globe.setSpot(p.lng, p.lat);
    globe.setPicked(feature?.id, feature?.properties.name);
    if (feature) panel.showState(feature.properties, state.year, activeEvents(), feature.geometry, p);
    else panel.showSpot(p, state.year, cultureAt(p.lng, p.lat));
  } else if (p.type === 'event') {
    const e = eventById.get(p.id);
    globe.setPicked(null);
    globe.setSpot(e.x, e.l);
    panel.showEvent(e, e.k === 'monument' ? null : events.filter((o) => o.i !== e.i && !['person', 'monument', 'learning'].includes(o.k) && Math.abs(o.y - e.y) <= autoWindow(e.y)).sort((a, b) => b.s - a.s).slice(0, 6));
  } else panel.showWorld(state.year, state.borders, activeEvents());
  writeUrl();
}

// Keeps the globe centred in the space the panel leaves free.
let padded = '';
function pad() {
  const open = Boolean(state.picked);
  const phone = innerWidth < 700;
  const next = { top: phone ? 60 : 30, left: open && !phone ? 460 : 0, right: 0, bottom: phone ? (open ? innerHeight * 0.5 : 170) : 170 };
  if (JSON.stringify(next) === padded) return;
  padded = JSON.stringify(next);
  globe.setPadding(next);
}
addEventListener('resize', pad);

const zoomFor = (area) => Math.max(2.4, Math.min(6.5, 9.4 - Math.log10(Math.max(area, 500)) * 0.95));

// ---- Search ----
const box = $('search');
const results = $('results');
let options = [];
let cursor = -1;

const fold = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('-', ' ').toLowerCase();

async function search(text) {
  const q = fold(text.trim());
  if (q.length < 2) return showResults([]);
  const rank = (name) => {
    const n = fold(name);
    return n === q ? 3 : n.startsWith(q) ? 2 : n.includes(` ${q}`) ? 1 : 0;
  };
  const list = [];
  const year = parseYear(text);
  if (year) list.push({ name: `Go to ${formatYear(year)}`, note: 'Year', score: 9, run: () => timeline.go(year) });
  for (const s of allStates) {
    const r = rank(s.n);
    if (r) list.push({ name: s.n, note: formatSpan(s.f, s.t), score: r + 0.6 + Math.min(0.35, s.a / 3e7), run: () => goToState(s) });
  }
  for (const e of events) {
    const r = rank(e.n);
    if (r) list.push({ name: plain(e.n), note: e.k === 'person' ? `Born ${formatYear(e.y)}` : formatYear(e.y), icon: e.k, score: r + Math.min(0.9, e.s / 300), run: () => openEvent(e) });
  }
  const { features } = await modernCountries();
  for (const f of features) {
    const r = rank(f.properties.name);
    if (r) list.push({ name: f.properties.name, note: 'Country today', score: r + 0.8, run: () => goToPlace(f.properties.name) });
  }
  if (box.value !== text) return;
  list.sort((a, b) => b.score - a.score);
  list.length = Math.min(list.length, 8);
  if (!year) list.push({ name: `Find "${text.trim()}" on the map`, note: 'Any town or landmark', run: () => goToPlace(text) });
  showResults(list);
}

function goToState(s) {
  const now = state.year >= s.f && state.year <= s.t;
  state.picked = null;
  shownKey = '';
  globe.flyTo(s.x, s.y, zoomFor(s.a));
  const year = now ? state.year : s.peak;
  timeline.go(year);
  bordersAt(year).then((list) => {
    const f = list.find((b) => b.properties.name === s.n);
    if (!f || state.year !== year) return;
    state.borders = list;
    state.bordersYear = year;
    if (f.properties.group) globe.flyTo(f.properties.x, f.properties.y, zoomFor(f.properties.area));
    openState(f, { lng: f.properties.x, lat: f.properties.y });
  }).catch(() => {});
}

async function goToPlace(name) {
  try {
    const spot = await findPlace(name);
    if (!spot) return say(`Nothing on the map matches "${name}".`);
    globe.flyTo(spot.lng, spot.lat, Math.max(state.view.zoom, 5));
    state.picked = { type: 'spot', lng: spot.lng, lat: spot.lat };
    refreshPanel();
  } catch {
    say('The place search needs Wikipedia, which did not answer. Try again in a moment.');
  }
}

function showResults(list) {
  options = list;
  cursor = list.length ? 0 : -1;
  results.replaceChildren(...list.map((o, i) =>
    el('li', { id: `option-${i}`, role: 'option', 'aria-selected': String(i === cursor), onpointerdown: (e) => { e.preventDefault(); choose(i); } },
      el('span', { class: 'icon', svg: o.icon ? iconSvg(o.icon, 20) : '' }), el('span', { class: 'row-name' }, o.name), el('span', { class: 'row-when' }, o.note))));
  results.hidden = !list.length;
  box.setAttribute('aria-expanded', String(!results.hidden));
  mark();
}
function mark() {
  [...results.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === cursor)));
  if (cursor >= 0) box.setAttribute('aria-activedescendant', `option-${cursor}`);
  else box.removeAttribute('aria-activedescendant');
}
function choose(i) {
  const o = options[i];
  if (!o) return;
  closeSearch();
  o.run();
}

const finder = $('finder');
function openSearch() {
  finder.classList.add('open');
  $('search-open').setAttribute('aria-expanded', 'true');
  box.tabIndex = 0;
  box.focus();
}
function closeSearch() {
  finder.classList.remove('open');
  $('search-open').setAttribute('aria-expanded', 'false');
  box.tabIndex = -1;
  box.value = '';
  showResults([]);
  box.blur();
}
// Keeps the field focused when its own icon is pressed, so a press can close it.
$('search-open').addEventListener('pointerdown', (e) => e.preventDefault());
$('search-open').addEventListener('click', () => (finder.classList.contains('open') ? closeSearch() : openSearch()));
document.addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.target.closest('input, select, dialog')) return;
  e.preventDefault();
  openSearch();
});
box.addEventListener('input', () => search(box.value));
box.addEventListener('blur', () => {
  if (box.value.trim()) showResults([]);
  else if (finder.classList.contains('open')) closeSearch();
});
box.addEventListener('focus', () => box.value && search(box.value));
box.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % (options.length || 1);
    mark();
  } else if (e.key === 'Enter') choose(cursor);
  else if (e.key === 'Escape') {
    closeSearch();
    $('search-open').focus();
  }
});

// ---- Buttons and layers ----
$('world').addEventListener('click', openWorld);
const tilted = () => $('tilt').getAttribute('aria-pressed') === 'true';
$('tilt').addEventListener('click', () => {
  const on = !tilted();
  $('tilt').setAttribute('aria-pressed', String(on));
  globe.setTilt(on);
});
$('whole').addEventListener('click', () => {
  $('tilt').setAttribute('aria-pressed', 'false');
  globe.showWhole();
});
$('shot').addEventListener('click', async () => {
  const button = $('shot');
  if (button.disabled) return;
  button.disabled = true;
  timeline.stop();
  const year = state.year;
  const name = ['spot', 'event'].includes(state.picked?.type) ? document.querySelector('#panel h2')?.textContent : '';
  try {
    const blob = await takePicture(globe.map, { year, title: name || `${eraOf(year)}, ${centuryOf(year)}` });
    const file = `${['gaia', `${Math.abs(year)}${year < 0 ? 'bc' : 'ad'}`, slug(name || '')].filter(Boolean).join('-')}.png`;
    download(blob, file);
    say(`Picture saved as ${file}`);
  } catch (err) {
    console.warn(err);
    say('The picture could not be saved. Please try again.');
  }
  button.disabled = false;
});
$('help').addEventListener('click', () => $('about').showModal());
$('about').addEventListener('click', (e) => e.target === e.currentTarget && e.currentTarget.close());

const layers = $('layers-menu');
$('layers').addEventListener('click', () => {
  layers.hidden = !layers.hidden;
  $('layers').setAttribute('aria-expanded', String(!layers.hidden));
});
document.addEventListener('pointerdown', (e) => {
  if (!layers.hidden && !e.target.closest('#layers-menu, #layers')) $('layers').click();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.target.closest('input, dialog')) return;
  if (!layers.hidden) $('layers').click();
  else if (state.picked) closePanel();
});
const toggle = (label, on, change, icon) => el('label', {}, el('input', { type: 'checkbox', checked: on, onchange: (e) => change(e.target.checked) }), icon && el('span', { class: 'icon', svg: iconSvg(icon, 20) }), label);
$('layer-list').append(
  toggle('States', true, (v) => globe.show(STATE_LAYERS, v)),
  toggle('Peoples and cultures', true, (v) => {
    state.peoples = v;
    drawPeoples();
  }),
  toggle("Today's borders", false, (v) => globe.showModern(v).catch(() => say("Today's borders did not load."))),
  ...Object.entries(KINDS).map(([k, { label }]) => toggle(label, state.kinds.has(k), (v) => {
    state.kinds[v ? 'add' : 'delete'](k);
    drawEvents();
  }, k)),
);
$('span').addEventListener('change', (e) => {
  state.span = e.target.value;
  shownKey = '';
  drawEvents();
  refreshPanel();
});

// ---- Shareable address ----
let writing;
function writeUrl() {
  clearTimeout(writing);
  writing = setTimeout(() => history.replaceState(null, '', formatRoute(state)), 250);
}
function usePicked(picked) {
  if (picked && (picked.type !== 'event' || eventById.has(picked.id))) state.picked = picked;
}
// A link pasted into an open tab moves there without a reload.
addEventListener('hashchange', () => {
  const to = parseRoute(location.hash);
  if (to.picked) usePicked(to.picked);
  else if (state.picked) closePanel();
  if (to.view) globe.flyTo(to.view.lng, to.view.lat, to.view.zoom);
  if (to.year) timeline.go(to.year);
  refreshPanel();
});

usePicked(saved.picked);
pad();
await update();
document.body.classList.add('ready');
