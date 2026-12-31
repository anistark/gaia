import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/jetbrains-mono/wght-italic.css';
import './style.css';
import { el } from './dom.js';
import { createGlobe } from './globe.js';
import { STATE_LAYERS, iconSvg, starOf } from './mapstyle.js';
import { createTimeline } from './timeline.js';
import { createPanel, plain } from './panel.js';
import { KINDS, autoWindow, bordersAt, disputedAt, events as eventsJob, isActive, peoplesAt, states as statesJob } from './data.js';
import { chapterOf, clampYear, formatSpan, formatYear, parseYear, range, recorded } from './time.js';
import { contains } from './geo.js';
import { TURNS } from './disputed.js';
import { modernCountries } from './places.js';
import { findPlace } from './wiki.js';
import { createFix } from './fix.js';
import { download, slug, takePicture } from './picture.js';
import { liquidGlass } from './glass.js';
import { addBrand } from './brand.js';
import { formatRoute, parseRoute } from './route.js';
import { TRADITIONS, isAhead, manyOf, mythActive, mythOf, mythRange, mythWhen, oneOf, sagaOf, stepAt, traditionOf } from './myths.js';
import { createMythLayer } from './mythlayer.js';
import { conflictActive, conflictOf, conflictsWith, lockedConflicts, outvoted, reviewOf, saveReview } from './conflicts.js';

const $ = (id) => document.getElementById(id);
addBrand();
const saved = parseRoute(location.hash);
const opened = sagaOf(saved.saga);
const ticked = new Set([...(saved.myths ?? []), ...mythsOf(saved.picked), opened?.t.id].filter(traditionOf));
Object.assign(range, scaleFor(ticked, opened)); // before anything asks for a year
const state = {
  year: clampYear(saved.year ?? -100),
  month: 0,
  view: saved.view ?? { lng: 79, lat: 22, zoom: innerWidth < 700 ? 1.1 : 2.2 },
  borders: [],
  bordersYear: null, // the year those borders belong to
  picked: null, // { type: 'state' | 'event' | 'spot' | 'world' | 'myth' | 'tradition' | 'conflict' | 'saga', ... }
  myths: ticked, // the ticked traditions
  saga: opened, // the story the timeline is zoomed in on
  stop: 0, // where a story told by place has got to
  kinds: new Set(Object.keys(KINDS).filter((k) => k !== 'person')),
  peoples: true,
  span: 'auto',
};

const say = (text) => {
  if (!text) return;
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
  onMyth: openMyth,
  onTradition: openTradition,
  onSaga: openSaga,
  onStep: goStep,
  onConflict: openConflict,
  onReview(c, review) {
    if (!saveReview(c, review)) say('This browser does not keep data, so your decision lasts until the page closes.');
    mythsChanged();
  },
});

const [events, allStates] = await Promise.all([eventsJob, statesJob]).catch(() => {
  say('The history data did not load. Reload the page to try again.');
  return [[], []];
});
const eventById = new Map(events.map((e) => [e.i, e]));

let mythLayer = null; // needs the timeline's scale, so it comes right after it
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
  onScale: () => mythLayer?.paint(),
  onLeave: leaveSaga,
});
mythLayer = createMythLayer({ ticked: state.myths, timeline, onTick: tickMyths, onTickAll: tickAll, onStories: openTradition, onMyth: openMyth, onConflict: openConflict, onSaga: openSaga, onYear: (y) => timeline.go(y) });
timeline.setMarks(events.filter((e) => e.k !== 'person'));

// Inside a story a year counts for more, so less around it is shown.
const span = () => (state.span !== 'auto' ? Number(state.span) : range.view ? 5 : autoWindow(state.year));
const activeEvents = () => events.filter((e) => isActive(e, state.year, span()));
const drawEvents = () => globe.setEvents(activeEvents().filter((e) => state.kinds.has(e.k)), state.month, state.year, span());

// An anime packs its scenes into a few years, so while you slide through one, only those of the very year show.
const activeMyths = () => mythLayer.active(state.year, state.saga?.t.anime ? 0 : span());
function drawMyths() {
  const list = activeMyths();
  const lost = outvoted(state.myths);
  globe.setMyths(list.filter((s) => !lost.has(s)));
  globe.setConflicts(lockedConflicts(state.myths).filter((c) => conflictActive(c, state.year, span())));
  mythLayer.count(state.year, list);
}

let wanted = 0;
let settle;
async function update() {
  const mine = ++wanted;
  if (state.saga?.route && (state.year < state.saga.from || state.year > state.saga.to)) leaveSaga();
  drawEvents();
  drawMyths();
  drawStep();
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
  if (hit.conflict) return openConflict(conflictOf(hit.conflict), false);
  if (hit.myth) return openMyth(mythOf(hit.myth.t, hit.myth.id), false);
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
  markDispute();
  pad();
  writeUrl();
}

