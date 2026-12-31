// The checklist of traditions, and the striped bands above the timeline that show when their myths happen.
import { el } from './dom.js';
import { MYTHS, TRADITIONS, isAhead, kindsIn, manyOf, mythActive, mythWhen, oneOf } from './myths.js';
import { conflictTitle, lockedConflicts } from './conflicts.js';
import { LOCKED, iconSvg } from './mapstyle.js';

const $ = (id) => document.getElementById(id);
// Drawn as lines, like the tools on the right edge.
const line = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const BOOK = line('M12 6.500C9.500 4.700 6.500 4.300 3 4.500v13.500c3.500-.2 6.500.200 9 2 2.500-1.800 5.500-2.200 9-2V4.500c-3.500-.2-6.500.200-9 2zM12 6.500V20');
const TICK_ALL = line('M3 7.500h13.500V21H3zM7.500 3.500H21V17M6.500 14l2.500 2.500 4.500-5');
const CLEAR_ALL = line('M3 7.500h13.500V21H3zM7.500 3.500H21V17M6.500 14.250h6.500');
const REACH = 9; // how close a pointer must be to a mark, in px

export function createMythLayer({ ticked, timeline, onTick, onTickAll, onStories, onMyth, onConflict, onSaga, onYear }) {
  const canvas = $('lanes');
  const tip = $('tip');
  const chosen = () => TRADITIONS.filter((t) => ticked.has(t.id));
  const rowHeight = () => (chosen().length <= 4 ? 11 : chosen().length <= 7 ? 8 : 6);
  let year = 0;

  const boxes = TRADITIONS.map((t) => el('input', { type: 'checkbox', checked: ticked.has(t.id), onchange: (e) => {
    ticked[e.target.checked ? 'add' : 'delete'](t.id);
    onTick(t, e.target.checked);
  } }));
  const row = (t) => el('div', {},
    el('label', {}, boxes[TRADITIONS.indexOf(t)], el('span', { class: 'stripes', style: `--myth:${t.colour}` }), t.name),
    el('button', { type: 'button', 'aria-label': `All ${manyOf(t)}`, title: `All ${manyOf(t)}`, svg: BOOK, onclick: () => onStories(t) }));
  $('myth-list').append(...MYTHS.map(row));
  $('anime-list').append(...TRADITIONS.filter((t) => t.anime).map(row));

  // Selects the myths only. Anime is ticked by hand.
  const all = $('myth-all');
  const every = () => MYTHS.every((t) => ticked.has(t.id));
  all.addEventListener('click', () => {
    const on = !every();
    MYTHS.forEach((t) => ticked[on ? 'add' : 'delete'](t.id));
    onTickAll(on);
  });

  $('saga-list').append(...TRADITIONS.flatMap((t) => t.sagas).map((s) => el('li', {}, el('button', { type: 'button', class: 'row', onclick: () => onSaga(s) },
    el('span', { class: 'stripes', style: `--myth:${s.t.colour}` }), el('span', { class: 'row-name' }, s.name), el('span', { class: 'row-when' }, s.t.anime ? 'Anime' : s.t.name)))));

  // Goes through the locked places one by one.
  let turn = 0;
  $('myth-locked').addEventListener('click', () => {
    const open = lockedConflicts(ticked);
    onConflict(open[turn++ % open.length]);
  });

  // The years in which a ticked myth begins, for the two jump buttons.
  const jump = (way) => {
    const years = [...new Set(chosen().flatMap((t) => t.all.filter((s) => !isAhead(s)).map((s) => s.from)))].sort((a, b) => a - b);
    const to = way < 0 ? years.findLast((y) => y < year) : years.find((y) => y > year);
    if (to !== undefined) onYear(to);
  };
  $('myth-back').addEventListener('click', () => jump(-1));
  $('myth-next').addEventListener('click', () => jump(1));

  function stripes(g, colour, ratio) {
    const tile = Object.assign(document.createElement('canvas'), { width: 6 * ratio, height: 6 * ratio });
    const t = tile.getContext('2d');
    t.scale(ratio, ratio);
    t.strokeStyle = colour;
    t.lineWidth = 2;
    t.beginPath();
    for (const x of [-6, 0, 6]) {
      t.moveTo(x - 1, 7);
      t.lineTo(x + 7, -1);
    }
    t.stroke();
    const pattern = g.createPattern(tile, 'repeat');
    pattern.setTransform(new DOMMatrix().scale(1 / ratio));
    return pattern;
  }

  function clash(c) {
    const rows = c.sides.map((s) => chosen().indexOf(s.t)).sort((a, b) => a - b);
    const width = Math.max(4, timeline.toX(c.to) - timeline.toX(c.from));
    return { x: timeline.toX(c.from) - 2, width, top: rows[0] * rowHeight(), bottom: (rows[1] + 1) * rowHeight() };
  }

  function paint() {
    const list = chosen();
    const row = rowHeight();
    document.documentElement.style.setProperty('--lanes', list.length ? `${list.length * row + 8}px` : '0px');
    canvas.hidden = !list.length;
    if (!list.length) return;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    const g = canvas.getContext('2d');
    g.scale(ratio, ratio);
    list.forEach((t, i) => {
      const y = i * row + 1;
      const h = row - 3;
      const fill = stripes(g, t.colour, ratio);
      for (const a of t.ages) {
        const x = Math.max(-9, timeline.toX(a.from));
        const w = Math.max(2, Math.min(canvas.clientWidth + 9, timeline.toX(a.to)) - x - 1);
        if (x > canvas.clientWidth || x + w < 0) continue;
        g.globalAlpha = a.estimated ? 0.45 : 0.95; // estimates are fainter
        g.fillStyle = fill;
        g.fillRect(x, y, w, h);
        g.strokeStyle = t.colour;
        g.lineWidth = 0.7;
        g.strokeRect(x, y, w, h);
      }
      g.fillStyle = t.colour;
      for (const s of t.all) {
        if (isAhead(s) || (s.age && s.from === s.age.from && s.to === s.age.to)) continue;
        g.globalAlpha = s.estimated ? 0.6 : 1;
        g.fillRect(timeline.toX(s.from) - 1, y - 1, 2, h + 2);
      }
    });
    // A locked conflict ties the two bands together in red.
    g.globalAlpha = 1;
    g.fillStyle = LOCKED;
    for (const c of lockedConflicts(ticked)) {
      const { x, width, top, bottom } = clash(c);
      g.fillRect(x, top, width, bottom - top);
    }
  }

  // The myth under the pointer: a mark if one is close, else the age whose band it is.
  function at(e) {
    const box = canvas.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const conflict = lockedConflicts(ticked).find((c) => {
      const r = clash(c);
      return x >= r.x - 2 && x <= r.x + r.width + 2 && y >= r.top && y <= r.bottom;
    });
    if (conflict) return { conflict };
    const t = chosen()[Math.floor((e.clientY - box.top) / rowHeight())];
    if (!t) return null;
    const near = t.all.filter((s) => !isAhead(s)).map((s) => ({ s, d: Math.abs(timeline.toX(s.from) - x) })).sort((a, b) => a.d - b.d)[0];
    const age = t.ages.find((a) => x >= timeline.toX(a.from) && x <= timeline.toX(a.to));
    if (near && near.d <= (age ? REACH / 2 : REACH)) return { t, s: near.s, name: near.s.name, when: near.s };
    return age ? { t, age, name: age.title, when: age, x } : null;
  }
  canvas.addEventListener('pointermove', (e) => {
    const hit = at(e);
    tip.hidden = !hit;
    if (!hit) return;
    tip.textContent = hit.conflict ? `${conflictTitle(hit.conflict)}. Needs review` : `${hit.name}, ${oneOf(hit.t)}, ${mythWhen(hit.when)}${hit.when.estimated ? ' (estimated)' : ''}`;
    tip.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 290)}px, ${e.clientY - 60}px)`;
  });
  canvas.addEventListener('pointerleave', () => (tip.hidden = true));
  canvas.addEventListener('click', (e) => {
    const hit = at(e);
    if (hit?.conflict) onConflict(hit.conflict);
    else if (hit?.s) onMyth(hit.s);
    else onYear(timeline.yearAt(e.clientX - canvas.getBoundingClientRect().left));
  });

  return {
    paint,
    sync() {
      TRADITIONS.forEach((t, i) => (boxes[i].checked = ticked.has(t.id)));
      const label = every() ? 'Clear all myths' : 'Select all myths';
      all.innerHTML = every() ? CLEAR_ALL : TICK_ALL;
      all.title = label;
      all.setAttribute('aria-label', label);
      const locked = lockedConflicts(ticked).length;
      $('myth-locked').hidden = !locked;
      $('myth-locked').replaceChildren(el('span', { class: 'icon', svg: iconSvg('lock', 24) }), `${locked} ${locked === 1 ? 'conflict' : 'conflicts'} to review`);
      paint();
    },
    // Tells the checklist how many ticked myths belong to this year.
    count(now, active) {
      year = now;
      $('myth-now').textContent = !ticked.size ? 'Tick a name to see its stories on the globe and the timeline.'
        : active.length ? `In this year: ${active.length} from the ticked ${kindsIn(active)}.` : 'Nothing you ticked falls in this year.';
      $('myth-back').disabled = $('myth-next').disabled = !ticked.size;
    },
    active: (now, span) => chosen().flatMap((t) => t.all.filter((s) => mythActive(s, now, span))),
  };
}
