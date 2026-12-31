// Where things are on the globe. Nothing here needs a browser, so the tests and the scripts use it too.
const rad = Math.PI / 180;

// In km.
export const distance = (a, b) => 6371 * Math.acos(Math.min(1, Math.sin(a.lat * rad) * Math.sin(b.lat * rad) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((a.lng - b.lng) * rad)));

export function contains(geometry, lng, lat) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  return polygons.some((rings) => {
    let inside = false;
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
    return inside;
  });
}

// Of a Polygon or MultiPolygon, in km².
export function area({ type, coordinates }) {
  const ring = (points) => Math.abs(points.reduce((sum, [x, y], i) => {
    const [a, b] = points[(i + 1) % points.length];
    return sum + (a - x) * rad * (2 + Math.sin(y * rad) + Math.sin(b * rad));
  }, 0)) * 6371 ** 2 / 2;
  return (type === 'Polygon' ? [coordinates] : coordinates).reduce((sum, [outer, ...holes]) => sum + ring(outer) - holes.reduce((h, r) => h + ring(r), 0), 0);
}
