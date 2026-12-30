import { fixText } from './fix.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { addYears, centuryOf, clampYear, eraOf, formatSpan, formatYear, parseYear, posToYear, yearToPos } from './time.js';
import { datesIn, excerpt, lifeSections, parseArticle, passagesAbout, tidy } from './wiki.js';
import { formatRoute, parseRoute } from './route.js';
import { parseDate } from '../scripts/build-events.mjs';

test('there is no year 0', () => {
  assert.equal(addYears(-1, 1), 1);
  assert.equal(addYears(1, -1), -1);
  assert.equal(addYears(-5, 10), 6);
  assert.equal(addYears(5, -10), -6);
  assert.equal(clampYear(0), 1);
});
test('years are written and read the same way', () => {
  for (const y of [-10000, -100, -1, 1, 476, 1066, 2026]) assert.equal(parseYear(formatYear(y)), y);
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
  assert.equal(yearToPos(2026), 1);
  for (let y = 1500; y <= 2026; y += 7) assert.equal(posToYear(yearToPos(y)), y);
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