// While a spot in land that is disputed today is picked, the timeline marks the years that changed it.
let disputeSpot = '';
async function markDispute() {
  const p = state.picked;
  const spot = p?.type === 'spot' ? `${p.lng},${p.lat}` : '';
  if (spot === disputeSpot) return;
  disputeSpot = spot;
  const found = spot && (await disputedAt(p.lng, p.lat).catch(() => null));
  if (spot === disputeSpot && !state.saga) timeline.setTurns(found ? { colour: '#d9d2c3', years: TURNS.map((t) => t.year) } : null);
}

// A picked spot stays picked while time moves, so the panel tells the story of one place.
let shownKey = '';
function refreshPanel() {
  const p = state.picked;
  if (!p) return;
  pad();
  markDispute();
  // The borders still belong to another year. update() comes back here once the right ones are in.
  const fixed = ['event', 'myth', 'tradition', 'conflict', 'saga'].includes(p.type); // these cards do not change with the year
  if (!fixed && state.bordersYear !== state.year) return;
  const clashes = p.type === 'myth' ? conflictsWith(mythOf(p.t, p.id), state.myths) : p.type === 'conflict' ? [conflictOf(p.id)] : [];
  const key = JSON.stringify([p, p.type === 'saga' && state.saga.id, fixed ? 0 : state.year, p.type === 'spot' || p.type === 'world' ? [...state.myths] : clashes.map((c) => [c.id, reviewOf(c)])]);
  if (key === shownKey) return;
  shownKey = key;
  if (!fixed && !recorded(state.year)) {
    globe.setPicked(null);
    if (p.type === 'spot') globe.setSpot(p.lng, p.lat);
    else globe.setSpot();
    panel.showBeyond(state.year, activeMyths());
  } else if (p.type === 'spot') {
    const feature = (p.name && state.borders.find((b) => b.properties.name === p.name && contains(b.geometry, p.lng, p.lat))) || stateAt(p.lng, p.lat);
    globe.setSpot(p.lng, p.lat);
    globe.setPicked(feature?.id, feature?.properties.name);
    if (feature) panel.showState(feature.properties, state.year, activeEvents(), feature.geometry, p, activeMyths(), state.borders.reduce((sum, b) => sum + (b.properties.disputed ? b.properties.area : 0), 0));
    else panel.showSpot(p, state.year, cultureAt(p.lng, p.lat));
  } else if (p.type === 'event') {
    const e = eventById.get(p.id);
    globe.setPicked(null);
    globe.setSpot(e.x, e.l);
    panel.showEvent(e, e.k === 'monument' ? null : events.filter((o) => o.i !== e.i && !['person', 'monument', 'learning'].includes(o.k) && Math.abs(o.y - e.y) <= autoWindow(e.y)).sort((a, b) => b.s - a.s).slice(0, 6));
  } else if (p.type === 'myth') {
    const s = mythOf(p.t, p.id);
    globe.setPicked(null);
    if (s.place) globe.setSpot(s.lng, s.lat);
    else globe.setSpot();
    const same = TRADITIONS.filter((t) => t === s.t || state.myths.has(t.id)).flatMap((t) => t.all).filter((o) => o !== s && mythActive(o, s.from, 25));
    panel.showMyth(s, [...same.filter((o) => o.t === s.t), ...same.filter((o) => o.t !== s.t)].slice(0, 14), () => {
      state.picked = { type: 'spot', lng: s.lng, lat: s.lat };
      refreshPanel();
    }, clashes);
  } else if (p.type === 'conflict') {
    globe.setPicked(null);
    globe.setSpot();
    panel.showConflict(conflictOf(p.id));
  } else if (p.type === 'saga') {
    globe.setPicked(null);
    globe.setSpot();
    panel.showSaga(state.saga);
    drawStep();
  } else if (p.type === 'tradition') {
    globe.setPicked(null);
    globe.setSpot();
    panel.showTradition(traditionOf(p.t));
  } else panel.showWorld(state.year, state.borders, activeEvents(), activeMyths());
  writeUrl();
}

// ---- Myths ----
function mythsChanged() {
  const stretched = timeline.stretch(scaleFor(state.myths, state.saga));
  mythLayer.sync();
  drawMyths();
  pad();
  refreshPanel();
  writeUrl();
  return stretched;
}
function tickMyths(t, on) {
  if (!on && state.saga?.t === t) leaveSaga();
  if (!on && (state.picked?.t === t.id || conflictOf(state.picked?.id)?.sides.some((s) => s.t === t))) closePanel();
  const stretched = mythsChanged();
  say([on && stretched && reach(),
    on && !t.all.some((s) => mythActive(s, state.year, span())) && `None of the ${manyOf(t)} falls in this year. Use Earlier and Later to find them.`].filter(Boolean).join(' '));
}

