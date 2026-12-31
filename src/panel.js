import { el, link } from './dom.js';
import { getArticle, lifeSections, mainSections, passagesAbout, wikiUrl } from './wiki.js';
import { formatYear, formatSpan } from './time.js';
import { formatDate } from './timeline.js';
import { KINDS, disputedAt, rulersOf } from './data.js';
import { iconSvg, PALETTE, starOf } from './mapstyle.js';
import { kindsIn, lineOf, manyOf, mythWhen, oneOf } from './myths.js';
import { conflictTitle, isMine, reviewOf } from './conflicts.js';
import { TURNS, disputeOf, turnAt } from './disputed.js';
import { contains, distance } from './geo.js';
import { regionOf, REGIONS, countryAt, periodArticle } from './places.js';

const panel = document.getElementById('panel');
const body = document.getElementById('panel-body');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let turn = 0;

export function createPanel({ onClose, onEvent, onState, onYear, onMyth, onTradition, onSaga, onStep, onConflict, onReview }) {
  document.getElementById('panel-close').addEventListener('click', onClose);

  let dispute = null; // the open card of a disputed area: its spot and its current turning point

  // Keep the current turning point in sight, unless the reader has scrolled on to the article.
  const readOn = () => !(body.querySelector('.steps')?.getBoundingClientRect().bottom > body.getBoundingClientRect().top + 60);
  const follow = (now) => body.querySelector('.steps')?.children[now]?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });

  function open(...nodes) {
    dispute = null;
    body.classList.remove('still');
    body.replaceChildren(...nodes.flat().filter(Boolean));
    body.scrollTop = 0;
    panel.classList.add('open');
    panel.classList.remove('mythic', 'conflict');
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

  // Under an anime, the article stays closed until asked for, because even the first lines often tell how it ends.
  function storyArticle(holder, s) {
    const read = () => fillArticle(holder, s.wiki, undefined, { sections: 'main' });
    if (!s.t.anime) return read();
    holder.replaceChildren(el('button', { type: 'button', class: 'wide-button', onclick: read }, 'Show the Wikipedia article'), el('p', { class: 'quiet' }, 'It may give the plot away.'));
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

  // How the disputed parts of Kashmir changed. A press on a year goes there.
  const turns = (year, spot, disputedArea) => {
    const now = turnAt(year);
    return el('section', {}, el('h3', {}, 'How it changed'),
      el('ol', { class: 'ladder steps' }, TURNS.map((t, i) => el('li', { class: i === now ? 'now' : '' },
        el('button', { type: 'button', class: 'row', 'aria-current': i === now ? 'step' : undefined, onclick: () => onYear(t.year, spot.lng, spot.lat) },
          el('span', { class: 'row-when' }, formatYear(t.year)), el('span', { class: 'row-name' }, t.text))))),
      el('p', { class: 'quiet' }, `In ${formatYear(year)} all land marked as disputed here comes to about ${(Math.round(disputedArea / 1000) * 1000).toLocaleString('en')} km² on this map.`));
  };

  const elsewhere = (name, wiki, subject = 'history') => el('section', {}, el('h3', {}, 'Learn more'), el('div', { class: 'links' },
    link('Wikipedia', wikiUrl(wiki)),
    link('Britannica', `https://www.britannica.com/search?query=${encodeURIComponent(name)}`),
    link('Videos', `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} ${subject}`)}`),
    subject === 'history' && link('Old maps', 'https://www.oldmapsonline.org/')));

  const badge = () => el('span', { class: 'badge' }, 'estimated');
  // The striped edge that marks every card about a myth.
  const dress = (t) => {
    panel.classList.add('mythic');
    panel.style.setProperty('--myth', t.colour);
  };
  const mythList = (title, list, lead) => list.length > 0 && el('section', {}, el('h3', {}, title), lead, el('ul', { class: 'rows' }, list.map((s) =>
    el('li', {}, el('button', { type: 'button', class: 'row', onclick: () => onMyth(s) },
      el('span', { class: s.place ? 'icon' : 'icon faint', svg: iconSvg(starOf(s), 24) }), el('span', { class: 'row-name' }, s.name),
      el('span', { class: 'row-when' }, mythWhen(s), s.estimated && badge()))))));

  const mythsNow = (list, when, before = '') => mythList(capital(`${before}${kindsIn(list)} ${when}`), list);

  // Stories that a myth is part of. One told by place holds the myths near its stops.
  const sagasWith = (s) => s.t.sagas.filter((g) => g.from <= s.from && s.to <= g.to && (!g.route || s.km || g.steps.some((stop) => s.place && distance(stop, s) < 60)));
  const sagaButton = (g) => el('button', { type: 'button', class: 'wide-button real', onclick: () => onSaga(g) }, `${g.route ? 'Follow' : 'Slide through'}: ${g.name}`);
  const km2 = (n) => Number(n.toPrecision(2)).toLocaleString('en');

  // How the land of a kingdom was drawn, and what was there before and after it.
  const landOf = (s) => s.shape && el('section', {}, el('h3', {}, 'How far it reached'),
    el('p', {}, `${s.edges}.`),
    el('p', { class: 'quiet' }, `About ${km2(s.area)} km² as drawn. It follows those words. No map from the time exists.`));
  const throughTime = (s) => {
    const line = lineOf(s);
    return line.length > 1 && el('section', {}, el('h3', {}, `Ruled from ${s.place} through time`), el('ol', { class: 'ladder' }, line.map((o) =>
      el('li', { class: o === s ? 'now' : '' }, el('button', { type: 'button', class: 'row', 'aria-current': o === s ? 'true' : undefined, onclick: () => onMyth(o) },
        el('span', { class: 'row-name' }, o.name), el('span', { class: 'row-when' }, mythWhen(o), o.estimated && badge(), o.area && el('span', { class: 'size' }, `${km2(o.area)} km²`)))))));
  };

  const verdict = (c, keep) => (keep === 'both' ? 'Both can stand' : `The ${c.sides.find((side) => side.t.id === keep).t.name} account stands here`);

  function reviewForm(c) {
    const why = el('textarea', { id: 'why', rows: 3, maxLength: 400 });
    const save = el('button', { type: 'submit', class: 'wide-button', disabled: true }, 'Settle and unlock');
    const form = el('form', { class: 'review' },
      el('h3', {}, 'Your decision'),
      ['both', ...c.sides.map((side) => side.t.id)].map((keep) => el('label', {}, el('input', { type: 'radio', name: 'keep', value: keep }), verdict(c, keep))),
      el('p', { class: 'quiet' }, 'If you choose one account, the other leaves the map here while both traditions are ticked.'),
      el('label', { class: 'why', htmlFor: 'why' }, 'Why?'), why, save);
    const chosen = () => form.querySelector('input:checked')?.value;
    form.addEventListener('input', () => (save.disabled = !chosen() || !why.value.trim()));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      onReview(c, { keep: chosen(), why: why.value.trim().replace(/\s+/g, ' ') });
    });
    return form;
  }

  function settled(c, review) {
    const copy = el('button', { type: 'button', class: 'wide-button', onclick: async () => {
      try {
        await navigator.clipboard.writeText(`  ${JSON.stringify(c.id)}: ${JSON.stringify(review)},`);
        copy.textContent = 'Copied. Paste it into src/reviews.js';
      } catch {
        copy.textContent = 'The browser did not allow copying';
      }
    } }, 'Copy for the project');
    return el('section', { class: 'review' },
      el('h3', {}, verdict(c, review.keep)),
      el('p', {}, review.why),
      el('p', { class: 'quiet' }, isMine(c) ? 'Settled by you. Only this browser knows it, until you add it to the project.' : 'Settled by a person and saved in the project.'),
      isMine(c) && copy,
      el('button', { type: 'button', class: 'text-button', onclick: () => onReview(c, null) }, 'Lock it again'));
  }

  return {
    close() {
      turn++;
      panel.classList.remove('open');
      panel.inert = true;
    },

    showState(p, year, active, geometry, spot, myths, disputedArea) {
      const inside = active.filter((e) => contains(geometry, e.x, e.l));
      const article = el('div', {});
      const before = dispute;
      const scrolled = body.scrollTop;
      const reading = readOn();
      const pressed = Boolean(document.activeElement?.closest('#panel .steps'));
      open(
        el('p', { class: 'kicker' }, p.disputed ? 'Disputed area' : p.group ? 'Empire or alliance' : 'State', p.partOf && el('span', {}, `, part of ${p.partOf}`)),
        el('h2', {}, p.name),
        p.disputed && el('p', {}, disputeOf(p.name).note),
        el('p', { class: 'quiet' }, `These borders: ${formatSpan(p.from, p.to)}. About ${Math.round(p.area).toLocaleString('en')} km².`),
        p.disputed && turns(year, spot, disputedArea),
        article,
        listOf('Events here', inside.filter((e) => !['person', 'monument', 'learning'].includes(e.k)).sort((a, b) => Math.abs(a.y - year) - Math.abs(b.y - year))),
        mythsNow(myths.filter((s) => s.place && contains(geometry, s.lng, s.lat)), 'set here at this time'),
        listOf('Alive at this time, born here', inside.filter((e) => e.k === 'person').sort((a, b) => b.s - a.s)),
        listOf('Already standing', inside.filter((e) => e.k === 'monument' || e.k === 'learning').sort((a, b) => b.s - a.s)),
        spot && spotHistory(spot.lng, spot.lat, year),
        elsewhere(p.name, p.wiki),
      );
      const filled = fillArticle(article, p.wiki, year);
      if (!p.disputed) return;
      dispute = { at: `${spot.lng},${spot.lat}`, now: turnAt(year) };
      if (before?.at !== dispute.at) return;
      // Only the year is new, so the card stays where the reader had it.
      body.classList.add('still');
      body.scrollTop = scrolled;
      if (pressed) body.querySelector('.steps .now button')?.focus({ preventScroll: true });
      if (reading) {
        // Until the article is back the card may be too short to hold the place.
        const [mine, held] = [turn, body.scrollTop];
        filled.then(() => { if (mine === turn && body.scrollTop === held) body.scrollTop = scrolled; }, () => {});
      } else if (before.now !== dispute.now) follow(dispute.now);
    },

    // `culture` resolves to the people mapped at this spot, if any.
    async showSpot({ lng, lat }, year, culture) {
      const mine = open(el('p', { class: 'kicker' }, 'No recorded state'), el('h2', {}, formatYear(year)), el('p', { class: 'quiet loading' }, 'Looking around this spot'));
      const [people, today, disputed] = await Promise.all([
        Promise.race([culture, new Promise((r) => setTimeout(r, 4000))]).catch(() => null),
        countryAt(lng, lat).catch(() => null),
        disputedAt(lng, lat).catch(() => null),
      ]);
      if (mine !== turn) return;
      const country = disputed ? 'Kashmir' : today;
      const period = periodArticle(lng, lat, year);
      const article = el('div', {});
      const wider = el('div', {});
      const local = el('div', {});
      const where = country && (HISTORY[country]?.startsWith('the ') ? HISTORY[country] : country);
      open(
        el('p', { class: 'kicker' }, people ? 'People or culture' : 'No recorded state'),
        el('h2', {}, people?.name ?? (country ? `The land that is now ${where}` : 'Open water or unmapped land')),
        el('p', { class: 'quiet' }, people ? `From a general map of ${formatYear(people.year)}. The outline is a rough guess.` : 'The border data only covers known states, so this does not mean the land was empty.'),
        people && country && el('p', { class: 'today' }, 'Today this is part of ', el('strong', {}, where), disputed ? ', in an area that is disputed.' : '.'),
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

    // One tradition: every age and story in order, also those without a place on the map.
    showTradition(t) {
      open(
        el('p', { class: 'kicker with-icon' }, el('span', { class: 'icon', svg: iconSvg(`star-${t.id}`, 24) }), t.anime ? 'Anime' : 'Myths'),
        el('h2', {}, t.anime ? t.name : manyOf(t)),
        el('p', { class: 'quiet' }, t.order),
        t.sagas.map(sagaButton),
        mythList('Kingdoms', t.realms),
        t.ages.map((a) => mythList(a.title, a.stories, el('p', { class: 'quiet dated' }, `${a.note}. `, capital(mythWhen(a)), a.estimated && badge()))),
      );
      dress(t);
    },

    // One story to slide through, with its turning points.
    showSaga(g) {
      const article = el('div', {});
      open(
        el('p', { class: 'kicker with-icon' }, el('span', { class: 'icon', svg: iconSvg(`star-${g.t.id}`, 24) }), g.t.anime ? 'Anime' : oneOf(g.t)),
        el('h2', {}, g.name),
        el('p', { class: 'quiet' }, g.note),
        el('section', {}, el('h3', {}, g.route ? 'The stops' : 'Turning points'), el('ol', { class: g.route ? 'ladder steps stops' : 'ladder steps' }, g.steps.map((s, i) =>
          el('li', {}, el('button', { type: 'button', class: 'row', onclick: () => onStep(i) },
            el('span', { class: 'row-when' }, s.year ? formatYear(s.year) : i + 1, s.estimated && badge()), el('span', { class: 'row-name' }, s.text)))))),
        article,
        el('section', {}, el('button', { type: 'button', class: 'text-button', onclick: () => onTradition(g.t) }, `All ${manyOf(g.t)}`)),
        elsewhere(g.name, g.wiki, g.t.anime ? 'anime' : 'mythology'),
      );
      dress(g.t);
      storyArticle(article, g);
    },
    // The card stays as it is while time moves. Only the mark on its list goes along.
    markStep(now) {
      body.querySelectorAll('.steps li').forEach((li, i) => {
        li.classList.toggle('now', i === now);
        if (i === now) li.firstChild.setAttribute('aria-current', 'step');
        else li.firstChild.removeAttribute('aria-current');
      });
      if (!readOn()) follow(now);
    },

    // Both accounts side by side, and the form a person settles them with. Nothing here decides by itself.
    showConflict(c) {
      const review = reviewOf(c);
      const articles = c.sides.map(() => el('div', {}));
      open(
        el('p', { class: 'kicker with-icon' }, !review && el('span', { class: 'icon', svg: iconSvg('lock', 24) }), review ? 'Settled conflict' : 'Conflict, needs review'),
        el('h2', {}, conflictTitle(c)),
        el('p', { class: 'dated' }, capital(mythWhen({ from: c.from, to: c.to, estimated: false }))),
        el('p', { class: 'quiet' }, 'Both traditions tell of this place in the same years. Read both, then decide.'),
        c.sides.map((side, i) => el('div', { class: 'account', style: `--myth:${side.t.colour}` }, mythList(`${side.t.name} account`, side.list), articles[i])),
        review ? settled(c, review) : reviewForm(c),
      );
      if (!review) panel.classList.add('conflict');
      c.sides.forEach((side, i) => fillArticle(articles[i], side.list[0].wiki, undefined, { sections: 'none' }));
    },

    showMyth(s, others, onReal, conflicts) {
      const article = el('div', {});
      open(
        el('p', { class: 'kicker with-icon' }, el('span', { class: 'icon', svg: iconSvg(starOf(s), 24) }), s.km ? `${s.kind} of ${s.t.name} myth` : oneOf(s.t)),
        el('h2', {}, s.name),
        el('p', { class: 'dated' }, capital(mythWhen(s)), s.estimated && badge()),
        el('p', { class: 'quiet' }, s.estimated ? `${s.t.anime ? 'This year is a guess' : 'Nobody recorded a date'}. ${s.source}.` : `Date: ${s.source}.`),
        el('p', { class: 'quiet' }, s.shape ? (s.kind.endsWith('ingdom') ? `Ruled from ${s.place}.` : 'Its land on the map is drawn from words.') : s.km ? `Around ${s.place}. No source says how far it reached, so it is only a circle.` : s.place ? `${s.t.anime ? 'Set in or near' : 'Linked by tradition to'} ${s.place}.` : s.t.anime ? 'The story gives no exact place.' : 'No known place on Earth.'),
        conflicts.map((c) => el('button', { type: 'button', class: reviewOf(c) ? 'text-button' : 'wide-button locked', onclick: () => onConflict(c) },
          !reviewOf(c) && el('span', { class: 'icon', svg: iconSvg('lock', 24) }), reviewOf(c) ? `Settled: ${conflictTitle(c)}` : `${conflictTitle(c)}. Needs review`)),
        sagasWith(s).map(sagaButton),
        s.place && el('button', { type: 'button', class: 'wide-button real', onclick: onReal }, 'What history records here'),
        landOf(s),
        throughTime(s),
        article,
        mythsNow(others, 'at this time', 'Other '),
        el('section', {}, el('button', { type: 'button', class: 'text-button', onclick: () => onTradition(s.t) }, `All ${manyOf(s.t)}`)),
        elsewhere(s.name, s.wiki, s.t.anime ? `${s.t.name} anime` : 'mythology'),
      );
      dress(s.t);
      storyArticle(article, s);
    },

    // Older than any map. Only myths reach this far.
    showBeyond(year, myths) {
      const article = el('div', {});
      open(
        el('p', { class: 'kicker' }, 'Before recorded history'),
        el('h2', {}, formatYear(year)),
        el('p', { class: 'quiet' }, 'No map or dated event is this old, so the globe shows only myths. The land looks as it does today.'),
        mythsNow(myths, 'at this time'),
        el('section', {}, el('h3', {}, 'What science knows'), article),
      );
      fillArticle(article, year < -3300000 ? 'Pliocene' : 'Paleolithic', undefined, { sections: 'none' });
    },

    showWorld(year, borders, active, myths) {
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
        mythsNow(myths, 'at this time'),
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

const capital = (text) => text[0].toUpperCase() + text.slice(1);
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
