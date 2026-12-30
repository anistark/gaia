// Years are plain integers. Negative means BC, and there is no year 0.
export const FIRST = -10000;
export const LAST = 2026;

// Recent centuries get more room on the timeline because more is recorded.
const STOPS = [
  [-10000, 0], [-3400, 0.08], [-1000, 0.22], [1, 0.38], [1000, 0.56], [1500, 0.7], [1800, 0.84], [2026, 1],
];

export const ERAS = [
  [-10000, 'Stone Age'], [-3300, 'Bronze Age'], [-1200, 'Iron Age'], [-500, 'Classical Antiquity'],
  [500, 'Middle Ages'], [1450, 'Early Modern'], [1789, 'Age of Revolutions'], [1914, 'Modern Era'],
];

const between = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);

export function yearToPos(year) {
  const y = Math.max(FIRST, Math.min(LAST, year));
  for (let i = 1; i < STOPS.length; i++)
    if (y <= STOPS[i][0]) return between(y, STOPS[i - 1][0], STOPS[i][0], STOPS[i - 1][1], STOPS[i][1]);
  return 1;
}

export function posToYear(pos) {
  const p = Math.max(0, Math.min(1, pos));
  for (let i = 1; i < STOPS.length; i++)
    if (p <= STOPS[i][1]) return clampYear(Math.round(between(p, STOPS[i - 1][1], STOPS[i][1], STOPS[i - 1][0], STOPS[i][0])));
  return LAST;
}

export function clampYear(year) {
  const y = Math.max(FIRST, Math.min(LAST, Math.round(year)));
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
  return year < 0 ? `${-year} BC` : year < 1000 ? `AD ${year}` : String(year);
}

export function formatSpan(from, to) {
  if (from === to) return formatYear(from);
  return `${formatYear(from)} to ${to >= 2024 ? 'today' : formatYear(to)}`;
}

export function parseYear(text) {
  const m = /^\s*(ad|ce)?\s*(-?\d{1,5})\s*(bce?|ad|ce)?\s*$/i.exec(text);
  if (!m) return null;
  let year = Number(m[2]);
  if (/^b/i.test(m[3] ?? '')) year = -Math.abs(year);
  return year === 0 || year < FIRST || year > LAST ? null : year;
}

export function eraOf(year) {
  return ERAS.findLast(([from]) => year >= from)[1];
}

export function centuryOf(year) {
  const n = Math.ceil(Math.abs(year) / 100);
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix} century${year < 0 ? ' BC' : ''}`;
}
