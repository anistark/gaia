// Reads Wikipedia live. Everything is handled as plain text, never as HTML.
const API = 'https://en.wikipedia.org/w/api.php';
const cache = new Map();

export const wikiUrl = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;

async function call(params) {
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', formatversion: 2, origin: '*', ...params })}`);
  if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`);
  return res.json();
}

export function getArticle(title) {
  if (!cache.has(title)) {
    const job = call({
      action: 'query', titles: title, redirects: 1, prop: 'extracts|pageimages',
      explaintext: 1, exsectionformat: 'wiki', piprop: 'thumbnail', pithumbsize: 640,
    }).then(({ query }) => {
      const page = query?.pages?.[0];
      if (!page || page.missing || !page.extract) return null;
      return { title: page.title, url: wikiUrl(page.title), image: page.thumbnail?.source, ...parseArticle(page.extract) };
    });
    job.catch(() => cache.delete(title));
    cache.set(title, job);
  }
  return cache.get(title);
}

// Finds an article with map coordinates, so any town or landmark can be searched.
export async function findPlace(text) {
  const { query } = await call({
    action: 'query', generator: 'search', gsrsearch: text, gsrlimit: 5, prop: 'coordinates', colimit: 5,
  });
  const hit = (query?.pages ?? []).sort((a, b) => a.index - b.index).find((p) => p.coordinates);
  return hit ? { title: hit.title, lng: hit.coordinates[0].lon, lat: hit.coordinates[0].lat } : null;
}

const SKIP = /^(see also|notes|references|citations|sources|bibliography|further reading|external links|footnotes|gallery|works cited|explanatory notes)$/i;

// Wikipedia drops sound clips and pronunciation from plain text and leaves the brackets behind.
export const tidy = (text) => text.replace(/\(\s*(?:[;,]\s*)+/g, '(').replace(/\s*\(\s*\)/g, '').replace(/ +([,.;])/g, '$1');

export function parseArticle(text) {
  const parts = tidy(text).split(/^(={2,6})\s*(.+?)\s*\1\s*$/m);
  const sections = [];
  let skipping = 0;
  for (let i = 1; i < parts.length; i += 3) {
    const level = parts[i].length;
    if (skipping && level > skipping) continue;
    skipping = SKIP.test(parts[i + 1]) ? level : 0;
    if (!skipping) sections.push({ level, title: parts[i + 1], text: parts[i + 2].trim() });
  }
  return { intro: parts[0].trim(), sections };
}

const LIFE = /\b(econom|societ|social|cultur|religio|trade|commerce|daily life|everyday|people|demograph|population|language|literature|art\b|arts\b|architect|cuisine|food|clothing|agricultur|government|administration|politics|law\b|military|army|education|science|technolog|coinage|currency|women|slavery|music|writing|calendar|cities|urban)/i;

// Sections about how people lived. Subsections are folded into their parent.
export const lifeSections = (article) => foldSections(article, (s) => LIFE.test(s.title), 8);
export const mainSections = (article) => foldSections(article, () => true, 10);

function foldSections(article, wanted, max) {
  const out = [];
  let open = null;
  for (const s of article.sections) {
    if (open && s.level > open.level) {
      if (s.text) open.text += `${open.text ? '\n' : ''}${s.text}`;
      continue;
    }
    open = wanted(s) ? { ...s } : null;
    if (open) out.push(open);
  }
  return out.filter((s) => s.text.length > 80).slice(0, max);
}

// Every date or century named in a text, as year ranges.
export function datesIn(text) {
  const found = [];
  let rest = text.replace(/(\d),(\d{3})/g, '$1$2');
  const take = (re, fn) => {
    rest = rest.replace(re, (...m) => {
      const r = fn(m);
      if (r) found.push(r);
      return ' ';
    });
  };
  const DASH = '\\s*(?:[-\\u2013\\u2014]|to|and|until)\\s*';
  const BC = '\\s*(?:BCE|BC|B\\.C\\.)';
  const century = (n, bc) => (bc ? { from: -n * 100, to: -(n - 1) * 100 - 1, wide: true } : { from: (n - 1) * 100 + 1, to: n * 100, wide: true });
  take(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)(?:${DASH}(\\d{1,2})(?:st|nd|rd|th))?[ -]centur(?:y|ies)(${BC})?`, 'gi'), (m) => {
    const a = century(Number(m[1]), m[3]);
    const b = m[2] ? century(Number(m[2]), m[3]) : a;
    return { from: Math.min(a.from, b.from), to: Math.max(a.to, b.to), wide: true };
  });
  take(new RegExp(`(\\d{1,5})${DASH}(\\d{1,5})${BC}`, 'g'), (m) => ({ from: -Math.max(m[1], m[2]), to: -Math.min(m[1], m[2]) }));
  take(new RegExp(`(\\d{1,5})${BC}`, 'g'), (m) => ({ from: -m[1], to: -m[1] }));
  take(/\b(?:AD|CE)\s*(\d{1,4})\b|\b(\d{1,4})\s*(?:AD|CE)\b/g, (m) => ({ from: +(m[1] ?? m[2]), to: +(m[1] ?? m[2]) }));
  take(new RegExp(`\\b(1\\d{3}|20[0-2]\\d)${DASH}(1\\d{3}|20[0-2]\\d)\\b`, 'g'), (m) => (+m[1] <= +m[2] ? { from: +m[1], to: +m[2] } : null));
  take(/\b(1\d{3}|20[0-2]\d)\b/g, (m) => ({ from: +m[1], to: +m[1] }));
  take(/\b(?:in|by|from|until|since|around|circa|c\.|before|after)\s+(\d{3})\b(?!\s*(?:km|m\b|miles|people|men|ships|years|%|percent))/gi, (m) => ({ from: +m[1], to: +m[1] }));
  return found;
}

function scoreFor(text, year, near) {
  let score = 0;
  for (const d of datesIn(text)) {
    const gap = year < d.from ? d.from - year : year > d.to ? year - d.to : 0;
    if (d.wide) score = Math.max(score, gap === 0 ? 1.5 : 0);
    else if (gap === 0 && d.to - d.from <= 200) score = Math.max(score, 4 - Math.min(1, (d.to - d.from) / 200));
    else if (gap <= near) score = Math.max(score, 3 - (2 * gap) / near);
  }
  return score;
}

// The passages that talk about a given time, best match first.
export function passagesAbout(article, year, max = 3) {
  const near = year < -1000 ? 100 : year < 1500 ? 30 : 12;
  const list = [];
  for (const s of article.sections) {
    for (const p of s.text.split('\n')) {
      if (p.length < 90) continue;
      const score = scoreFor(p, year, near);
      if (score) list.push({ section: s.title, text: excerpt(p, (t) => scoreFor(t, year, near)), score });
    }
  }
  return list.sort((a, b) => b.score - a.score).slice(0, max);
}

// Whole sentences around the one that carries the date.
export function excerpt(text, score, room = 460) {
  if (text.length <= room) return text;
  const parts = text.split(/(?<=[a-z0-9)\]"\u201d]{2}[.!?]["\u201d)]?)\s+(?=[A-Z"\u201c(])/);
  let from = 0;
  parts.forEach((p, i) => {
    if (score(p) > score(parts[from])) from = i;
  });
  let to = from;
  let size = parts[from].length;
  while (true) {
    if (to + 1 < parts.length && size + parts[to + 1].length < room) size += parts[++to].length + 1;
    else if (from > 0 && size + parts[from - 1].length < room) size += parts[--from].length + 1;
    else break;
  }
  return parts.slice(from, to + 1).join(' ');
}
