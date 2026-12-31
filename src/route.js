// Links read like a place in time: #/100bc/22.00,79.00,2.2z/at/18.500,78.000
// Ticked myths and an open story follow a question mark: #/3175bc/26.00,77.00,4.4z/story?myths=indian&story=mahabharata

export function formatRoute({ year, view, picked, myths, saga }) {
  const parts = [`${Math.abs(year)}${year < 0 ? 'bc' : 'ad'}`, `${view.lat.toFixed(2)},${view.lng.toFixed(2)},${view.zoom.toFixed(1)}z`];
  if (picked?.type === 'spot') parts.push('at', `${picked.lat.toFixed(3)},${picked.lng.toFixed(3)}`);
  if (picked?.type === 'event') parts.push('event', picked.id);
  if (picked?.type === 'world') parts.push('world');
  if (picked?.type === 'myth') parts.push('myth', picked.t, picked.id);
  if (picked?.type === 'tradition') parts.push('myth', picked.t);
  if (picked?.type === 'conflict') parts.push('conflict', picked.id);
  if (picked?.type === 'saga') parts.push('story');
  const more = [myths?.size && `myths=${[...myths].join(',')}`, saga && `story=${saga}`].filter(Boolean);
  return `#/${parts.join('/')}${more.length ? `?${more.join('&')}` : ''}`;
}

const pair = (text = '') => {
  const [lat, lng] = text.split(',').map(Number);
  return text.includes(',') && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

export function parseRoute(hash) {
  const [path, more = ''] = hash.replace(/^#\/?/, '').split('?');
  const [when = '', where = '', kind, value, id] = path.split('/');
  const out = {};
  const myths = /(?:^|&)myths=([a-z,]+)(?:&|$)/.exec(more);
  const saga = /(?:^|&)story=([a-z-]+)(?:&|$)/.exec(more);
  if (saga) out.saga = saga[1];
  if (myths) out.myths = myths[1].split(',').filter(Boolean);
  const year = /^(\d{1,15})(bc|ad)$/i.exec(when);
  if (year) out.year = Number(year[1]) * (year[2].toLowerCase() === 'bc' ? -1 : 1) || 1; // may lie outside the timeline, so main.js clamps it
  const zoom = /,([\d.]+)z$/.exec(where);
  const centre = zoom && pair(where.slice(0, zoom.index));
  if (centre && Number(zoom[1]) <= 14) out.view = { lat: Math.max(-85, Math.min(85, centre.lat)), lng: centre.lng, zoom: Number(zoom[1]) };
  if (kind === 'at' && pair(value)) out.picked = { type: 'spot', ...pair(value) };
  if (kind === 'event' && /^Q\d+$/.test(value ?? '')) out.picked = { type: 'event', id: value };
  if (kind === 'myth' && value) out.picked = id ? { type: 'myth', t: value, id } : { type: 'tradition', t: value };
  if (kind === 'conflict' && value) out.picked = { type: 'conflict', id: value };
  if (kind === 'story' && saga) out.picked = { type: 'saga' };
  if (kind === 'world') out.picked = { type: 'world' };
  return out;
}
