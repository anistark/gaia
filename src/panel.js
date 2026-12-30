import { el, link } from './dom.js';
import { getArticle, lifeSections, mainSections, passagesAbout, wikiUrl } from './wiki.js';
import { formatYear, formatSpan } from './time.js';
import { formatDate } from './timeline.js';
import { KINDS, rulersOf } from './data.js';
import { iconSvg, PALETTE } from './mapstyle.js';
import { regionOf, REGIONS, contains, countryAt, periodArticle } from './places.js';

const panel = document.getElementById('panel');
const body = document.getElementById('panel-body');
let turn = 0;

export function createPanel({ onClose, onEvent, onState, onYear }) {
  document.getElementById('panel-close').addEventListener('click', onClose);

  function open(...nodes) {
    body.replaceChildren(...nodes.flat().filter(Boolean));
    body.scrollTop = 0;
    panel.classList.add('open');
    panel.inert = false;
    return ++turn;
  }

  const eventRow = (e) =>
    el('li', {}, el('button', { type: 'button', class: 'row', onclick: () => onEvent(e) },
      el('span', { class: 'icon', svg: iconSvg(e.k, 24) }),
      el('span', { class: 'row-name' }, plain(e.n)),
      el('span', { class: 'row-when' }, e.k === 'person' ? `${formatYear(e.y)} to ${e.e ? formatYear(e.e) : '?'}` : formatDate(e))));

  const listOf = (title, items, max = 6) => {
    if (!items.length) return null;
    const list = el('ul', { class: 'rows' }, items.slice(0, max).map(eventRow));
    const more = items.length > max && el('button', { type: 'button', class: 'text-button', onclick: () => {
      list.append(...items.slice(max, max + 40).map(eventRow));
      more.remove();
    } }, `Show ${Math.min(40, items.length - max)} more`);
    return el('section', {}, el('h3', {}, title), list, more);
  };

  // Intro, what the article says about this year, then how people lived.
  async function fillArticle(holder, title, year, { intro = true, heading, sections = 'life', quiet = false } = {}) {
    const mine = turn;
    holder.replaceChildren(el('p', { class: 'quiet loading' }, 'Reading Wikipedia'));
    let article;
    try {
      article = await getArticle(title);
    } catch {
      if (mine !== turn) return;
      holder.replaceChildren(
        el('p', { class: 'quiet' }, 'Wikipedia could not be reached. Check your connection.'),
        el('button', { type: 'button', class: 'text-button', onclick: () => fillArticle(holder, title, year, { intro, heading, sections, quiet }) }, 'Try again'));
      return;
    }
    if (mine !== turn) return;
    if (!article) {
      holder.replaceChildren(el('p', { class: 'quiet' }, 'Wikipedia has no article under this name. ', link('Search for it', `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(title)}`)));
      return;
    }
    const passages = year === undefined ? [] : passagesAbout(article, year);
    const life = sections === 'life' ? lifeSections(article) : sections === 'main' ? mainSections(article) : [];
    if (quiet && !passages.length) return holder.replaceChildren();
    const reader = el('div', { class: 'reader', hidden: true });
    const chips = life.map((s) => el('button', { type: 'button', 'aria-pressed': 'false', onclick: (e) => {
      const was = e.currentTarget.getAttribute('aria-pressed') === 'true';
      chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
      reader.hidden = was;
      if (was) return;
      e.currentTarget.setAttribute('aria-pressed', 'true');
      reader.replaceChildren(...paragraphs(s.text));
    } }, s.title));
    holder.replaceChildren(...[
      intro && el('section', { class: 'intro' },
        article.image && el('img', { src: article.image, alt: `Picture from the Wikipedia article ${article.title}`, loading: 'lazy' }),
        ...paragraphs(article.intro, 700)),
      year !== undefined && el('section', {},
        el('h3', {}, heading ?? `Around ${formatYear(year)}`),
        passages.length
          ? passages.map((p) => el('figure', {}, el('blockquote', {}, p.text), el('figcaption', {}, `From "${p.section}"`)))
          : el('p', { class: 'quiet' }, 'The article has no passage that clearly dates to this time.')),
      life.length > 0 && el('section', {}, el('h3', {}, sections === 'main' ? 'Read more' : 'Life and society'), el('div', { class: 'chips' }, chips), reader),
      el('p', { class: 'source' }, 'Text: ', link(article.title, article.url), ', Wikipedia, CC BY-SA 4.0'),
    ].filter(Boolean));
  }

  const spotHistory = (lng, lat, year) => {
    const holder = el('div', {});
    const button = el('button', { type: 'button', class: 'wide-button', onclick: async () => {
      button.disabled = true;
      button.textContent = 'Reading 5,400 years of borders';
      try {
        const list = await rulersOf(lng, lat);
        holder.replaceChildren(
          el('h3', {}, 'Who held this spot'),
          list.length ? el('ol', { class: 'ladder' }, list.map((r) => {
            const now = year >= r.from && year <= r.to;
            return el('li', { class: now ? 'now' : '' }, el('button', { type: 'button', class: 'row', 'aria-current': now ? 'true' : undefined, onclick: () => onYear(now ? year : r.from, lng, lat) },
              el('span', { class: 'swatch', style: `background:${PALETTE[r.colour]}` }), el('span', { class: 'row-name' }, r.name), el('span', { class: 'row-when' }, formatSpan(r.from, r.to))));
          })) : el('p', { class: 'quiet' }, 'No state in the dataset ever covered this spot.'));
      } catch {
        button.disabled = false;
        button.textContent = 'That did not load. Try again';
      }
    } }, 'Who held this spot through time');
    holder.append(button);
    return el('section', {}, holder);
  };

  const elsewhere = (name, wiki) => el('section', {}, el('h3', {}, 'Learn more'), el('div', { class: 'links' },
    link('Wikipedia', wikiUrl(wiki)),
    link('Britannica', `https://www.britannica.com/search?query=${encodeURIComponent(name)}`),
    link('Videos', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} history`)}`),
    link('Old maps', 'https://www.oldmapsonline.org/')));

  return {
    close() {
      turn++;
      panel.classList.remove('open');
      panel.inert = true;
    },

    showState(p, year, active, geometry, spot) {
      const inside = active.filter((e) => contains(geometry, e.x, e.l));
      const article = el('div', {});
      open(
        el('p', { class: 'kicker' }, p.group ? 'Empire or alliance' : 'State', p.partOf && el('span', {}, `, part of ${p.partOf}`)),
        el('h2', {}, p.name),
        el('p', { class: 'quiet' }, `These borders: ${formatSpan(p.from, p.to)}. About ${Math.round(p.area).toLocaleString('en')} km².`),
        article,
        listOf('Events here', inside.filter((e) => !['person', 'monument', 'learning'].includes(e.k)).sort((a, b) => Math.abs(a.y - year) - Math.abs(b.y - year))),
        listOf('Alive at this time, born here', inside.filter((e) => e.k === 'person').sort((a, b) => b.s - a.s)),
        listOf('Already standing', inside.filter((e) => e.k === 'monument' || e.k === 'learning').sort((a, b) => b.s - a.s)),
        spot && spotHistory(spot.lng, spot.lat, year),
        elsewhere(p.name, p.wiki),
      );
      fillArticle(article, p.wiki, year);
    },

    // `culture` resolves to the people mapped at this spot, if any.
    async showSpot({ lng, lat }, year, culture) {
      const mine = open(el('p', { class: 'kicker' }, 'No recorded state'), el('h2', {}, formatYear(year)), el('p', { class: 'quiet loading' }, 'Looking around this spot'));
      const [people, country] = await Promise.all([
        Promise.race([culture, new Promise((r) => setTimeout(r, 4000))]).catch(() => null),
        countryAt(lng, lat).catch(() => null),
      ]);
      if (mine !== turn) return;
      const period = periodArticle(lng, lat, year);
      const article = el('div', {});
      const wider = el('div', {});
      const local = el('div', {});
      const where = country && (HISTORY[country]?.startsWith('the ') ? HISTORY[country] : country);
      open(
        el('p', { class: 'kicker' }, people ? 'People or culture' : 'No recorded state'),
        el('h2', {}, people?.name ?? (country ? `The land that is now ${where}` : 'Open water or unmapped land')),
        el('p', { class: 'quiet' }, people ? `From a general map of ${formatYear(people.year)}. The outline is a rough guess.` : 'The border data only covers known states, so this does not mean the land was empty.'),
        people && country && el('p', { class: 'today' }, 'Today this is part of ', el('strong', {}, where), '.'),
        article,
        period && el('section', {}, el('h3', {}, 'The wider picture'), wider),
        local,
        country && spotHistory(lng, lat, year),
      );
      if (people) fillArticle(article, people.name, year, { quiet: false });
      if (period) fillArticle(wider, period, year);
      if (country) fillArticle(local, `History of ${HISTORY[country] ?? country}`, year, { intro: false, heading: `${country} around ${formatYear(year)}`, sections: 'none', quiet: Boolean(people || period) });
    },

    showEvent(e, near) {
      const article = el('div', {});
      open(
        el('p', { class: 'kicker with-icon' }, el('span', { class: 'icon', svg: iconSvg(e.k, 24) }), KINDS[e.k].one),
        el('h2', {}, plain(e.n)),
        el('p', { class: 'quiet' }, e.k === 'person' ? `Born ${formatDate(e)}${e.e ? `, died ${formatYear(e.e)}` : ''}` : formatDate(e)),
        article,
        near && listOf('Elsewhere at the same time', near),
        elsewhere(plain(e.n), e.n),
      );
      fillArticle(article, e.n, undefined, { sections: 'main' });
    },

    showWorld(year, borders, active) {
      const big = borders.filter((b) => !b.properties.group).sort((a, b) => b.properties.area - a.properties.area).slice(0, 10);
      const dated = active.filter((e) => !['person', 'monument', 'learning'].includes(e.k)).sort((a, b) => b.s - a.s);
      const people = active.filter((e) => e.k === 'person' && year - e.y >= 12).sort((a, b) => b.s - a.s);
      open(
        el('p', { class: 'kicker' }, 'The whole world'),
        el('h2', {}, `The world in ${formatYear(year)}`),
        big.length ? el('section', {}, el('h3', {}, 'Largest states'), el('ul', { class: 'rows' }, big.map((b) =>
          el('li', {}, el('button', { type: 'button', class: 'row', onclick: () => onState(b) },
            el('span', { class: 'swatch', style: `background:${PALETTE[b.properties.colour]}` }), el('span', { class: 'row-name' }, b.properties.name),
            el('span', { class: 'row-when' }, `${(b.properties.area / 1e6).toFixed(b.properties.area < 1e6 ? 2 : 1)}M km²`))))))
          : el('p', { class: 'quiet' }, 'No states are on record this early. Try 3400 BC or later.'),
        listOf('Well known people alive', people, 8),
        ...REGIONS.map((r) => listOf(r, dated.filter((e) => regionOf(e.x, e.l) === r), 4)),
      );
    },
  };
}

