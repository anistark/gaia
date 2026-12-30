// The position fix under the name: [latitude, longitude, year] for the middle of the globe.
// South and west are negative, and the year always says AD or BC. The page and saved pictures both show it.
import { clampYear } from './time.js';

const GREEN = '#33ff33'; // terminal green, also --terminal in the CSS
const HEIGHT = 30;
const CUT = 9; // the corner cut away at the bottom right

const degrees = (n) => (Number(n.toFixed(3)) || 0).toFixed(3); // never "-0.000"
export function fixText({ lat, lng }, year) {
  const y = clampYear(year);
  return `[${degrees(lat)}, ${degrees(lng)}, ${Math.abs(y)} ${y < 0 ? 'BC' : 'AD'}]`;
}

export function createFix(node, view, year) {
  let at = view;
  let when = year;
  let frame = null;
  let rest;
  const text = document.createElement('span');
  node.replaceChildren(text);
  const draw = () => {
    frame = null;
    // The copy in data-text carries the breathing glow, see the CSS.
    text.textContent = text.dataset.text = fixText(at, when);
  };
  // One redraw per frame at most. The colours split while anything moves.
  const change = () => {
    frame ??= requestAnimationFrame(draw);
    node.classList.add('moving');
    clearTimeout(rest);
    rest = setTimeout(() => node.classList.remove('moving'), 160);
  };
  draw();
  return {
    place(c) {
      at = c;
      change();
    },
    time(y) {
      if (y === when) return;
      when = y;
      change();
    },
  };
}

export function drawFix(g, x, y, view, year, font) {
  const text = fixText(view, year);
  g.save();
  g.translate(x, y);
  g.font = `500 14px ${font}`;
  const w = g.measureText(text).width + 18;
  g.fillStyle = 'rgba(8, 8, 10, 0.72)';
  g.beginPath();
  [[0, 0], [w, 0], [w, HEIGHT - CUT], [w - CUT, HEIGHT], [0, HEIGHT]].forEach((p) => g.lineTo(...p));
  g.fill();
  g.fillStyle = GREEN;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  g.fillText(text, 5, 20);
  g.restore();
}
