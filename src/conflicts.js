// Finds places that two traditions claim in the same years. Each one stays locked until a person settles it.
import { MYTHS, mythActive } from './myths.js';
import { REVIEWS } from './reviews.js';
import { contains, distance } from './geo.js';

const NEAR = 30; // km. Myths closer than this are at the same place.
const STORE = 'gaia-reviews';

// A kingdom with a shape covers what lies inside it. One without covers its circle.
const covers = (realm, s) => (realm.shape ? contains(realm.shape, s.lng, s.lat) : distance(realm, s) <= (realm.km ?? 0));
const samePlace = (a, b) => Boolean(a.place && b.place) && (distance(a, b) <= NEAR || covers(a, b) || covers(b, a));
const sameTime = (a, b) => a.from <= b.to && b.from <= a.to;

// Myths that touch each other make one conflict, so a place has to be settled only once for two traditions.
export function findConflicts(traditions) {
  const found = [];
  traditions.forEach((one, i) => traditions.slice(i + 1).forEach((two) => {
    let groups = [];
    for (const a of one.all) for (const b of two.all) {
      if (!samePlace(a, b) || !sameTime(a, b)) continue;
      const touching = groups.filter((g) => g.has(a) || g.has(b));
      groups = groups.filter((g) => !touching.includes(g));
      groups.push(new Set([a, b, ...touching.flatMap((g) => [...g])]));
    }
    for (const g of groups) {
      const side = (t) => ({ t, list: t.all.filter((s) => g.has(s)).sort((a, b) => (a.km ?? 0) - (b.km ?? 0)) });
      const sides = [side(one), side(two)];
      const shared = sides[0].list.flatMap((a) => sides[1].list.filter((b) => samePlace(a, b) && sameTime(a, b)).map((b) => [Math.max(a.from, b.from), Math.min(a.to, b.to)]));
      const { place, lat, lng, km } = [...g].sort((a, b) => (b.km ?? 0) - (a.km ?? 0))[0];
      found.push({
        n: found.length + 1, sides, place, lat, lng, km: Math.max(60, km ?? 0),
        id: [...g].map((s) => `${s.t.id}.${s.id}`).sort().join('+'), // a new member makes a new conflict, which needs a new review
        from: Math.min(...shared.map(([from]) => from)), to: Math.max(...shared.map(([, to]) => to)),
      });
    }
  }));
  return found;
}

// Anime stays out, because nobody claims that it happened.
export const CONFLICTS = findConflicts(MYTHS);
export const conflictOf = (id) => CONFLICTS.find((c) => c.id === id) ?? null;
export const conflictTitle = (c) => `${c.sides[0].t.name} and ${c.sides[1].t.name} myths meet at ${c.place}`;
export const conflictActive = (c, year, span) => c.sides.every((side) => side.list.some((s) => mythActive(s, year, span)));
export const validReview = (c, review) => Boolean(review?.why?.trim()) && ['both', ...c.sides.map((s) => s.t.id)].includes(review.keep);

// ---- Reviews ----
// What a person settles here stays in this browser and goes before the shared list. null means reopened.
let mine = {};
try {
  mine = JSON.parse(localStorage.getItem(STORE)) ?? {};
} catch { /* no storage, so a review lasts until the page closes */ }

export const isMine = (c) => Object.hasOwn(mine, c.id);
export function reviewOf(c) {
  const review = isMine(c) ? mine[c.id] : REVIEWS[c.id];
  return validReview(c, review) ? review : null;
}
export function saveReview(c, review) {
  mine[c.id] = review;
  try {
    localStorage.setItem(STORE, JSON.stringify(mine));
    return true;
  } catch {
    return false;
  }
}

const ticked = (c, ids) => c.sides.every((s) => ids.has(s.t.id));
export const lockedConflicts = (ids) => CONFLICTS.filter((c) => ticked(c, ids) && !reviewOf(c));
export const conflictsWith = (myth, ids) => CONFLICTS.filter((c) => ticked(c, ids) && c.sides.some((s) => s.list.includes(myth)));
// Where a person chose one account, the other leaves the map while both traditions are ticked.
export const outvoted = (ids) => new Set(CONFLICTS.filter((c) => ticked(c, ids)).flatMap((c) => {
  const keep = reviewOf(c)?.keep ?? 'both';
  return keep === 'both' ? [] : c.sides.filter((s) => s.t.id !== keep).flatMap((s) => s.list);
}));
