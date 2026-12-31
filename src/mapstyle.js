// The look of the map. Four ideas hold it together:
// 1. States are tinted along the inside of their border, like a hand-coloured atlas, so the land stays visible.
// 2. Borders are soft where the record is poor and turn sharp in recent centuries.
// 3. Myths are always striped, in one colour for each tradition, and real states never are.
// 4. Events burn bright in their own year and cool as time moves away from them.
import { KINDS } from './data.js';
import { COLOURS, traditionOf } from './myths.js';

export const FONT = 'JetBrains Mono Variable';
// MapLibre reads weight and style from the first name only, so that one is a label and the real fonts follow.
const CAPS = ['Gaia SemiBold', FONT, 'monospace'];
const ITALIC = ['Gaia Italic', FONT, 'monospace'];

// Named after the pigments old mapmakers used.
export const PALETTE = [
  '#dba548', // ochre
  '#cb5742', // madder
  '#52ab93', // verdigris
  '#aa6798', // mulberry
  '#6190cf', // smalt
  '#cfc56c', // weld
  '#dc8f89', // rose
  '#439cab', // teal
  '#be7844', // sienna
  '#92b277', // sage
  '#b899cb', // mauve
  '#7479c4', // indigo
  '#d9d2c3', // chalk, kept for disputed land
];
const LAMP = '#f2ece0';
const INK = '#08080a';
export const LOCKED = '#ff2436'; // two traditions claim this place, and nobody has settled it

export const EMPTY = { type: 'FeatureCollection', features: [] };
export const STATE_LAYERS = ['states', 'states-wash', 'states-band', 'states-casing', 'states-line', 'disputed-line', 'groups-line', 'names'];

const pigment = ['match', ['get', 'colour'], ...PALETTE.flatMap((c, i) => [i, c]), '#cccccc'];
const shown = ['coalesce', ['feature-state', 'o'], 0];
const hovered = ['case', ['boolean', ['feature-state', 'hover'], false], 1, 0];
const picked = ['case', ['boolean', ['feature-state', 'picked'], false], 1, 0];
const isState = ['==', ['get', 'group'], 0];
const isGroup = ['==', ['get', 'group'], 1];
const isDisputed = ['==', ['get', 'disputed'], 1];
// The name of a myth, with a small second line when its year is a guess.
const mythName = ['format', ['get', 'name'], {}, ['case', ['get', 'guess'], '\nestimated', ''], { 'font-scale': 0.88 }];
// Leaving names are placed last, so they never keep a new one off the map.
const inOrder = (key) => ['+', ['*', ['get', 'leaving'], 1e12], key];
const byZoom = (...stops) => ['interpolate', ['linear'], ['zoom'], ...stops];
const byArea = (...stops) => ['interpolate', ['linear'], ['get', 'area'], ...stops];

// 1 for the Bronze Age, 0 once borders were surveyed.
const vague = ['interpolate', ['linear'], ['get', 'from'], -1500, 1, 500, 0.6, 1500, 0.22, 1850, 0];
// Width must not depend on hover or picking: that would be worked out again for every point in every frame of a fade.
const lineWidth = (base) => ['+', base, ['*', 1.5, vague]];

const dem = () => ({
  type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 12,
  tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  attribution: 'Relief: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Terrain Tiles</a>',
});

function graticule(step = 30) {
  const lines = [];
  for (let lng = -180; lng < 180; lng += step) lines.push(Array.from({ length: 81 }, (_, i) => [lng, -80 + i * 2]));
  for (let lat = -60; lat <= 60; lat += step) lines.push(Array.from({ length: 181 }, (_, i) => [-180 + i * 2, lat]));
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: lines } };
}

