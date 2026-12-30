// The timeline pin: a monolith on the horizon with the sun rising behind it.
// The sun and its light sit under the event marks so they stay readable. The slab stands in front of them.
// The sun trails the slab a little, and the shadow swings the other way.
const NS = 'http://www.w3.org/2000/svg';
const LAG = 20; // the furthest the sun falls behind, in px
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const draw = (cls, inner) => {
  const node = document.createElementNS(NS, 'svg');
  node.setAttribute('class', cls);
  node.setAttribute('viewBox', '-130 -60 260 90'); // 0,0 is the foot of the slab
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = inner; // only the fixed drawings below
  return node;
};

const LIGHT = `
  <defs>
    <clipPath id="pin-sky"><rect x="-130" y="-60" width="260" height="60"/></clipPath>
    <radialGradient id="pin-sun" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="30">
      <stop offset="0" stop-color="#e8562a" stop-opacity="0.1"/><stop offset="0.62" stop-color="#e8562a" stop-opacity="0.2"/>
      <stop offset="0.88" stop-color="#e8562a" stop-opacity="0.85"/><stop offset="0.96" stop-color="#ffc08a"/><stop offset="1" stop-color="#ffd9b0"/>
    </radialGradient>
    <radialGradient id="pin-air" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="62">
      <stop offset="0.45" stop-color="#e8562a" stop-opacity="0.42"/><stop offset="1" stop-color="#e8562a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pin-sand" gradientTransform="scale(1 0.22)" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="120">
      <stop offset="0" stop-color="#e8562a" stop-opacity="0.5"/><stop offset="1" stop-color="#e8562a" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="pin-line"><stop offset="0" stop-color="#e8562a" stop-opacity="0"/><stop offset="0.5" stop-color="#ffb27a"/><stop offset="1" stop-color="#e8562a" stop-opacity="0"/></linearGradient>
  </defs>
  <g clip-path="url(#pin-sky)"><g class="sun"><circle r="62" fill="url(#pin-air)"/><circle r="30" fill="url(#pin-sun)"/></g></g>
  <g class="sun"><rect x="-125" y="0" width="250" height="28" fill="url(#pin-sand)"/><rect x="-125" y="-0.5" width="250" height="1.5" fill="url(#pin-line)"/></g>
  <path class="shadow" fill="#08080a" fill-opacity="0.8"/>`;

const SLAB = `
  <defs>
    <linearGradient id="pin-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2ece0" stop-opacity="0.85"/><stop offset="0.5" stop-color="#ffb27a" stop-opacity="0.6"/><stop offset="1" stop-color="#e8562a"/></linearGradient>
    <linearGradient id="pin-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4540"/><stop offset="1" stop-color="#7a3018"/></linearGradient>
  </defs>
  <path class="slab" d="M-4 -47.500L3 -52L6.500 0H-6.500Z" fill="#060608" stroke="url(#pin-edge)" stroke-width="1" stroke-linejoin="round"/>
  <path d="M3 -52L6.500 0H3.800L1.400 -51Z" fill="url(#pin-face)"/>
  <path class="slit" d="M-1.200 -36L-1.600 -13" stroke="#ff7a45" stroke-width="1.600" stroke-linecap="round"/>`;

export function createPin(track, marks) {
  const light = draw('pin light', LIGHT);
  const slab = draw('pin', SLAB);
  track.insertBefore(light, marks);
  marks.after(slab);
  const suns = light.querySelectorAll('.sun');
  const shadow = light.querySelector('.shadow');
  let x = null;
  let sun = 0;
  let frame = null;

  const cast = () => {
    const off = sun - x;
    suns.forEach((s) => s.setAttribute('transform', `translate(${off.toFixed(2)} 0)`));
    const tip = 12 - off * 2.2;
    shadow.setAttribute('d', `M-6.500 0.500H6.500L${(tip + 10).toFixed(1)} 28H${(tip - 10).toFixed(1)}Z`);
  };
  const follow = () => {
    sun += (x - sun) * 0.14;
    const still = Math.abs(x - sun) < 0.1;
    if (still) sun = x;
    cast();
    frame = still ? null : requestAnimationFrame(follow);
  };

  return (to) => {
    if (x === null || calm.matches) sun = to;
    x = to;
    sun = Math.max(x - LAG, Math.min(x + LAG, sun));
    light.style.transform = slab.style.transform = `translateX(${x}px)`;
    cast();
    if (sun !== x) frame ??= requestAnimationFrame(follow);
  };
}