function tickAll(on) {
  if (!on && state.saga && !state.saga.t.anime) leaveSaga();
  if (!on && ['myth', 'tradition', 'conflict'].includes(state.picked?.type) && !traditionOf(state.picked.t)?.anime) closePanel();
  if (mythsChanged() && on) say(reach());
}
function reach() {
  const { first, last } = mythRange(state.myths);
  return `The timeline now runs from ${formatYear(first)} to ${formatYear(last)}.`;
}

// ---- Stories to slide through ----
function scaleFor(ids, saga) {
  return { ...mythRange(ids), view: saga && !saga.route ? { from: saga.from, to: saga.to } : null };
}
const stepNow = () => (state.saga.route ? state.stop : stepAt(state.saga, state.year));

// Everything on the page that follows the open story.
function useSaga() {
  const saga = state.saga;
  globe.setRoute(saga?.route ? saga : null);
  timeline.setTurns(saga && !saga.route ? { colour: saga.t.colour, years: saga.steps.map((s) => s.year) } : null);
  disputeSpot = ''; // the marks above took the place of any others
  if (!saga) markDispute();
  $('saga').hidden = !saga;
  $('months').hidden = Boolean(saga);
  if (saga) $('saga').style.setProperty('--myth', saga.t.colour);
  drawStep();
}

function openSaga(saga) {
  const outside = state.year < saga.from || state.year > saga.to;
  Object.assign(state, { saga, stop: 0, picked: { type: 'saga' } });
  state.myths.add(saga.t.id);
  useSaga();
  mythsChanged();
  if (outside) timeline.go(saga.year ?? saga.steps[0].year);
  const [lat, lng, zoom] = saga.home;
  globe.flyTo(lng, lat, innerWidth < 700 ? zoom - 1.2 : zoom);
  if (innerWidth < 700) closeMenus();
}

function leaveSaga() {
  if (!state.saga) return;
  state.saga = null;
  if (state.picked?.type === 'saga') closePanel();
  useSaga();
  timeline.stretch(scaleFor(state.myths, null));
  writeUrl();
}

function goStep(i) {
  const step = state.saga.steps[i];
  if (!step) return;
  timeline.stop();
  if (step.year) return timeline.go(step.year);
  state.stop = i;
  globe.flyTo(step.lng, step.lat, Math.max(state.view.zoom, 5));
  drawStep();
}

function drawStep() {
  const { saga } = state;
  if (!saga) return;
  const i = stepNow();
  const step = saga.steps[i];
  $('saga-name').textContent = saga.name;
  $('saga-step').textContent = !step ? `Before the first turning point, ${formatYear(saga.steps[0].year)}`
    : step.year ? `${step.estimated ? 'About ' : ''}${formatYear(step.year)}: ${step.text}` : `Stop ${i + 1} of ${saga.steps.length}: ${step.text}`;
  $('saga-back').disabled = i <= 0;
  $('saga-next').disabled = i >= saga.steps.length - 1;
  panel.markStep(i);
}
$('saga-back').addEventListener('click', () => goStep(stepNow() - 1));
$('saga-next').addEventListener('click', () => goStep(stepNow() + 1));
$('saga-leave').addEventListener('click', leaveSaga);
$('saga-open').addEventListener('click', () => {
  state.picked = { type: 'saga' };
  refreshPanel();
});

function openConflict(c, move = true) {
  state.picked = { type: 'conflict', id: c.id };
  if (!c.sides.every((s) => state.myths.has(s.t.id))) {
    c.sides.forEach((s) => state.myths.add(s.t.id));
    mythsChanged();
  }
  if (!conflictActive(c, state.year, 0)) timeline.go(c.from);
  if (move) globe.flyTo(c.lng, c.lat, Math.max(state.view.zoom, 5));
  if (innerWidth < 700) closeMenus();
  refreshPanel();
}

function openMyth(s, move = true) {
  state.picked = { type: 'myth', t: s.t.id, id: s.id };
  if (!state.myths.has(s.t.id)) {
    state.myths.add(s.t.id);
    mythsChanged();
  }
  if (!mythActive(s, state.year) && !isAhead(s)) timeline.go(s.from);
  if (move && s.place) globe.flyTo(s.lng, s.lat, Math.max(state.view.zoom, s.km ? 5 : 4.6));
  if (innerWidth < 700) closeMenus();
  refreshPanel();
}