// Modern names whose history article has a different title.
const HISTORY = {
  'United States of America': 'the United States', 'United Kingdom': 'the United Kingdom', Netherlands: 'the Netherlands', Philippines: 'the Philippines',
  'Dem. Rep. Congo': 'the Democratic Republic of the Congo', Congo: 'the Republic of the Congo', 'Central African Rep.': 'the Central African Republic',
  'Dominican Rep.': 'the Dominican Republic', 'Bosnia and Herz.': 'Bosnia and Herzegovina', Czechia: 'the Czech lands', 'S. Sudan': 'South Sudan',
  'Eq. Guinea': 'Equatorial Guinea', "Côte d'Ivoire": 'Ivory Coast', 'W. Sahara': 'Western Sahara', 'Solomon Is.': 'Solomon Islands', Georgia: 'Georgia (country)', Bahamas: 'the Bahamas', Gambia: 'the Gambia', Macedonia: 'North Macedonia', eSwatini: 'Eswatini',
};

export const plain = (title) => title.replace(/ \([^)]*\)$/, '');

function shorten(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return stop > max * 0.45 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

function paragraphs(text, max = Infinity) {
  const out = [];
  let used = 0;
  for (const p of text.split('\n').filter((t) => t.trim())) {
    if (used >= max) break;
    out.push(el('p', {}, shorten(p, max - used < 200 ? 200 : max - used)));
    used += p.length;
  }
  return out;
}
