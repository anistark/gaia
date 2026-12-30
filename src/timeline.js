import { FIRST, LAST, yearToPos, posToYear, clampYear, addYears, formatYear, parseYear, eraOf, centuryOf } from './time.js';
import { KINDS } from './data.js';
import { createPin } from './pin.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LABELS = [-10000, -5000, -3000, -2000, -1000, -500, 1, 500, 1000, 1500, 1700, 1800, 1900, 2000];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (id) => document.getElementById(id);

export function createTimeline({ year, month, onYear, onGlide, onMonth }) {
  const track = $('track');
  const canvas = $('ticks');
  const movePin = createPin(track, canvas);
  const big = $('year');
  let current = year;
  let shown = year;
  let marks = [];
  let playing = null;
  let frame = null;

  // The scale stops short of the screen edges, and the line runs on and fades out.
  const inset = () => Math.max(26, track.clientWidth * 0.03);
  const toX = (y) => inset() + yearToPos(y) * (track.clientWidth - inset() * 2);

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
      const tall = Math.min(30, 4 + e.s / 5) * (0.35 + 0.65 * fade(x));
      g.globalAlpha = 0.65 * fade(x);
      g.fillStyle = KINDS[e.k].colour;
      g.fillRect(x, base - tall, 1, tall);
    }
    g.globalAlpha = 1;
    const line = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 20; i++) line.addColorStop(i / 20, `rgba(242, 236, 224, ${0.5 * fade((w * i) / 20)})`);
    g.fillStyle = line;
    g.fillRect(0, base, w, 1);
    g.font = '12px "Dune Rise", "JetBrains Mono Variable", monospace';
    g.textAlign = 'center';
    let end = -99;
    for (const y of LABELS) {
      const text = formatYear(y).toLowerCase(); // see the note on Dune Rise in the CSS
      const half = g.measureText(text).width / 2;
      const x = Math.max(half + 6, Math.min(w - half - 6, toX(y)));
      if (x - half < end + 14) continue;
      // Labels fade less than the marks, so the first and last years stay readable.
      g.fillStyle = `rgba(242, 236, 224, ${0.55 + 0.25 * fade(x)})`;
      g.fillRect(toX(y), base, 1, 6);
      g.fillText(text, x, base + 20);
      end = x + half;
    }
  }

  function render(y) {
    shown = y;
    if (document.activeElement !== big) big.value = formatYear(clampYear(y));
    movePin(toX(y));
    onGlide(y);
    $('era').textContent = `${eraOf(y)}, ${centuryOf(clampYear(y))}`;
    track.setAttribute('aria-valuenow', clampYear(y));
    track.setAttribute('aria-valuetext', formatYear(clampYear(y)));
  }

  // The pin and the number glide to the new year. The map is told straight away.
  function go(y, { glide = true } = {}) {
    const goal = clampYear(y);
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
    if (e.target.closest('input, select, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
    const onTrack = e.target === track;
    const step = { ArrowLeft: -1, ArrowRight: 1, PageDown: -100, PageUp: 100 }[e.key];
    if (step && (onTrack || !e.target.closest('#map'))) {
      e.preventDefault();
      stop();
      go(addYears(current, step * (e.shiftKey ? 10 : 1)));
    } else if (onTrack && e.key === 'Home') go(FIRST);
    else if (onTrack && e.key === 'End') go(LAST);
  });

  document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
    stop();
    go(addYears(current, Number(b.dataset.step)));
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
    if (current >= LAST) go(-3400);
    $('play').setAttribute('aria-pressed', 'true');
    $('play').setAttribute('aria-label', 'Pause');
    let owed = 0;
    playing = setInterval(() => {
      owed += Number($('speed').value) / 10;
      const whole = Math.floor(owed);
      if (!whole) return;
      owed -= whole;
      go(addYears(current, whole), { glide: false });
      if (current >= LAST) stop();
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

  new ResizeObserver(() => {
    paint();
    render(shown);
  }).observe(track);
  render(year);
  document.fonts.load('12px "Dune Rise"').then(paint, () => {}); // the canvas does not redraw itself when a font arrives

  return {
    go,
    stop,
    setMarks(list) {
      marks = list;
      paint();
    },
  };
}

export const formatDate = (e) => `${e.a ? 'about ' : ''}${e.d ? `${e.d} ` : ''}${e.m ? `${MONTHS[e.m - 1]} ` : ''}${formatYear(e.a ? Math.round(e.y / 10) * 10 || 1 : e.y)}`;