function openTradition(t) {
  state.picked = { type: 'tradition', t: t.id };
  if (!state.myths.has(t.id)) {
    state.myths.add(t.id);
    mythsChanged();
  }
  globe.flyTo(t.home.lng, t.home.lat, t.home.zoom - 0.6);
  if (innerWidth < 700) closeMenus();
  refreshPanel();
}

// Keeps the globe centred in the space the panel leaves free.
let padded = '';
function pad() {
  const open = Boolean(state.picked);
  const phone = innerWidth < 700;
  const bar = 170 + (parseInt(document.documentElement.style.getPropertyValue('--lanes'), 10) || 0);
  const next = { top: phone ? 60 : 30, left: open && !phone ? 460 : 0, right: innerWidth >= 1000 && !$('myths-menu').hidden ? 420 : 0, bottom: phone && open ? innerHeight * 0.5 : bar };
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
  for (const t of TRADITIONS) {
    const r = rank(t.anime ? `${t.name} anime` : `${t.name} myths`);
    if (r) list.push({ name: t.anime ? t.name : `${t.name} myths`, note: t.anime ? 'Anime' : 'Tradition', icon: `star-${t.id}`, score: r + 0.7, run: () => openTradition(t) });
    for (const s of t.all) {
      const q = rank(s.name);
      if (q) list.push({ name: s.name, note: `${oneOf(t)}, ${mythWhen(s)}`, icon: starOf(s), score: q + 0.55, run: () => openMyth(s) });
    }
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
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.target.closest('input, textarea, select, dialog')) return;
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
  const name = ['spot', 'event', 'myth', 'tradition', 'conflict', 'saga'].includes(state.picked?.type) ? document.querySelector('#panel h2')?.textContent : '';
  try {
    const blob = await takePicture(globe.map, { year, title: name || chapterOf(year) });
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

// The two menus beside the tools. Opening one closes the other.
const MENUS = [[$('layers'), $('layers-menu')], [$('myths'), $('myths-menu')]];
const openMenu = (menu) => MENUS.forEach(([button, m]) => {
  m.hidden = m !== menu || !m.hidden;
  button.setAttribute('aria-expanded', String(!m.hidden));
  pad();
});
function closeMenus() {
  openMenu(null);
}
MENUS.forEach(([button, menu]) => button.addEventListener('click', () => openMenu(menu)));
// The myths stay open while you explore the globe, because you tick, look and tick again.
document.addEventListener('pointerdown', (e) => {
  if (!$('layers-menu').hidden && !e.target.closest('#layers-menu, #layers, #myths')) closeMenus();
  else if (innerWidth < 700 && !$('myths-menu').hidden && !e.target.closest('#myths-menu, #layers, #myths, #time')) closeMenus();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.target.closest('input:not([type="checkbox"], [type="radio"]), textarea, dialog')) return;
  if (MENUS.some(([, m]) => !m.hidden)) closeMenus();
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
  drawMyths();
  refreshPanel();
});

// ---- Shareable address ----
let writing;
function writeUrl() {
  clearTimeout(writing);
  writing = setTimeout(() => history.replaceState(null, '', formatRoute({ ...state, saga: state.saga?.id })), 250);
}
function usePicked(picked) {
  if (!picked || (picked.type === 'event' && !eventById.has(picked.id))) return;
  if (picked.type === 'myth' && !mythOf(picked.t, picked.id)) return;
  if (picked.type === 'tradition' && !traditionOf(picked.t)) return;
  if (picked.type === 'conflict' && !conflictOf(picked.id)) return;
  if (picked.type === 'saga' && !state.saga) return;
  state.picked = picked;
}
// The traditions a link needs ticked to show what it points at.
function mythsOf(picked) {
  if (picked?.type === 'conflict') return conflictOf(picked.id)?.sides.map((s) => s.t.id) ?? [];
  return ['myth', 'tradition'].includes(picked?.type) ? [picked.t] : [];
}
// A link pasted into an open tab moves there without a reload.
addEventListener('hashchange', () => {
  const to = parseRoute(location.hash);
  state.myths.clear();
  state.saga = sagaOf(to.saga);
  state.stop = 0;
  useSaga();
  [...(to.myths ?? []), ...mythsOf(to.picked), state.saga?.t.id].filter(traditionOf).forEach((id) => state.myths.add(id));
  if (to.picked) usePicked(to.picked);
  else if (state.picked) closePanel();
  if (to.view) globe.flyTo(to.view.lng, to.view.lat, to.view.zoom);
  mythsChanged(); // first, because the year may need a longer timeline
  if (to.year) timeline.go(to.year);
});

usePicked(saved.picked);
useSaga();
mythLayer.sync();
pad();
await update();
document.body.classList.add('ready');
