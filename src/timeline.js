import { FIRST, LAST, range, inView, pace, yearToPos, posToYear, clampYear, addYears, formatYear, parseYear, chapterOf } from './time.js';
import { KINDS } from './data.js';
import { createPin } from './pin.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LABELS = [-10000, -5000, -3000, -2000, -1000, -500, 1, 500, 1000, 1500, 1700, 1800, 1900, 2000];
const short = (n) => new Intl.NumberFormat('en', { notation: 'compact' }).format(n);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (id) => document.getElementById(id);

export function createTimeline({ year, month, onYear, onGlide, onMonth, onScale, onLeave }) {
  const track = $('track');
  const canvas = $('ticks');
  const movePin = createPin(track, canvas);
  const big = $('year');
  let current = year;
  let shown = year;
  let marks = [];
  let turns = null; // the turning points of a story, { colour, years }
  let playing = null;
  let frame = null;

  // The scale stops short of the screen edges, and the line runs on and fades out.
  const inset = () => Math.max(26, track.clientWidth * 0.03);
  // While the scale changes, every year slides from its old place to its new one.
  let morph = null; // { from, k }
  const place = (y) => (morph ? yearToPos(y, morph.from) * (1 - morph.k) + yearToPos(y) * morph.k : yearToPos(y));
  const toX = (y) => inset() + place(y) * (track.clientWidth - inset() * 2);

  // 1, 2, 3 ... 9 of every power of ten that lies outside recorded history, as on any logarithmic scale.
  function outside() {
    const first = Math.min(range.first, morph?.from.first ?? FIRST);
    const last = Math.max(range.last, morph?.from.last ?? LAST);
    const years = [];
    for (let unit = 1000; unit <= Math.max(-first, last); unit *= 10)
      for (let i = 1; i < 10; i++) {
        if (-i * unit < FIRST && -i * unit >= first) years.push(-i * unit);
        if (i * unit > LAST && i * unit <= last) years.push(i * unit);
      }
    return years;
  }

  // Round years for a zoomed view, wide enough apart for their names. The small marks between them come in tenths or fifths.
  function closeUp(w) {
    const { from, to } = range.view;
    const least = ((to - from) * 110) / w;
    const unit = 10 ** Math.floor(Math.log10(least));
    const step = [1, 2, 5, 10].find((n) => n * unit >= least) * unit;
    const every = (n) => Array.from({ length: Math.floor(to / n) - Math.ceil(from / n) + 1 }, (_, i) => (Math.ceil(from / n) + i) * n).filter(Boolean);
    return { big: every(step), small: every(Math.max(1, step / 10)) };
  }

  function paint() {
    const ratio = Math.min(devicePixelRatio, 2);
    const w = track.clientWidth;
    const h = track.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const g = canvas.getContext('2d');
    g.scale(ratio, ratio);
    const base = 50; // matches the foot of the pin in the CSS
    // 0 at the screen edges, 1 across the middle.
    const fade = (x) => {
      const t = Math.max(0, Math.min(1, Math.min(x, w - x) / (w * 0.2)));
      return t * t * (3 - 2 * t);
    };
    for (const e of marks) {
      const x = toX(e.y);
      if (x < 0 || x > w) continue;
      const tall = Math.min(30, 4 + e.s / 5) * (0.35 + 0.65 * fade(x));
      g.globalAlpha = 0.65 * fade(x);
      g.fillStyle = KINDS[e.k].colour;
      g.fillRect(x, base - tall, 1, tall);
    }
    g.globalAlpha = 1;
    const line = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 20; i++) line.addColorStop(i / 20, `rgba(242, 236, 224, ${0.5 * fade((w * i) / 20)})`);
    g.fillStyle = line;
    // Before and after recorded history the line is broken, because the scale is a different one there.
    const past = !range.view && (range.past || morph?.from.past);
    const future = !range.view && (range.future || morph?.from.future);
    const from = past ? toX(FIRST) : 0;
    const to = future ? toX(LAST) : w;
    g.fillRect(from, base, to - from, 1);
    if (past || future) g.fillStyle = 'rgba(242, 236, 224, 0.5)'; // no fade, there is little else to see out there
    for (let x = from - 8; x > -8; x -= 8) g.fillRect(x, base, 4, 1);
    for (let x = to + 4; x < w; x += 8) g.fillRect(x, base, 4, 1);
    for (const y of past || future ? outside() : []) {
      const major = /^10*$/.test(Math.abs(y));
      g.globalAlpha = major ? 0.8 : 0.4;
      g.fillRect(toX(y), base - (major ? 7 : 4), 1, major ? 7 : 4);
    }
    g.globalAlpha = 1;
    if (past) g.fillRect(from, base - 14, 1, 14);
    if (future) g.fillRect(to, base - 14, 1, 14);
    const near = range.view && closeUp(w);
    if (near) {
      g.fillStyle = 'rgba(242, 236, 224, 0.4)';
      for (const y of near.small) g.fillRect(toX(y), base - 4, 1, 4);
    }
    if (turns) {
      g.fillStyle = turns.colour;
      for (const y of turns.years) g.fillRect(toX(y) - 1, base - 20, 2, 20);
    }
    g.font = '12px "Dune Rise", "JetBrains Mono Variable", monospace';
    g.textAlign = 'center';
    // The ends come first, so when room is short it is the years between them that go without a name.
    const ends = [range.past && range.first, range.past && FIRST, range.future && range.last, range.future && LAST].filter(Boolean);
    const taken = [];
    for (const y of near ? near.big : [...ends, ...outside().filter((v) => /^10*$/.test(Math.abs(v))), ...LABELS]) {
      if (toX(y) < 0 || toX(y) > w) continue;
      const text = (Math.abs(y) >= 1e5 ? `${short(Math.abs(y))} ${y < 0 ? 'BC' : 'AD'}` : formatYear(y)).toLowerCase(); // see the note on Dune Rise in the CSS
      const half = g.measureText(text).width / 2;
      const x = Math.max(half + 6, Math.min(w - half - 6, toX(y)));
      if (taken.some(([a, b]) => x - half < b + 14 && x + half > a - 14)) continue;
      // Labels fade less than the marks, so the first and last years stay readable.
      g.fillStyle = `rgba(242, 236, 224, ${0.55 + 0.25 * fade(x)})`;
      g.fillRect(toX(y), base, 1, 6);
      g.fillText(text, x, base + 20);
      taken.push([x - half, x + half]);
    }
  }

  function render(y) {
    shown = y;
    if (document.activeElement !== big) big.value = formatYear(clampYear(y));
    big.style.setProperty('--chars', big.value.length);
    if (pace(y) !== worth) relabel(pace(y));
    movePin(toX(y));
    onGlide(y);
    $('era').textContent = chapterOf(clampYear(y));
    track.setAttribute('aria-valuenow', clampYear(y));
    track.setAttribute('aria-valuetext', formatYear(clampYear(y)));
  }

  // The steps and the speeds are worth more years the further out the pin is, and their labels say so.
  let worth = 1;
  function relabel(to) {
    worth = to;
    document.querySelectorAll('[data-step]').forEach((b) => {
      const n = Number(b.dataset.step);
      const years = Math.abs(n) * worth;
      b.textContent = `${n < 0 ? '-' : '+'}${short(years)}`;
      b.setAttribute('aria-label', `${n < 0 ? 'Back' : 'Forward'} ${years.toLocaleString('en')} ${years === 1 ? 'year' : 'years'}`);
    });
    for (const o of $('speed').options) o.textContent = `${short(o.value * worth)} y/s`;
  }

  // The pin and the number glide to the new year. The map is told straight away.
  function go(y, { glide = true } = {}) {
    const goal = clampYear(y);
    if (!inView(goal)) onLeave(); // back to the whole timeline
    cancelAnimationFrame(frame);
    if (goal !== current) {
      current = goal;
      onYear(goal);
    }
    const from = yearToPos(shown);
    const to = yearToPos(goal);
    if (!glide || calm.matches || Math.abs(to - from) < 0.002) return render(goal);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 700);
      const k = 1 - (1 - t) ** 3;
      render(t === 1 ? goal : posToYear(from + (to - from) * k));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  // Steps and playback stay inside a zoomed view. Anything that names a year of its own may leave it.
  const held = (y) => (range.view ? Math.max(range.view.from, Math.min(range.view.to, y)) : y);

  const pointerYear = (e) => posToYear((e.clientX - track.getBoundingClientRect().left - inset()) / (track.clientWidth - inset() * 2));
  track.addEventListener('pointerdown', (e) => {
    stop();
    track.setPointerCapture(e.pointerId);
    track.focus({ preventScroll: true, focusVisible: false });
    go(pointerYear(e));
  });
  track.addEventListener('pointermove', (e) => {
    if (track.hasPointerCapture(e.pointerId) && e.buttons) go(pointerYear(e), { glide: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    const onTrack = e.target === track;
    const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -100, PageUp: 100 }[e.key];
    if (step && (onTrack || !e.target.closest('#map'))) {
      e.preventDefault();
      stop();
      go(held(addYears(current, step * (e.shiftKey ? 10 : 1) * pace(current))));
    } else if (onTrack && e.key === 'Home') go(held(range.first));
    else if (onTrack && e.key === 'End') go(held(range.last));
  });

  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    stop();
    go(held(addYears(current, Number(b.dataset.step) * pace(current))));
  }));
  big.addEventListener('focus', () => {
    stop();
    big.select();
  });
  const typed = () => {
    const y = parseYear(big.value);
    big.blur();
    if (y) go(y);
    else render(current);
  };
  big.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') typed();
    if (e.key === 'Escape') {
      big.value = '';
      big.blur();
      render(current);
    }
  });
  big.addEventListener('change', typed);

  function stop() {
    clearInterval(playing);
    playing = null;
    $('play').setAttribute('aria-pressed', 'false');
    $('play').setAttribute('aria-label', 'Play');
  }
  function play() {
    if (current >= held(range.last)) go(held(-3400));
    $('play').setAttribute('aria-pressed', 'true');
    $('play').setAttribute('aria-label', 'Pause');
    let owed = 0;
    playing = setInterval(() => {
      owed += Number($('speed').value) / 10;
      const whole = Math.floor(owed);
      if (!whole) return;
      owed -= whole;
      go(held(addYears(current, whole * pace(current))), { glide: false });
      if (current >= held(range.last)) stop();
    }, 100);
  }
  $('play').addEventListener('click', () => (playing ? stop() : play()));

  const strip = $('months');
  const setMonth = (m) => {
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === m)));
    onMonth(m);
  };
  ['All year', ...MONTHS].forEach((name, i) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.type = 'button';
    b.setAttribute('aria-pressed', String(i === month));
    b.addEventListener('click', () => setMonth(i));
    strip.append(b);
  });

  const redraw = () => {
    paint();
    onScale();
    render(shown);
  };
  const setLimits = () => {
    track.setAttribute('aria-valuemin', range.view?.from ?? range.first);
    track.setAttribute('aria-valuemax', range.view?.to ?? range.last);
  };

  // Makes room for years before or after recorded history, takes it back, or zooms in on a story.
  let stretching = null;
  function stretch(next) {
    const same = (a, b) => a.first === b.first && a.last === b.last && a.view?.from === b.view?.from && a.view?.to === b.view?.to;
    if (same(next, range)) return false;
    cancelAnimationFrame(stretching);
    cancelAnimationFrame(frame);
    morph = { from: { ...range }, k: 0 };
    Object.assign(range, next);
    setLimits();
    const inside = clampYear(held(current));
    const start = performance.now();
    const step = (now) => {
      const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 600));
      stretching = t < 1 ? requestAnimationFrame(step) : null;
      if (t < 1) morph.k = 1 - (1 - t) ** 3;
      else morph = null;
      redraw();
    };
    if (inside !== current) {
      current = inside;
      onYear(inside);
    }
    shown = current;
    step(start);
    return true;
  }

  new ResizeObserver(redraw).observe(track);
  setLimits();
  render(year);
  document.fonts.load('12px "Dune Rise"').then(paint, () => {}); // the canvas does not redraw itself when a font arrives

  return {
    go,
    stop,
    stretch,
    toX, // where a year sits on the line, in px from the left of the screen
    yearAt: (x) => posToYear((x - inset()) / (track.clientWidth - inset() * 2)),
    setTurns(next) {
      turns = next;
      paint();
    },
    setMarks(list) {
      marks = list;
      paint();
    },
  };
}

export const formatDate = (e) => `${e.a ? 'about ' : ''}${e.d ? `${e.d} ` : ''}${e.m ? `${MONTHS[e.m - 1]} ` : ''}${formatYear(e.a ? Math.round(e.y / 10) * 10 || 1 : e.y)}`;
