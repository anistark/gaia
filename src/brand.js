// The name written in water. The letters have almost no colour of their own: they bend what lies behind them,
// catch a soft glint at the upper left, gather light at the lower right and leave a soft shadow.
// Bending the live page needs Chromium, as on the cards. Elsewhere the glints and shadow still draw the letters.
import { canBend } from './glass.js';

const SIZE = 48;
const WEIGHT = 0.146; // extra stroke and spacing as shares of the size, also in the CSS
const SPACING = 0.2;
const ROOM = 10; // space around the letters, so strokes and blurs are not cut
const PULL = 22; // the strongest bend, in px

// `k` scales every length, so a saved picture drawn at twice the size gets the same look.
const filter = (id, k) => `<filter id="${id}" x="-15%" y="-40%" width="130%" height="190%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="${1.7 * k}" result="dome"/>
  <feSpecularLighting in="dome" surfaceScale="${2.6 * k}" specularConstant="0.5" specularExponent="20" lighting-color="#ffffff" result="g0"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>
  <feComposite in="g0" in2="SourceAlpha" operator="in" result="glint"/>
  <feOffset in="SourceAlpha" dx="${1.6 * k}" dy="${2.2 * k}"/><feGaussianBlur stdDeviation="${1.5 * k}" result="fromTop"/>
  <feFlood flood-color="#04121f" flood-opacity="0.32"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="fromTop" operator="out" result="depth"/>
  <feOffset in="SourceAlpha" dx="${-1.5 * k}" dy="${-2 * k}"/><feGaussianBlur stdDeviation="${1.3 * k}" result="fromBase"/>
  <feFlood flood-color="#d9f3ff" flood-opacity="0.36"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="fromBase" operator="out" result="gathered"/>
  <feGaussianBlur in="SourceAlpha" stdDeviation="${0.6 * k}"/><feComponentTransfer result="core"><feFuncA type="linear" slope="1.5" intercept="-0.45"/></feComponentTransfer>
  <feFlood flood-color="#e8f7ff" flood-opacity="0.42"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="core" operator="out" result="edge"/>
  <feFlood flood-color="#cfeaff" flood-opacity="0.07"/><feComposite in2="SourceAlpha" operator="in" result="body"/>
  <feOffset in="SourceAlpha" dx="${1 * k}" dy="${2.5 * k}"/><feGaussianBlur stdDeviation="${2.2 * k}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0.03  0 0 0 0.7 0"/><feComposite in2="SourceAlpha" operator="out" result="shadow"/>
  <feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/><feMergeNode in="depth"/><feMergeNode in="edge"/><feMergeNode in="gathered"/><feMergeNode in="glint"/></feMerge>
</filter>`;

const blank = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });

// The plain letters, with the start of the baseline at x, y.
function letters(w, h, x, y, scale) {
  const canvas = blank(w * scale, h * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.scale(scale, scale);
  g.font = `400 ${SIZE}px "Dune Rise", sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${SIZE * SPACING}px`;
  g.fillStyle = g.strokeStyle = '#f2ece0';
  g.lineJoin = 'round';
  g.lineWidth = WEIGHT * SIZE;
  g.fillText('Gaia', x, y);
  g.strokeText('Gaia', x, y);
  return canvas;
}

function soften(from, w, h, reach) {
  let a = from;
  for (const [step, line, count, lines] of [[1, w, w, h], [w, 1, h, w], [1, w, w, h], [w, 1, h, w]]) {
    const out = new Float32Array(a.length);
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let d = -reach; d <= reach; d++) sum += a[l * line + Math.max(0, Math.min(count - 1, i + d)) * step];
        out[l * line + i * step] = sum / (reach * 2 + 1);
      }
    }
    a = out;
  }
  return a;
}

