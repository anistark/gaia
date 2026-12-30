import { feature } from 'topojson-client';
import countriesUrl from 'world-atlas/countries-50m.json?url';

let countries;

export function modernCountries() {
  countries ??= fetch(countriesUrl).then((r) => r.json()).then((t) => feature(t, t.objects.countries));
  return countries;
}

export async function countryAt(lng, lat) {
  return (await modernCountries()).features.find((f) => contains(f.geometry, lng, lat))?.properties.name ?? null;
}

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

export const REGIONS = ['Europe', 'Middle East and North Africa', 'Sub-Saharan Africa', 'South Asia', 'Central and North Asia', 'East Asia', 'Southeast Asia', 'North America', 'Central and South America', 'Oceania'];

// Rough boxes. Good enough to group a list of events.
export function regionOf(lng, lat) {
  if (lng < -30 && !(lat > 60 && lng > -30)) return lat > 25 || (lat > 23.5 && lng < -106) ? 'North America' : 'Central and South America';
  if (lat < -11 && lng > 110) return 'Oceania';
  if (lng > 141 && lat < 20) return 'Oceania';
  if (lng >= 92 && lat < 23 && !(lng > 105 && lat > 21.5)) return 'Southeast Asia';
  if (lng >= 98 && lat >= 18 && lat < 54) return 'East Asia';
  if (lng >= 78 && lat >= 28.5 && lat < 45 && lng < 98) return 'East Asia';
  if (lng >= 61 && lng < 98 && lat < 37) return 'South Asia';
  if (lng >= 46 && lat >= 37) return lng < 60 && lat > 50 ? 'Europe' : 'Central and North Asia';
  if (lat >= 36 && !(lng > 26.5 && lat < 41) && !(lng > 36 && lat < 43)) return 'Europe';
  if (lat >= 34.5 && lng > 19.5 && lng < 26.5) return 'Europe';
  if (lat >= 16) return 'Middle East and North Africa';
  if (lng > 42.5 && lat > 12) return 'Middle East and North Africa';
  return 'Sub-Saharan Africa';
}

// Before European contact, "History of the United States" says little. These articles fit the time better.
export function periodArticle(lng, lat, year) {
  const region = regionOf(lng, lat);
  if (region === 'North America' && year < 1500) {
    if (year < -8000) return 'Paleo-Indians';
    if (year < -1000) return 'Archaic period (North America)';
    if (lng > -100 && lat < 50) return year < 1000 ? 'Woodland period' : 'Mississippian culture';
    return 'Pre-Columbian era';
  }
  if (region === 'Central and South America' && year < 1500) {
    if (lat > 8 && lng < -83) return 'Mesoamerica';
    if (lng < -64 && lat < 6) return 'Andean civilizations';
    return 'Pre-Columbian era';
  }
  if (region === 'Oceania' && lng < 155 && lat < -11 && year < 1788) return 'Prehistory of Australia';
  return null;
}
