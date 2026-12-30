import { drawBrand } from './brand.js';
import { drawFix } from './fix.js';
import { formatYear } from './time.js';

// Saves what the globe shows as a clean picture: no buttons or cards, with a caption and the credits the data asks for.
const LAMP = '#f2ece0';
const SOFT = '#b9b4aa';
const MONO = '"JetBrains Mono Variable", monospace';
const CAPTION = 170; // the strip at the bottom where the timeline sits on screen

const visible = (map, id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none';

export function creditsFor(map) {
  const zoom = map.getZoom();
  return [
    visible(map, 'states') && 'Borders: Cliopatria, CC BY 4.0, simplified',
    visible(map, 'peoples') && 'Peoples: historical-basemaps',
    visible(map, 'modern') && "Today's borders: Natural Earth",
    'Imagery: NASA Blue Marble',
    zoom > 5.5 && 'Sentinel-2 cloudless by EOX, CC BY 4.0 (modified Copernicus Sentinel data 2016 and 2017)',
    (zoom >= 3 || map.getTerrain()) && 'Relief: Terrain Tiles',
  ].filter(Boolean).join(' / ');
}

const settled = (map, ms) => new Promise((resolve) => {
  const timer = setTimeout(resolve, ms);
  map.once('idle', () => {
    clearTimeout(timer);
    resolve();
  });
});

// The map clears its canvas after each frame, so the copy has to happen inside one.
const copyFrame = (map) => new Promise((resolve) => {
  map.once('render', () => {
    const from = map.getCanvas();
    const copy = Object.assign(document.createElement('canvas'), { width: from.width, height: from.height });
    copy.getContext('2d').drawImage(from, 0, 0);
    resolve(copy);
  });
  map.triggerRepaint();
});

function wrap(g, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (g.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

// The same daylight that the page lays over the globe in CSS (#sun).
function drawSun(g, sun) {
  const strength = Number(sun.style.opacity);
  if (!strength) return;
  const box = sun.getBoundingClientRect();
  const r = box.width / 2;
  const x = box.left + r;
  const y = box.top + r;
  const disc = (stops, px, py) => {
    const cx = box.left + box.width * px;
    const cy = box.top + box.height * py;
    const fill = g.createRadialGradient(cx, cy, 0, cx, cy, box.width * Math.hypot(1 - px, 1 - py));
    for (const [at, c] of stops) fill.addColorStop(at, c);
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  g.save();
  g.globalAlpha = strength;
  disc([[0, 'rgba(3,6,16,0)'], [0.48, 'rgba(3,6,16,0)'], [0.76, 'rgba(3,6,16,0.42)'], [1, 'rgba(3,6,16,0.78)']], 0.36, 0.32);
  disc([[0, 'rgba(255,246,222,0.2)'], [0.38, 'rgba(255,246,222,0)'], [1, 'rgba(255,246,222,0)']], 0.34, 0.28);
  // Air glow, outside the disc only.
  const glow = g.createRadialGradient(x - 10, y - 14, r - 33, x - 10, y - 14, r + 37);
  for (let i = 0; i <= 8; i++) glow.addColorStop(i / 8, `rgba(110,170,255,${0.28 * (0.5 + 0.5 * Math.cos((Math.PI * i) / 8))})`);
  g.fillStyle = glow;
  g.beginPath();
  g.arc(x - 10, y - 14, r + 38, 0, Math.PI * 2);
  g.closePath();
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill('evenodd');
  g.restore();
}

export async function takePicture(map, { year, title }) {
  const box = map.getContainer();
  const ratio = map.getPixelRatio();
  const spot = visible(map, 'spot');
  if (spot) map.setLayoutProperty('spot', 'visibility', 'none');
  let frame;
  try {
    if (ratio < 2) map.setPixelRatio(2);
    await Promise.all([settled(map, 4000), document.fonts.load('400 26px "Dune Rise"'), document.fonts.load(`500 40px ${MONO}`)]);
    frame = await copyFrame(map);
  } finally {
    if (ratio < 2) map.setPixelRatio(ratio);
    if (spot) map.setLayoutProperty('spot', 'visibility', 'visible');
  }

  // An open card pushes the globe aside, so its share of the screen is cut away to keep the globe in the middle.
  const pad = map.getPadding();
  const scale = frame.width / box.clientWidth;
  const left = Math.round(pad.left);
  const w = box.clientWidth - left;
  const h = Math.round(box.clientHeight - Math.max(0, pad.bottom - CAPTION));
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) });
  const g = out.getContext('2d');
  g.scale(scale, scale);

  g.save();
  g.translate(-left, 0);
  g.save();
  g.translate(box.clientWidth * 0.3, box.clientHeight * 0.2);
  g.scale(box.clientWidth * 0.9, box.clientHeight * 0.9);
  const space = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  space.addColorStop(0, '#0e131d');
  space.addColorStop(0.7, '#08080a');
  g.fillStyle = space;
  g.fillRect(-2, -2, 4, 4);
  g.restore();
  const stars = document.getElementById('stars');
  const at = stars.getBoundingClientRect();
  g.drawImage(stars, at.left, at.top, at.width, at.height);
  g.drawImage(frame, 0, 0, box.clientWidth, box.clientHeight);
  drawSun(g, document.getElementById('sun'));
  g.restore();

  // The name and the position fix sit at the top left, as they do on the page.
  const edge = Math.max(18, Math.min(36, w * 0.04));
  g.textBaseline = 'alphabetic';
  drawBrand(g, edge + 3, edge + 35, scale);
  drawFix(g, edge, edge + 54, map.getCenter().wrap(), year, MONO);

  // Caption: year and title at the bottom left, credits underneath.
  g.font = `400 11px ${MONO}`;
  const credits = wrap(g, creditsFor(map), w - edge * 2);
  const base = h - edge - credits.length * 16;
  const shade = g.createLinearGradient(0, base - 130, 0, h);
  shade.addColorStop(0, 'rgba(8,8,10,0)');
  shade.addColorStop(0.55, 'rgba(8,8,10,0.8)');
  shade.addColorStop(1, 'rgba(8,8,10,0.94)');
  g.fillStyle = shade;
  g.fillRect(0, base - 130, w, h);
  g.fillStyle = SOFT;
  credits.forEach((line, i) => g.fillText(line, edge, base + 16 * (i + 1)));
  g.fillStyle = LAMP;
  g.font = `400 15px ${MONO}`;
  const lines = wrap(g, title, w - edge * 2);
  lines.forEach((line, i) => g.fillText(line, edge, base - 18 - (lines.length - 1 - i) * 21));
  g.font = `400 34px "Dune Rise", ${MONO}`;
  g.fillText(formatYear(year).toLowerCase(), edge - 2, base - 18 - lines.length * 21 - 6);

  const blob = await new Promise((resolve) => out.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The browser returned an empty picture');
  return blob;
}

export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const slug = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