export const STYLE = {
  version: 8,
  projection: { type: 'globe' },
  sky: {
    'sky-color': '#0b1c3a', 'horizon-color': '#9cc7f2', 'fog-color': '#a9c6e6',
    'fog-ground-blend': 0.85, 'horizon-fog-blend': 0.6, 'sky-horizon-blend': 0.7,
    'atmosphere-blend': byZoom(0, 0.6, 5, 0.45, 8, 0),
  },
  light: { anchor: 'viewport', position: [1.5, 240, 62] },
  sources: {
    earth: {
      type: 'raster', tileSize: 256, maxzoom: 8,
      tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'],
      attribution: 'Imagery: NASA Blue Marble',
    },
    // The 2016 mosaic, because it is the one licensed CC BY.
    detail: {
      type: 'raster', tileSize: 256, minzoom: 5, maxzoom: 14,
      tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
      attribution: '<a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX (modified Copernicus Sentinel data 2016 and 2017)',
    },
    relief: dem(),
    terrain: dem(),
    grid: { type: 'geojson', data: graticule() },
    peoples: { type: 'geojson', data: EMPTY },
    states: { type: 'geojson', data: EMPTY, attribution: 'Borders: <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">Cliopatria</a>, CC BY 4.0' },
    // The same shapes, smoothed. An inset line folds over itself on a jagged coast, so the tint follows this copy.
    tints: { type: 'geojson', data: EMPTY, tolerance: 5 },
    modern: { type: 'geojson', data: EMPTY },
    names: { type: 'geojson', data: EMPTY },
    peopleNames: { type: 'geojson', data: EMPTY },
    events: { type: 'geojson', data: EMPTY },
    realms: { type: 'geojson', data: EMPTY },
    realmNames: { type: 'geojson', data: EMPTY },
    seats: { type: 'geojson', data: EMPTY },
    route: { type: 'geojson', data: EMPTY },
    myths: { type: 'geojson', data: EMPTY },
    conflicts: { type: 'geojson', data: EMPTY },
    locks: { type: 'geojson', data: EMPTY },
    spot: { type: 'geojson', data: EMPTY },
  },
  layers: [
    // The Earth is real but graded down, so the ink on top of it leads.
    { id: 'ground', type: 'background', paint: { 'background-color': '#081322' } },
    { id: 'earth', type: 'raster', source: 'earth', paint: { 'raster-saturation': -0.3, 'raster-contrast': 0.14, 'raster-brightness-max': 0.88, 'raster-brightness-min': 0.02, 'raster-fade-duration': 500 } },
    { id: 'detail', type: 'raster', source: 'detail', minzoom: 5, paint: { 'raster-opacity': byZoom(5.5, 0, 7.5, 1), 'raster-saturation': -0.25, 'raster-brightness-max': 0.86, 'raster-fade-duration': 500 } },
    {
      id: 'relief', type: 'hillshade', source: 'relief', minzoom: 3,
      paint: {
        'hillshade-exaggeration': byZoom(3, 0.15, 5, 0.5, 9, 0.38, 12, 0.2),
        'hillshade-shadow-color': '#0a0e16', 'hillshade-highlight-color': '#fff3d9', 'hillshade-accent-color': '#171b22',
      },
    },
    { id: 'grid', type: 'line', source: 'grid', maxzoom: 6, paint: { 'line-color': LAMP, 'line-width': 0.7, 'line-opacity': byZoom(3, 0.13, 6, 0) } },

    // Peoples without a state: a stipple with no outline, because nobody drew them a border.
    { id: 'peoples', type: 'fill', source: 'peoples', paint: { 'fill-color': LAMP, 'fill-antialias': false, 'fill-opacity': ['*', shown, ['+', 0.02, ['*', 0.13, hovered]]] } },
    { id: 'peoples-dots', type: 'fill', source: 'peoples', paint: { 'fill-pattern': 'stipple', 'fill-antialias': false, 'fill-opacity': ['*', 0.5, shown] } },

    // States: a faint wash, then two inset bands that are strongest at the border and die out inland.
    { id: 'states', type: 'fill', source: 'states', filter: isState, paint: { 'fill-color': pigment, 'fill-antialias': false, 'fill-opacity': ['*', shown, ['+', 0.17, ['*', 0.16, hovered], ['*', 0.18, picked]]] } },
    {
      id: 'states-wash', type: 'line', source: 'tints', filter: isState, layout: { 'line-join': 'round' },
      paint: {
        'line-color': pigment, 'line-opacity': ['*', 0.55, shown],
        'line-width': byZoom(1, 8, 3, 16, 6, 34, 9, 52), 'line-offset': byZoom(1, 1.4, 3, 2.6, 6, 6, 9, 10), 'line-blur': byZoom(1, 7, 3, 14, 6, 30, 9, 46),
      },
    },
    {
      id: 'states-band', type: 'line', source: 'tints', filter: isState, layout: { 'line-join': 'round' },
      paint: {
        'line-color': pigment, 'line-opacity': ['*', 0.8, shown],
        'line-width': byZoom(1, 3, 3, 5, 6, 9, 9, 12), 'line-offset': byZoom(1, 0.8, 3, 1.4, 6, 2.6, 9, 4), 'line-blur': byZoom(1, 1.8, 3, 3.2, 6, 6, 9, 8),
      },
    },
    { id: 'states-casing', type: 'line', source: 'states', filter: isState, layout: { 'line-join': 'round' }, paint: { 'line-color': INK, 'line-opacity': ['*', 0.45, shown], 'line-width': byZoom(1, 2.2, 8, 4), 'line-blur': 1 } },
    { id: 'states-line', type: 'line', source: 'states', filter: isState, layout: { 'line-join': 'round' }, paint: { 'line-color': LAMP, 'line-opacity': ['*', shown, ['+', 0.82, ['*', -0.3, vague], ['*', 0.3, picked]]], 'line-width': byZoom(1, lineWidth(0.6), 8, lineWidth(1.3)), 'line-blur': ['*', 2.2, vague] } },
    // Disputed land: gaps cut into the line around it, so its border never looks settled.
    { id: 'disputed-line', type: 'line', source: 'states', filter: isDisputed, paint: { 'line-color': INK, 'line-width': byZoom(1, 2, 8, 3.4), 'line-dasharray': [1.6, 1.8], 'line-opacity': shown } },
    // Empires and alliances: a string of dots around their members.
    { id: 'groups-line', type: 'line', source: 'states', filter: isGroup, layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': LAMP, 'line-width': byZoom(1, 1.8, 8, 3.2), 'line-dasharray': [0, 2.6], 'line-opacity': ['*', 0.9, shown] } },
    { id: 'modern', type: 'line', source: 'modern', layout: { visibility: 'none' }, paint: { 'line-color': '#9fd4e0', 'line-width': 0.9, 'line-opacity': 0.75, 'line-dasharray': [4, 3] } },

    {
      id: 'people-names', type: 'symbol', source: 'peopleNames',
      layout: { 'text-field': ['downcase', ['get', 'name']], 'text-font': ITALIC, 'symbol-sort-key': inOrder(0), 'text-size': byZoom(1, 9, 5, 10.5), 'text-max-width': 9, 'text-padding': 6 },
      paint: { 'text-color': '#ddd5c4', 'text-halo-color': 'rgba(8,8,10,0.7)', 'text-halo-width': 1.2, 'text-opacity': ['*', 0.8, shown] },
    },
    // Kingdoms of myth: stripes with a soft rim. The thin line only tells neighbours apart, and those lean their stripes the other way.
    { id: 'realms', type: 'fill', source: 'realms', paint: { 'fill-pattern': ['concat', 'hatch-', ['get', 't'], ['get', 'lean']], 'fill-antialias': false, 'fill-opacity': ['*', shown, ['+', 0.42, ['*', 0.2, hovered]]] } },
    { id: 'realms-rim', type: 'line', source: 'realms', paint: { 'line-color': ['get', 'colour'], 'line-opacity': ['*', 0.7, shown], 'line-width': byZoom(1, 2, 6, 9), 'line-blur': byZoom(1, 1.5, 6, 8) } },
    { id: 'realms-casing', type: 'line', source: 'realms', layout: { 'line-join': 'round' }, paint: { 'line-color': INK, 'line-opacity': ['*', 0.6, shown], 'line-width': byZoom(1, 2.4, 6, 4.5) } },
    { id: 'realms-line', type: 'line', source: 'realms', layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-opacity': shown, 'line-width': byZoom(1, 0.8, 6, 1.6) } },
    // Where a kingdom was ruled from.
    { id: 'seats', type: 'circle', source: 'seats', paint: { 'circle-color': ['get', 'colour'], 'circle-stroke-color': INK, 'circle-stroke-width': 1.5, 'circle-opacity': shown, 'circle-stroke-opacity': shown, 'circle-radius': byZoom(1, 1.5, 6, 4) } },
    // A place that two traditions claim: solid red over both, until a person settles it.
    { id: 'conflicts', type: 'fill', source: 'conflicts', paint: { 'fill-color': LOCKED, 'fill-antialias': false, 'fill-opacity': ['*', shown, ['+', 0.34, ['*', 0.14, hovered]]] } },
    { id: 'conflicts-rim', type: 'line', source: 'conflicts', paint: { 'line-color': LOCKED, 'line-opacity': shown, 'line-width': byZoom(1, 1.5, 6, 3) } },
    // A journey told by a myth. Dashed, because only the stops are known.
    { id: 'route-casing', type: 'line', source: 'route', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': INK, 'line-width': byZoom(1, 3.5, 6, 7), 'line-opacity': 0.55 } },
    { id: 'route', type: 'line', source: 'route', filter: ['==', ['geometry-type'], 'LineString'], layout: { 'line-join': 'round' }, paint: { 'line-color': ['get', 'colour'], 'line-width': byZoom(1, 1.6, 6, 3.4), 'line-dasharray': [2.2, 1.6] } },
    { id: 'stops', type: 'circle', source: 'route', filter: ['==', ['geometry-type'], 'Point'], paint: { 'circle-color': INK, 'circle-stroke-color': ['get', 'colour'], 'circle-stroke-width': 2, 'circle-radius': byZoom(1, 5, 5, 11) } },
    { id: 'stop-numbers', type: 'symbol', source: 'route', filter: ['==', ['geometry-type'], 'Point'], layout: { 'text-field': ['step', ['zoom'], '', 2.6, ['get', 'nth']], 'text-font': CAPS, 'text-size': byZoom(2.6, 10, 5, 14), 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': LAMP } },
    // The heat around a dated event.
    {
      id: 'flare', type: 'circle', source: 'events', filter: ['>', ['get', 'heat'], 0],
      paint: {
        'circle-color': ['get', 'colour'], 'circle-blur': 1, 'circle-pitch-alignment': 'map',
        'circle-opacity': ['*', ['get', 'dim'], ['^', ['get', 'heat'], 2], 0.75],
        'circle-radius': byZoom(1, ['*', ['get', 'size'], ['+', 5, ['*', 11, ['get', 'heat']]]], 6, ['*', ['get', 'size'], ['+', 10, ['*', 26, ['get', 'heat']]]]),
      },
    },
    {
      id: 'events', type: 'symbol', source: 'events',
      layout: {
        'icon-image': ['get', 'kind'], 'symbol-sort-key': ['get', 'order'], 'icon-padding': 0,
        'icon-size': byZoom(1, ['*', 0.4, ['get', 'size']], 6, ['*', 0.62, ['get', 'size']]),
        'text-field': ['step', ['zoom'], '', 5, ['get', 'name']], 'text-font': ITALIC, 'text-size': 10.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      },
      paint: { 'icon-opacity': ['get', 'ink'], 'text-opacity': ['get', 'ink'], 'text-color': LAMP, 'text-halo-color': 'rgba(8,8,10,0.85)', 'text-halo-width': 1.4 },
    },
    // Myths at the same place sit side by side, and only the first shows its name.
    {
      id: 'myths', type: 'symbol', source: 'myths',
      layout: {
        'icon-image': ['get', 'icon'], 'icon-size': byZoom(1, 0.36, 6, 0.6), 'icon-allow-overlap': true, 'icon-padding': 0, 'symbol-sort-key': ['get', 'nth'],
        'icon-offset': ['match', ['get', 'nth'], ...[[0, 0], [38, 0], [-38, 0], [0, -38], [38, -38], [-38, -38]].flatMap((o, i) => [i, ['literal', o]]), ['literal', [0, -76]]],
        'text-field': ['step', ['zoom'], '', 2.6, ['case', ['==', ['get', 'nth'], 0], mythName, '']], 'text-font': ITALIC, 'text-size': 11, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 10,
      },
      paint: { 'icon-opacity': shown, 'text-opacity': shown, 'text-color': ['get', 'colour'], 'text-halo-color': 'rgba(8,8,10,0.9)', 'text-halo-width': 1.6 },
    },
    {
      id: 'locks', type: 'symbol', source: 'locks',
      layout: {
        'icon-image': 'lock', 'icon-size': byZoom(1, 0.42, 6, 0.6), 'icon-allow-overlap': true, 'icon-padding': 0,
        'text-field': ['step', ['zoom'], '', 2.6, ['format', 'Needs review\n', {}, ['get', 'claims'], { 'text-color': LAMP }]], 'text-font': ITALIC, 'text-size': 11,
        'text-offset': [1.5, -0.6], 'text-anchor': 'top-left', 'text-justify': 'left', 'text-max-width': 20, 'text-optional': true,
      },
      paint: { 'icon-opacity': shown, 'text-opacity': shown, 'text-color': '#ff8088', 'text-halo-color': 'rgba(8,8,10,0.95)', 'text-halo-width': 1.8 },
    },
    { id: 'spot', type: 'symbol', source: 'spot', layout: { 'icon-image': 'reticle', 'icon-size': 0.5, 'icon-allow-overlap': true, 'icon-ignore-placement': true } },
    // Spaced capitals: the larger the state, the wider its name is set.
    {
      id: 'names', type: 'symbol', source: 'names',
      layout: {
        'text-field': ['format', ['case', isDisputed, ['get', 'label'], ['upcase', ['get', 'name']]], {}, ['case', isDisputed, '\ndisputed', ''], { 'font-scale': 0.88 }], 'text-font': ['case', isGroup, ['literal', ITALIC], ['literal', CAPS]],
        'symbol-sort-key': inOrder(['-', ['*', ['get', 'group'], 1e9], ['get', 'area']]),
        'text-size': byZoom(1, ['case', isGroup, 8.5, byArea(0, 8.5, 1e6, 9, 1e7, 11.5)], 6, ['case', isGroup, 10.5, byArea(0, 10, 1e6, 12, 1e7, 16)]),
        'text-letter-spacing': ['case', isGroup, 0.18, byArea(0, 0.05, 1e6, 0.14, 1e7, 0.34)],
        'text-line-height': 1.35, 'text-max-width': ['case', isGroup, 18, 9], 'text-padding': 3,
      },
      paint: { 'text-color': LAMP, 'text-halo-color': 'rgba(8,8,10,0.78)', 'text-halo-width': 1.5, 'text-halo-blur': 0.5, 'text-opacity': shown },
    },
    // Last, so it wins the room from the names of real states. Whoever ticks a myth came to see it.
    {
      id: 'realm-names', type: 'symbol', source: 'realmNames',
      layout: { 'text-field': mythName, 'text-font': ITALIC, 'symbol-sort-key': inOrder(['get', 'order']), 'text-size': byZoom(1, 9.5, 6, 12.5), 'text-letter-spacing': 0.06, 'text-max-width': 9, 'text-offset': ['case', ['get', 'drawn'], ['literal', [0, 0]], ['literal', [0, -1.1]]], 'text-anchor': ['case', ['get', 'drawn'], 'center', 'bottom'], 'text-padding': 4 },
      paint: { 'text-color': ['get', 'colour'], 'text-halo-color': 'rgba(8,8,10,0.9)', 'text-halo-width': 1.6, 'text-opacity': shown },
    },
  ],
};

// ---- Markers: solid shapes with an ink edge, no pins ----
const SHAPES = {
  battle: ['line', 'M5 5l14 14M19 5L5 19'],
  siege: ['solid', 'M4.500 20.500V5.500h3.700v2.800h2V5.500h3.600v2.800h2V5.500h3.700v15z'],
  war: ['solid', 'M5.500 21.500v-19L20 8.500 8.800 14.200v7.300z'],
  politics: ['solid', 'M12 2.500l9.500 9.500-9.500 9.500L2.500 12z'],
  disaster: ['solid', 'M14.500 1.500L4.500 13.500h5.700L8.500 22.500l11-13h-6.200z'],
  monument: ['solid', 'M5 3h14v3.500h-2.500v11H19V21H5v-3.500h2.500v-11H5z'],
  learning: ['solid', 'M11.300 7.200C8.900 5.300 6 4.700 2.500 5v13.400c3.500-.3 6.400.200 8.800 1.900zM12.700 7.200c2.400-1.900 5.300-2.500 8.800-2.200v13.400c-3.500-.3-6.400.200-8.800 1.900z'],
  person: ['ring', ''],
};

// Myths are stars: a full one for a traditional date, a hollow one for an estimate.
const STAR = 'M12 1.500l2.700 7.800 7.800 2.700-7.800 2.700L12 22.500l-2.700-7.800L1.500 12l7.800-2.700z';
// Anime gets a play mark instead of a star.
const PLAY = 'M5.500 2.500l15.500 9.500-15.500 9.500z';
export const starOf = (s) => `${s.estimated ? 'guess' : 'star'}-${s.t.id}`;
const starSvg = (c, hollow, d) => `<path d="${d}" fill="${hollow ? INK : c}" stroke="${INK}" stroke-width="4.600" stroke-linejoin="round" paint-order="stroke"/>${hollow ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.900" stroke-linejoin="round"/>` : ''}`;

const LOCK = `<circle cx="12" cy="12" r="10.500" fill="${LOCKED}" stroke="${INK}" stroke-width="1.500"/><path d="M9 11V8.800a3 3 0 0 1 6 0V11" fill="none" stroke="#fff" stroke-width="1.800"/><rect x="7.300" y="10.800" width="9.400" height="6.900" rx="1.200" fill="#fff"/><path d="M12 13.300v2" stroke="${LOCKED}" stroke-width="1.700" stroke-linecap="round"/>`;

function drawShape(kind) {
  if (kind === 'lock') return LOCK;
  const star = /^(star|guess)-(.+)$/.exec(kind);
  if (star) return starSvg(COLOURS[star[2]], star[1] === 'guess', traditionOf(star[2]).anime ? PLAY : STAR);
  const [style, d] = SHAPES[kind];
  const c = KINDS[kind].colour;
  if (style === 'line') return `<g fill="none" stroke-linecap="square"><path d="${d}" stroke="${INK}" stroke-width="6.500"/><path d="${d}" stroke="${c}" stroke-width="3.400"/></g>`;
  if (style === 'ring') return `<circle cx="12" cy="12" r="8" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="12" cy="12" r="8" fill="none" stroke="${c}" stroke-width="2"/><circle cx="12" cy="12" r="3.600" fill="${c}" stroke="${INK}" stroke-width="1"/>`;
  return `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="2.800" stroke-linejoin="round" paint-order="stroke"/>`;
}

export const iconSvg = (kind, size = 24) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-2 -2 28 28" aria-hidden="true">${drawShape(kind)}</svg>`;

const RETICLE = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64" fill="none" stroke-linecap="square"><g stroke="${INK}" stroke-width="5"><circle cx="32" cy="32" r="17"/><path d="M32 4v11M32 49v11M4 32h11M49 32h11"/></g><g stroke="${LAMP}" stroke-width="2"><circle cx="32" cy="32" r="17"/><path d="M32 4v11M32 49v11M4 32h11M49 32h11"/></g></svg>`;
const hatch = (c, back) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path ${back ? 'transform="matrix(-1 0 0 1 24 0)" ' : ''}d="M-6 6L6-6M-6 30L30-6M18 30L30 18" stroke="${c}" stroke-width="4"/></svg>`;
const STIPPLE = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="${LAMP}"><circle cx="6" cy="6" r="1.500"/><circle cx="18" cy="18" r="1.500"/></svg>`;

// Gives the name with the picture, or nothing if the browser cannot read it.
function loadSvg(name, svg, size) {
  return new Promise((resolve) => {
    const img = new Image(size, size);
    img.onload = () => resolve([[name, img]]);
    img.onerror = () => resolve([]);
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  });
}

export const loadImages = async () => (await Promise.all([
  ...Object.keys(SHAPES).map((k) => loadSvg(k, iconSvg(k, 96), 96)),
  loadSvg('reticle', RETICLE, 128),
  loadSvg('stipple', STIPPLE, 24),
  loadSvg('lock', iconSvg('lock', 96), 96),
  ...Object.entries(COLOURS).flatMap(([id, c]) => [
    loadSvg(`hatch-${id}`, hatch(c), 24), loadSvg(`hatch-${id}-back`, hatch(c, true), 24), loadSvg(`star-${id}`, iconSvg(`star-${id}`, 96), 96), loadSvg(`guess-${id}`, iconSvg(`guess-${id}`, 96), 96),
  ]),
])).flat();
