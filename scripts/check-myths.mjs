// Checks src/myths.js and src/realms.js against Wikipedia: every article must exist, and every place must be where we put it.
// Usage: just check-myths
import { TRADITIONS } from '../src/myths.js';
import { distance as km } from '../src/geo.js';

const stories = TRADITIONS.flatMap((t) => t.all.map((s) => ({ ...s, where: `${t.id}/${s.id}` })));
const ages = TRADITIONS.flatMap((t) => [...t.ages.map((a) => ({ wiki: a.wiki, where: `${t.id}/${a.title}` })), ...t.sagas.map((g) => ({ wiki: g.wiki, where: `${t.id}/${g.id}` }))]);
// The articles that the edges of a kingdom come from.
for (const s of stories) {
  for (const [, from] of (s.edges ?? '').matchAll(/\(Wikipedia, (.+?)\)(?=[., ]|$)/g))
    ages.push(...from.split(' and ').map((wiki) => ({ wiki, where: `${s.where}, edges` })));
}

const wait = (seconds) => new Promise((r) => setTimeout(r, seconds * 1000));
async function lookUp(titles) {
  const found = new Map();
  const all = [...new Set(titles)];
  for (let i = 0; i < all.length; i += 40) {
    const part = all.slice(i, i + 40);
    const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, redirects: 1, prop: 'coordinates|pageprops', ppprop: 'disambiguation', colimit: 'max', titles: part.join('|') });
    // Wikipedia turns away anyone who asks too fast, so this waits between questions and tries again later.
    const ask = () => fetch(`https://en.wikipedia.org/w/api.php?${query}`, { headers: { 'User-Agent': 'article-checker/1.0' } });
    let res = await ask();
    for (let tries = 0; res.status === 429 && tries < 4; tries++) {
      await wait(Math.min(30, Number(res.headers.get('retry-after')) || 10));
      res = await ask();
    }
    await wait(1);
    if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`);
    const { query: q } = await res.json();
    const next = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map((r) => [r.from, r.to]));
    const pages = new Map(q.pages.map((p) => [p.title, p]));
    for (const title of part) {
      let at = title;
      while (next.has(at)) at = next.get(at);
      found.set(title, pages.get(at));
    }
  }
  return found;
}

const pages = await lookUp([...stories.map((s) => s.wiki), ...ages.map((a) => a.wiki), ...stories.filter((s) => s.at).map((s) => s.at)]);
let bad = 0;
const report = (where, text) => {
  bad++;
  console.log(`${where}: ${text}`);
};
for (const { wiki, where } of [...stories, ...ages]) {
  const p = pages.get(wiki);
  if (!p || p.missing) report(where, `no article "${wiki}"`);
  else if (p.pageprops) report(where, `"${wiki}" is a list of meanings, not an article`);
  else if (process.argv.includes('--all') && p.title !== wiki) console.log(`  ${wiki} -> ${p.title}`);
}
for (const s of stories.filter((v) => v.at)) {
  const c = pages.get(s.at)?.coordinates?.[0];
  if (!c) console.log(`${s.where}: "${s.at}" has no position on Wikipedia, check it by hand`);
  else if (km(s, { lat: c.lat, lng: c.lon }) > (s.km ?? 40)) report(s.where, `"${s.at}" is ${Math.round(km(s, { lat: c.lat, lng: c.lon }))} km from ${c.lat.toFixed(3)}, ${c.lon.toFixed(3)}`);
}
console.log(bad ? `${bad} to fix` : `All ${stories.length} stories and kingdoms are fine`);
process.exitCode = bad ? 1 : 0;
