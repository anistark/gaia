// Years are plain integers. Negative means BC, and there is no year 0.
// FIRST and LAST are the ends of recorded history, where the maps and events are.
export const FIRST = -10000;
export const LAST = 2026;
export const recorded = (year) => year >= FIRST && year <= LAST;

// The timeline can reach further than that when a ticked myth does. `past` and `future` are the shares of its width given to
// the time before and after recorded history. Both are 0 until a myth needs them.
// `view` zooms in on the years of one story, where every year is equally wide.
export const range = { first: FIRST, last: LAST, past: 0, future: 0, view: null };

// Out there the scale is logarithmic, so a thousand years and a million years both fit.
const DEEP = 10000; // years before FIRST where the scale starts to bend
const FAR = 100; // years after LAST
const share = (years, bend) => (years ? Math.max(0.06, Math.min(0.2, 0.07 * Math.log10(1 + years / bend))) : 0);
const outward = (year) => {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(year))) - 1);
  return Math.sign(year) * Math.ceil(Math.abs(year) / unit) * unit;
};

// The range that holds every one of these { from, to } spans, rounded outward to a tidy year.
export function rangeFor(spans) {
  const from = spans.reduce((y, s) => Math.min(y, s.from), FIRST);
  const to = spans.reduce((y, s) => Math.max(y, s.to), LAST);
  const first = from < FIRST ? outward(from) : FIRST;
  const last = to > LAST ? outward(to) : LAST;
  return { first, last, past: share(FIRST - first, DEEP), future: share(last - LAST, FAR), view: null };
}

export const inView = (year) => !range.view || (year >= range.view.from && year <= range.view.to);

// How many years one step is worth. It is 1 in recorded history and grows with the distance from it.
export function pace(year) {
  const away = Math.max(FIRST - year, year - LAST, 1);
  return 10 ** Math.max(0, Math.floor(Math.log10(away)) - 2);
}

// Recent centuries get more room on the timeline because more is recorded.
const STOPS = [
  [-10000, 0], [-3400, 0.08], [-1000, 0.22], [1, 0.38], [1000, 0.56], [1500, 0.7], [1800, 0.84], [2026, 1],
];

export const ERAS = [
  [-Infinity, 'Before the Stone Age'], [-3300000, 'Stone Age'], [-3300, 'Bronze Age'], [-1200, 'Iron Age'], [-500, 'Classical Antiquity'],
  [500, 'Middle Ages'], [1450, 'Early Modern'], [1789, 'Age of Revolutions'], [1914, 'Modern Era'], [LAST + 1, 'Future'],
];

const between = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);

// In a zoomed view, years outside it get a position below 0 or above 1. They lie off the screen.
export function yearToPos(year, { first, last, past, future, view } = range) {
  if (view) return between(year, view.from, view.to, 0, 1);
  const y = Math.max(first, Math.min(last, year));
  if (y < FIRST) return past * (1 - Math.log1p((FIRST - y) / DEEP) / Math.log1p((FIRST - first) / DEEP));
  if (y > LAST) return 1 - future * (1 - Math.log1p((y - LAST) / FAR) / Math.log1p((last - LAST) / FAR));
  const i = Math.max(1, STOPS.findIndex(([at]) => y <= at));
  return past + (1 - past - future) * between(y, STOPS[i - 1][0], STOPS[i][0], STOPS[i - 1][1], STOPS[i][1]);
}

export function posToYear(pos) {
  const p = Math.max(0, Math.min(1, pos));
  if (range.view) return clampYear(between(p, 0, 1, range.view.from, range.view.to));
  if (p < range.past) return tidy(FIRST - DEEP * Math.expm1((1 - p / range.past) * Math.log1p((FIRST - range.first) / DEEP)));
  if (p > 1 - range.future) return tidy(LAST + FAR * Math.expm1((1 - (1 - p) / range.future) * Math.log1p((range.last - LAST) / FAR)));
  const h = Math.min(1, (p - range.past) / (1 - range.past - range.future));
  const i = Math.max(1, STOPS.findIndex(([, at]) => h <= at));
  return clampYear(between(h, STOPS[i - 1][1], STOPS[i][1], STOPS[i - 1][0], STOPS[i][0]));
}

// A pixel covers many years out there, so a drag lands on a round one.
function tidy(year) {
  const unit = Math.abs(year) < 10000 ? 1 : 10 ** (Math.floor(Math.log10(Math.abs(year))) - 2);
  return clampYear(Math.round(year / unit) * unit);
}

export function clampYear(year) {
  const y = Math.max(range.first, Math.min(range.last, Math.round(year)));
  return y === 0 ? 1 : y;
}

// Moves by a number of years and steps over the missing year 0.
export function addYears(year, step) {
  let y = year + step;
  if (year < 0 && y >= 0) y += 1;
  else if (year > 0 && y <= 0) y -= 1;
  return clampYear(y);
}

export function formatYear(year) {
  const n = Math.abs(year);
  if (n >= 10000) return `${n.toLocaleString('en')} ${year < 0 ? 'BC' : 'AD'}`;
  return year < 0 ? `${n} BC` : year < 1000 ? `AD ${year}` : String(year);
}

export function formatSpan(from, to) {
  if (from === to) return formatYear(from);
  return `${formatYear(from)} to ${to >= 2024 ? 'today' : formatYear(to)}`;
}

export function parseYear(text) {
  const m = /^\s*(ad|ce)?\s*(-?)(\d[\d,]*(?:\.\d+)?)\s*(million|billion)?\s*(bce?|ad|ce)?\s*$/i.exec(text);
  if (!m) return null;
  const size = Number(m[3].replaceAll(',', '')) * ({ million: 1e6, billion: 1e9 }[m[4]?.toLowerCase()] ?? 1);
  if (!m[4] && !Number.isInteger(size)) return null;
  const year = Math.round(size) * (m[2] || /^b/i.test(m[5] ?? '') ? -1 : 1);
  return !year || year < range.first || year > range.last ? null : year;
}

export function eraOf(year) {
  return ERAS.findLast(([from]) => year >= from)[1];
}

export function centuryOf(year) {
  const n = Math.ceil(Math.abs(year) / 100);
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix} century${year < 0 ? ' BC' : ''}`;
}

// The line under the big year.
export function chapterOf(year) {
  if (recorded(year)) return `${eraOf(year)}, ${centuryOf(year)}`;
  const n = Math.abs(year - LAST);
  const about = new Intl.NumberFormat('en', { maximumSignificantDigits: 2, ...(n >= 1e6 && { notation: 'compact', compactDisplay: 'long' }) }).format(n);
  return `${eraOf(year)}, about ${about} years ${year < 0 ? 'ago' : 'from now'}`;
}
