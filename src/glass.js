// Liquid glass: the rim of a card bends what lies behind it, the way a thick pane does.
// Only Chromium can run an SVG filter on the backdrop. Elsewhere the card keeps the plain frosted look from the CSS.
export const canBend = Boolean(navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium'));
const NS = 'http://www.w3.org/2000/svg';
const RIM = 30; // how far in from the edge the bending reaches, in px. Less on small parts.
const PULL = 70; // the strongest shift, in px

const svg = (name, attrs, ...kids) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...kids);
  return node;
};

// Red holds the sideways shift and green the vertical one. 128 means no shift.
function lensMap(w, h, radius) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const rim = Math.min(RIM, w / 3, h / 3);
  const g = canvas.getContext('2d');
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Distance to the edge of a rounded box, and the direction that edge faces.
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - radius);
      const qy = Math.abs(py) - (h / 2 - radius);
      const corner = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = radius - corner - Math.min(Math.max(qx, qy), 0);
      const bend = Math.max(0, 1 - depth / rim) ** 2.4;
      let nx = 0;
      let ny = 0;
      if (corner > 0) {
        nx = Math.max(qx, 0) / corner;
        ny = Math.max(qy, 0) / corner;
      } else if (qx > qy) nx = 1;
      else ny = 1;
      const i = (y * w + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      img.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

let count = 0;
export function liquidGlass(node) {
  if (!canBend) return;
  const id = `lens-${++count}`;
  const map = svg('feImage', { x: 0, y: 0, result: 'map', preserveAspectRatio: 'none' });
  const shift = svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G' });
  const filter = svg('filter', { id, x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' },
    map, shift);
  document.body.append(svg('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }, filter));
  let size = '';
  const fit = () => {
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    if (!w || !h) return;
    if (size === `${w}x${h}`) return void node.style.setProperty('--lens', `url(#${id})`);
    size = `${w}x${h}`;
    for (const part of [map, filter]) {
      part.setAttribute('width', w);
      part.setAttribute('height', h);
    }
    map.setAttribute('href', lensMap(w, h, Math.min(w / 2, h / 2, Math.max(1, parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0))));
    shift.setAttribute('scale', Math.min(PULL, w, h));
    node.style.setProperty('--lens', `url(#${id})`);
  };
  let timer;
  new ResizeObserver(() => {
    clearTimeout(timer);
    // A lens cut for the old size would leave part of the pane clear, so it is off while the size changes.
    if (size && node.offsetWidth && size !== `${node.offsetWidth}x${node.offsetHeight}`) node.style.removeProperty('--lens');
    timer = setTimeout(fit, size ? 120 : 0);
  }).observe(node);
}