// How far each point looks aside, from -1 to 1. The surface is a rounded bead, steepest at the edge of a letter.
function slopes(canvas, scale) {
  const { width: w, height: h } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, w, h);
  const bead = soften(Float32Array.from({ length: w * h }, (_, i) => data[i * 4 + 3] / 255), w, h, Math.round(2 * scale));
  const steep = 5 * scale;
  const limit = (n) => Math.max(-1, Math.min(1, n));
  const dx = new Float32Array(w * h);
  const dy = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      dx[i] = limit(((bead[i + 1] - bead[i - 1]) / 2) * steep);
      dy[i] = limit(((bead[i + w] - bead[i - w]) / 2) * steep);
    }
  }
  return { w, h, dx, dy };
}

// Puts a pane in the shape of the letters behind the title, and lets it bend the backdrop.
async function pourWater(title) {
  await document.fonts.load(`400 ${SIZE}px "Dune Rise"`);
  const ink = title.querySelector('.ink');
  const w = ink.offsetWidth + ROOM * 2;
  const h = ink.offsetHeight + ROOM * 2;
  const m = blank(1, 1).getContext('2d');
  m.font = `400 ${SIZE}px "Dune Rise"`;
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = m.measureText('Gaia');
  const x = ROOM + parseFloat(getComputedStyle(ink).paddingLeft);
  const y = ROOM + ink.offsetHeight / 2 + (up - down) / 2;

  const { dx, dy } = slopes(letters(w, h, x, y, 1), 1);
  const map = blank(w, h);
  const g = map.getContext('2d');
  const img = g.createImageData(w, h);
  for (let i = 0; i < dx.length; i++) img.data.set([128 + dx[i] * 127, 128 + dy[i] * 127, 128, 255], i * 4);
  g.putImageData(img, 0, 0);
  document.getElementById('brand-defs').insertAdjacentHTML('beforeend', `<filter id="brand-lens" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage href="${map.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${PULL * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`);

  const water = document.createElement('span');
  water.className = 'water';
  water.style.cssText = `inset: ${-ROOM}px; mask: url(${letters(w, h, x, y, 3).toDataURL()}) 0 0 / 100% 100% no-repeat; backdrop-filter: url(#brand-lens) brightness(1.12) saturate(1.2);`;
  title.prepend(water);
}

// The same lettering on a saved picture. x, y is the start of the baseline, in page px.
export function drawBrand(g, x, y, scale) {
  const w = SIZE * 5;
  const h = SIZE * 2;
  const top = SIZE * 1.4;
  const shape = letters(w, h, ROOM, top, scale);
  const left = Math.round((x - ROOM) * scale);
  const up = Math.round((y - top) * scale);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);

  const { w: pw, h: ph, dx, dy } = slopes(shape, scale);
  const from = g.getImageData(left, up, pw, ph);
  const bent = new ImageData(pw, ph);
  const side = (n, max) => Math.max(0, Math.min(max - 1, Math.round(n)));
  for (let i = 0; i < dx.length; i++) {
    const at = (side(Math.floor(i / pw) + dy[i] * PULL * scale, ph) * pw + side((i % pw) + dx[i] * PULL * scale, pw)) * 4;
    for (let c = 0; c < 3; c++) bent.data[i * 4 + c] = from.data[at + c] * 1.12;
    bent.data[i * 4 + 3] = 255;
  }
  const pane = blank(pw, ph);
  const p = pane.getContext('2d');
  p.putImageData(bent, 0, 0);
  p.globalCompositeOperation = 'destination-in';
  p.drawImage(shape, 0, 0);
  g.drawImage(pane, left, up);

  // Safari has no canvas filters, so there the letters are drawn faintly instead.
  if ('filter' in g) g.filter = 'url(#brand-2x)';
  else g.globalAlpha = 0.5;
  g.drawImage(shape, left, up);
  g.restore();
}

export function addBrand() {
  document.body.insertAdjacentHTML('beforeend', `<svg id="brand-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${filter('brand', 1)}${filter('brand-2x', 2)}</svg>`);
  if (canBend) pourWater(document.querySelector('h1')).catch(() => {}); // the letters still stand without it
}
