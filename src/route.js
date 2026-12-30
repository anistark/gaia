// Links read like a place in time: #/100bc/22.00,79.00,2.2z/at/18.500,78.000
import { clampYear } from './time.js';

export function formatRoute({ year, view, picked }) {
  const parts = [`${Math.abs(year)}${year < 0 ? 'bc' : 'ad'}`, `${view.lat.toFixed(2)},${view.lng.toFixed(2)},${view.zoom.toFixed(1)}z`];
  if (picked?.type === 'spot') parts.push('at', `${picked.lat.toFixed(3)},${picked.lng.toFixed(3)}`);
  if (picked?.type === 'event') parts.push('event', picked.id);
  if (picked?.type === 'world') parts.push('world');
  return `#/${parts.join('/')}`;
}

const pair = (text = '') => {
  const [lat, lng] = text.split(',').map(Number);
  return text.includes(',') && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

export function parseRoute(hash) {
  const [when = '', where = '', kind, value] = hash.replace(/^#\/?/, '').split('/');
  const out = {};
  const year = /^(\d{1,5})(bc|ad)$/i.exec(when);
  if (year) out.year = clampYear(Number(year[1]) * (year[2].toLowerCase() === 'bc' ? -1 : 1));
  const zoom = /,([\d.]+)z$/.exec(where);
  const centre = zoom && pair(where.slice(0, zoom.index));
  if (centre && Number(zoom[1]) <= 14) out.view = { lat: Math.max(-85, Math.min(85, centre.lat)), lng: centre.lng, zoom: Number(zoom[1]) };
  if (kind === 'at' && pair(value)) out.picked = { type: 'spot', ...pair(value) };
  if (kind === 'event' && /^Q\d+$/.test(value ?? '')) out.picked = { type: 'event', id: value };
  if (kind === 'world') out.picked = { type: 'world' };
  return out;
}
