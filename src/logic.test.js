import { fixText } from './fix.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST, LAST, addYears, centuryOf, chapterOf, clampYear, eraOf, formatSpan, formatYear, pace, parseYear, posToYear, range, rangeFor, yearToPos } from './time.js';
import { datesIn, excerpt, lifeSections, parseArticle, passagesAbout, tidy } from './wiki.js';
import { formatRoute, parseRoute } from './route.js';
import { MYTHS, TRADITIONS, kindsIn, lineOf, mythActive, mythOf, mythRange, mythWhen, oneOf, sagaOf, stepAt } from './myths.js';
import { area, contains } from './geo.js';
import { CONFLICTS, conflictActive, findConflicts, lockedConflicts, outvoted, saveReview, validReview } from './conflicts.js';
import { REVIEWS } from './reviews.js';
import { DISPUTED, turnAt } from './disputed.js';
import { readFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { parseDate } from '../scripts/build-events.mjs';
import { SITE, YEARS, agentPages } from '../scripts/agents.mjs';

test('there is no year 0', () => {
  assert.equal(addYears(-1, 1), 1);
  assert.equal(addYears(1, -1), -1);
  assert.equal(addYears(-5, 10), 6);
  assert.equal(addYears(5, -10), -6);
  assert.equal(clampYear(0), 1);
});
test('years are written and read the same way', () => {
  for (const y of [-10000, -100, -1, 1, 476, 1066, LAST]) assert.equal(parseYear(formatYear(y)), y);
  assert.equal(parseYear('100bc'), -100);
  assert.equal(parseYear('0'), null);
  assert.equal(parseYear('Rome'), null);
  assert.equal(formatSpan(1991, 2024), '1991 to today');
  assert.equal(centuryOf(-100), '1st century BC');
  assert.equal(centuryOf(1100), '11th century');
  assert.equal(centuryOf(2026), '21st century');
  assert.equal(eraOf(-100), 'Classical Antiquity');
});
test('timeline positions round trip', () => {
  assert.equal(yearToPos(-10000), 0);
  assert.equal(LAST, new Date().getFullYear());
  assert.equal(yearToPos(LAST), 1);
  for (let y = 1500; y <= LAST; y += 7) assert.equal(posToYear(yearToPos(y)), y);
});
test('the timeline stretches back to hold any year, but never past the present', () => {
  const history = { ...range };
  assert.deepEqual(rangeFor([]), history);
  assert.deepEqual(rangeFor([{ from: -9000, to: 1500 }]), history);
  for (const [from, to] of [[-10001, 1], [-3891102, 428899], [-155520000000000, LAST + 1], [-500, 9e9], [LAST + 500, LAST + 600]]) {
    const next = rangeFor([{ from, to }]);
    assert.ok(next.first <= Math.min(from, FIRST) && next.last === LAST);
    assert.equal(next.past > 0, from < FIRST);
    Object.assign(range, next);
    assert.deepEqual([yearToPos(next.first), yearToPos(next.last)], [0, 1]);
    assert.deepEqual([posToYear(0), posToYear(1)], [next.first, next.last]);
    let before = -Infinity;
    for (let p = 0; p <= 1; p += 0.001) {
      const y = posToYear(p);
      assert.ok(y >= before && y !== 0, `${y} after ${before}`);
      assert.ok(Math.abs(yearToPos(y) - p) < 0.01, `${y} sits where it was picked`);
      before = y;
    }
    for (const y of [Math.min(from, LAST), FIRST, -100, 1, 1066, LAST]) assert.equal(clampYear(y), y);
    assert.equal(clampYear(LAST + 1), LAST);
    assert.equal(parseYear(formatYear(LAST + 1)), null);
    if (from < LAST) assert.equal(parseYear(formatYear(from)), from);
    // Steps grow with the distance, but one never jumps past the edge of history.
    for (let y = next.first; y < FIRST; y = addYears(y, 100 * pace(y))) assert.ok(addYears(y, 100 * pace(y)) <= FIRST + 100);
  }
  Object.assign(range, rangeFor([{ from: -4000000, to: 1 }]));
  assert.equal(parseYear('2 million BC'), -2000000);
  assert.equal(chapterOf(-2163102), 'Stone Age, about 2.2 million years ago');
  assert.equal(chapterOf(-3891102), 'Before the Stone Age, about 3.9 million years ago');
  Object.assign(range, history);
  assert.equal(parseYear('2 million BC'), null);
  assert.equal(clampYear(-2000000), FIRST);
  assert.equal(chapterOf(-100), 'Classical Antiquity, 1st century BC');
});
test('dates are found in prose', () => {
  assert.deepEqual(datesIn('He ruled c. 120–88 BCE.'), [{ from: -120, to: -88 }]);
  assert.deepEqual(datesIn('In the 2nd century BCE'), [{ from: -200, to: -101, wide: true }]);
  assert.deepEqual(datesIn('In the 12th century'), [{ from: 1101, to: 1200, wide: true }]);
  assert.deepEqual(datesIn('An army of 1,200 men in 1757'), [{ from: 1200, to: 1200 }, { from: 1757, to: 1757 }]);
  assert.deepEqual(datesIn('No dates at all'), []);
});
test('articles are split, and passages match the year', () => {
  const pad = ' This sentence only makes the paragraph long enough to be worth showing to a reader.';
  const a = parseArticle(`Intro.\n\n== History ==\nIn 101 BC the king won a war.${pad}\nIn 1500 things changed.${pad}\n\n== Culture ==\n\n=== Music ===\nThey sang.${pad}\n\n== References ==\nx\n=== Books ===\ny`);
  assert.deepEqual(a.sections.map((s) => s.title), ['History', 'Culture', 'Music']);
  assert.equal(passagesAbout(a, -100).length, 1);
  assert.match(passagesAbout(a, -100)[0].text, /101 BC/);
  assert.match(lifeSections(a)[0].text, /They sang/);
});
test('Wikidata dates become everyday dates', () => {
  assert.equal(parseDate('-0489-09-12T00:00:00Z', 9).year, -490);
  assert.deepEqual(parseDate('1066-10-20T00:00:00Z', 11), { year: 1066, month: 10, day: 14, approx: false });
  assert.deepEqual(parseDate('1757-06-23T00:00:00Z', 11), { year: 1757, month: 6, day: 23, approx: false });
});
test('leftover brackets are cleaned and excerpts keep the date', () => {
  assert.equal(tidy('The Satavahanas (; Andhras) ruled () here'), 'The Satavahanas (Andhras) ruled here');
  const long = `${'Nothing happens in this sentence at all. '.repeat(20)}It was built in 110 BC by the king. ${'More text follows here. '.repeat(20)}`;
  const cut = excerpt(long, (t) => (t.includes('110 BC') ? 1 : 0));
  assert.match(cut, /110 BC/);
  assert.ok(cut.length <= 460);
});
test('links survive a round trip and bad ones are ignored', () => {
  const view = { lat: 24, lng: 62, zoom: 2.2 };
  for (const picked of [undefined, { type: 'spot', lat: 18.5, lng: 78 }, { type: 'event', id: 'Q83224' }, { type: 'world' }])
    for (const year of [-100, 1066]) {
      const back = parseRoute(formatRoute({ year, view, picked }));
      assert.deepEqual(back, picked ? { year, view, picked } : { year, view });
    }
  assert.equal(formatRoute({ year: -100, view }), '#/100bc/24.00,62.00,2.2z');
  for (const bad of ['', '#/', '#/rome', '#/x/1,2/at/999,999', '#/x/1,2,3z/event/<b>', '#y=-100&v=1,2,3']) assert.equal(parseRoute(bad).picked, undefined);
});

test('the position fix reads [latitude, longitude, year] with AD or BC on every year', () => {
  assert.equal(fixText({ lat: 22, lng: 79 }, -100), '[22.000, 79.000, 100 BC]');
  assert.equal(fixText({ lat: -33.9, lng: -70.65 }, 2026), '[-33.900, -70.650, 2026 AD]');
  assert.equal(fixText({ lat: -0.0001, lng: 0 }, 1), '[0.000, 0.000, 1 AD]');
});
test('every myth has a year with a source, a place or none, and its own name in the link', () => {
  for (const t of TRADITIONS) {
    assert.equal(new Set(t.all.map((s) => s.id)).size, t.all.length, t.id);
    for (const s of [...t.all, ...t.ages]) {
      assert.ok(Number.isInteger(s.from) && Number.isInteger(s.to) && s.from && s.to && s.from <= s.to, s.name ?? s.title);
      assert.ok(s.source.length > 3 && !s.source.startsWith('~'), s.name ?? s.title);
    }
    for (const s of t.all) {
      assert.equal(Boolean(s.place), Number.isFinite(s.lat) && Math.abs(s.lat) <= 85 && Math.abs(s.lng) <= 180, s.name);
      assert.ok(mythActive(s, s.from), `${s.name} shows in the year we travel to`);
    }
    for (const s of t.realms) assert.ok(s.place && s.km > 10, s.name);
  }
});
test('ticked myths stretch the timeline, and estimates say so', () => {
  const rama = mythOf('indian', 'rama');
  assert.ok(mythActive(rama, -2000000) && !mythActive(rama, -10000, 50));
  assert.deepEqual(mythRange(new Set(['greek', 'norse'])), { ...range });
  for (const t of TRADITIONS) {
    const { first, last } = mythRange(new Set([t.id]));
    assert.equal(last, LAST);
    for (const s of [...t.all, ...t.ages]) assert.ok(first <= s.from, s.name ?? s.title);
  }
  assert.equal(mythWhen(rama), '2,163,102 BC to 867,102 BC');
  assert.equal(mythWhen(mythOf('indian', 'kalki-still-to-come')), 'still to come, in 428,899 AD');
  const troy = mythOf('greek', 'trojan-war');
  assert.ok(!troy.estimated && mythActive(troy, -1184) && !mythActive(troy, -1100, 50));
  const baldr = mythOf('norse', 'baldr');
  assert.ok(baldr.estimated && mythWhen(baldr).startsWith('about '));
});
test('ticked myths and an open myth survive in the link', () => {
  const view = { lat: 61, lng: 5, zoom: 3.6 };
  for (const t of TRADITIONS) for (const s of t.all) {
    const back = parseRoute(formatRoute({ year: -100, view, picked: { type: 'myth', t: t.id, id: s.id }, myths: new Set(['greek', t.id]) }));
    assert.deepEqual(back, { year: -100, view, picked: { type: 'myth', t: t.id, id: s.id }, myths: [...new Set(['greek', t.id])] });
  }
  assert.deepEqual(parseRoute('#/100bc/22.00,79.00,2.2z/myth/norse').picked, { type: 'tradition', t: 'norse' });
  assert.equal(parseRoute(formatRoute({ year: 1, view, myths: new Set() })).myths, undefined);
  assert.equal(parseRoute('#/100bc/22.00,79.00,2.2z?myths=<b>').myths, undefined);
});
test('a kingdom with a shape says where its edges come from, and rules from inside them', () => {
  for (const s of TRADITIONS.flatMap((t) => t.realms)) {
    assert.equal(Boolean(s.shape), Boolean(s.edges), s.name);
    if (!s.shape) continue;
    assert.ok(contains(s.shape, s.lng, s.lat), `${s.name} is ruled from outside its land`);
    assert.ok(s.area > 50 && s.area < 5e6 && !s.edges.endsWith('.'), s.name);
  }
  assert.ok(Math.abs(area(mythOf('greek', 'crete-of-minos').shape) / 8336 - 1) < 0.03, 'Crete has its real size');
});
test('kingdoms take over from each other without a year in which both stand', () => {
  const at = (t, year) => TRADITIONS.find((x) => x.id === t).realms.filter((s) => mythActive(s, year, 50)).map((s) => s.name);
  assert.ok(at('indian', -3186).includes('Kuru of Dhritarashtra'));
  assert.ok(!at('indian', -3185).includes('Kuru of Dhritarashtra') && at('indian', -3185).includes('Indraprastha of the Pandavas') && at('indian', -3185).includes('Hastinapura of the Kauravas'));
  assert.ok(at('indian', -3230).every((name) => name !== 'Conquests of Pandu') && at('indian', -3100).includes('Indraprastha of Vajra') && at('indian', -3100).includes('Kuru of Parikshit'));
  // The Kuru throne is never empty from Shantanu until the Ganges takes the city.
  for (let y = -3315; y < -2900; y++) assert.ok(at('indian', y).some((name) => /^Kuru|^Hastinapura|Pandu$|^Empire/.test(name)), String(y));
  // Long before recorded history too, where the kingship moves through five cities.
  for (const y of [-244100, -179300, -60000, -42500, -10000]) assert.equal(at('mesopotamian', y).length, 1, String(y));
  for (const t of TRADITIONS) for (const s of t.realms) {
    const line = lineOf(s);
    line.slice(1).forEach((o, i) => assert.ok(o.from > line[i].until, `${line[i].name} and ${o.name}`));
  }
});
test('a story to slide through zooms the timeline in, and back out', () => {
  const history = { ...range };
  for (const g of TRADITIONS.flatMap((t) => t.sagas)) {
    assert.equal(sagaOf(g.id), g);
    if (g.route) {
      assert.ok(g.steps.every((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng)) && g.year >= g.from && g.year <= g.to);
      continue;
    }
    g.steps.forEach((s, i) => {
      assert.ok(s.year >= g.from && s.year <= g.to && (!i || s.year > g.steps[i - 1].year), s.text);
      assert.equal(stepAt(g, s.year), i);
    });
    assert.equal(stepAt(g, g.from), -1);
    Object.assign(range, { view: { from: g.from, to: g.to } });
    assert.deepEqual([yearToPos(g.from), yearToPos(g.to)], [0, 1]);
    for (let y = g.from; y <= g.to; y++) if (y) assert.equal(posToYear(yearToPos(y)), y);
    assert.ok(yearToPos(g.from - 1) < 0 && yearToPos(LAST) > 0.99);
    Object.assign(range, history);
  }
  const view = { lat: 26, lng: 77, zoom: 4.4 };
  const link = formatRoute({ year: -3175, view, picked: { type: 'saga' }, myths: new Set(['indian']), saga: 'mahabharata' });
  assert.equal(link, '#/3175bc/26.00,77.00,4.4z/story?myths=indian&story=mahabharata');
  assert.deepEqual(parseRoute(link), { year: -3175, view, picked: { type: 'saga' }, myths: ['indian'], saga: 'mahabharata' });
  assert.equal(parseRoute('#/3175bc/26.00,77.00,4.4z/story?myths=indian').picked, undefined);
});
test('anime is never called a myth, and never locks one', () => {
  const anime = TRADITIONS.filter((t) => t.anime);
  assert.deepEqual(anime.map((t) => t.id), ['vinland', 'kingdom', 'samurai', 'versailles', 'kamuy']);
  assert.ok(MYTHS.length === 10 && MYTHS.every((t) => !t.anime));
  assert.equal(oneOf(anime[0]), 'Vinland Saga anime');
  assert.equal(kindsIn([MYTHS[0].all[0], anime[0].all[0]]), 'myths and anime');
  for (const c of CONFLICTS) assert.ok(c.sides.every((side) => !side.t.anime), c.id);
  // No spoilers, neither on the cards nor in the stories.
  for (const t of anime) for (const text of [t.order, ...t.ages.flatMap((a) => [a.title, a.note, a.source]), ...t.all.flatMap((s) => [s.name, s.source]), ...t.sagas.flatMap((g) => [g.note, ...g.steps.map((s) => s.text)])])
    assert.doesNotMatch(text, /\b(kill|die[sd]?\b|dead|death|murder|behead|execut|slave|wins?\b|defeat|beats?\b|last battle)/i);
  for (const t of anime) assert.ok(t.sagas.length && t.all.every((s) => s.from >= range.first && s.to <= range.last), t.id);
});
test('two traditions at one place in the same years make one conflict, and a person has to settle it', () => {
  const myth = (t, id, from, to, lat, lng, km) => ({ t, id, from, to, place: 'Here', lat, lng, km });
  const one = { id: 'one' };
  const two = { id: 'two' };
  one.all = [myth(one, 'realm', -100, -50, 10, 10, 200), myth(one, 'tale', -80, -80, 10, 10), myth(one, 'twin', -80, -80, 50, 50)];
  two.all = [myth(two, 'other', -80, -20, 10.1, 10), myth(two, 'later', -49, -20, 10, 10), myth(two, 'far', -80, -80, 13, 10), { ...myth(two, 'nowhere', -80, -80), place: undefined }];
  const [c, ...rest] = findConflicts([one, two]);
  assert.equal(rest.length, 0);
  assert.equal(c.id, 'one.realm+one.tale+two.other');
  assert.deepEqual([c.from, c.to, c.km], [-80, -50, 200]);
  assert.ok(!validReview(c, { keep: 'both', why: ' ' }) && !validReview(c, { keep: 'three', why: 'x' }) && validReview(c, { keep: 'two', why: 'x' }));

  const troy = CONFLICTS.find((x) => x.id.includes('greek.trojan-war'));
  const both = new Set(['greek', 'roman']);
  assert.ok(conflictActive(troy, -1184, 0) && !conflictActive(troy, -1000, 0));
  saveReview(troy, null);
  assert.ok(lockedConflicts(both).includes(troy) && !lockedConflicts(new Set(['greek'])).includes(troy));
  assert.equal(outvoted(both).size, 0);
  saveReview(troy, { keep: 'greek', why: 'Only a test' });
  assert.ok(!lockedConflicts(both).includes(troy));
  assert.deepEqual([...outvoted(both)].map((s) => s.id), ['aeneas']);
  assert.equal(outvoted(new Set(['roman'])).size, 0);
  const picked = { type: 'conflict', id: troy.id };
  assert.deepEqual(parseRoute(formatRoute({ year: -1184, view: { lat: 1, lng: 2, zoom: 3 }, picked })).picked, picked);
});
test('every review in the project belongs to a real conflict and gives a reason', () => {
  for (const [id, review] of Object.entries(REVIEWS)) {
    const c = CONFLICTS.find((x) => x.id === id);
    assert.ok(c, `${id} is no longer a conflict`);
    assert.ok(validReview(c, review), id);
  }
});

test('the disputed parts of Kashmir appear and change in the right years', () => {
  const read = (file) => JSON.parse(readFileSync(new URL(`../public/data/borders/${file}.json`, import.meta.url)));
  const all = read('manifest').filter((m) => m.to >= 1947).flatMap(({ id }) => {
    const topo = read(id);
    return feature(topo, Object.values(topo.objects)[0]).features;
  });
  const holder = (year, [lng, lat]) => [...new Set(all.filter((f) => !f.properties.g && f.properties.f <= year && f.properties.t >= year && contains(f.geometry, lng, lat)).map((f) => f.properties.l ?? f.properties.n))].join();
  for (const year of [1947, 1948, 1965, 1983, 1984, 2024]) {
    for (const place of [[74.3, 35.92], [75.6, 35.3], [73.47, 34.36], [73.75, 33.15]]) assert.equal(holder(year, place), 'PoK');
    for (const place of [[73.05, 33.7], [74.34, 31.55], [71.8, 35.85], [67, 24.9]]) assert.equal(holder(year, place), 'Islamic Republic of Pakistan');
  }
  const [aksai, shaksgam, siachen, srinagar] = [[79.6, 35.2], [76.6, 36.1], [77.1, 35.45], [74.8, 34.08]];
  assert.deepEqual([1961, 1962, 2024].map((y) => holder(y, aksai)), ['', 'Aksai Chin', 'Aksai Chin']);
  assert.deepEqual([1962, 1963, 2024].map((y) => holder(y, shaksgam)), ['', 'Shaksgam', 'Shaksgam']);
  assert.deepEqual([1983, 1984, 1986, 2024].map((y) => holder(y, siachen)), ['', 'Republic of India', 'Republic of India', 'Republic of India']);
  assert.deepEqual([1947, 1948, 2024].map((y) => holder(y, srinagar)), ['Kashmir and Jammu', 'Republic of India', 'Republic of India']);
  // Every part has its text, and starts in the year the text gives.
  for (const d of DISPUTED) assert.equal(Math.min(...all.filter((f) => f.properties.n === d.n).map((f) => f.properties.f)), d.since);
  assert.deepEqual([1946, 1947, 1948, 1963, 2024].map(turnAt), [-1, 0, 0, 3, 5]);
});

test('agents get every year and myth as plain text, with links that work', () => {
  const pages = agentPages();
  assert.ok(YEARS.every((y, i) => y !== 0 && (!i || y > YEARS[i - 1])));
  assert.match(pages.get('text/1700ad.md'), /- Mughal Empire: /);
  assert.match(pages.get('text/1960ad.md'), /- PoK .*Disputed\./);
  for (const t of TRADITIONS) assert.ok(pages.get('llms.txt').includes(`\`${t.id}\``) && pages.get('text/myths.md').includes(`Id: \`${t.id}\``));
  for (const [, file] of pages.get('llms.txt').matchAll(/`(text\/[^`]+)`/g)) assert.ok(pages.has(file), file);
  for (const [file, text] of pages) {
    assert.doesNotMatch(text, /undefined|NaN|null|\[object/, file);
    for (const [, url] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (url.startsWith(`${SITE}#`)) {
        const to = parseRoute(url.slice(SITE.length));
        assert.ok(to.year && to.view, `${file}: ${url}`);
        if (to.picked?.type === 'myth') assert.ok(mythOf(to.picked.t, to.picked.id), url);
      } else if (!url.includes('://')) assert.ok(pages.has(`text/${url}`), `${file}: ${url}`);
      else if (url.startsWith(SITE) && !url.includes('/data/')) assert.ok(pages.has(url.slice(SITE.length)), url);
    }
  }
});
