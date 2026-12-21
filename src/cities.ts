import data from './data/cities.json';
import { isPlace } from './position';
import { distanceKm } from './qibla';
import { loadJson, saveJson } from './storage';

export type City = { name: string; country: string; latitude: number; longitude: number };

type Entry = City & { key: string; nameKey: string; countryKey: string };

const FILE = 'chosen-city.json';

/** Lower case with no accents or punctuation, so "sao paulo" finds "São Paulo". */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’ʼ‘`]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

let entries: Entry[] | null = null;

/** Every bundled city, most populous first. Built on first use. */
function all(): Entry[] {
  const { countries, cities } = data as unknown as {
    countries: Record<string, string>;
    cities: [name: string, country: string, latitude: number, longitude: number, region?: string][];
  };
  return (entries ??= cities.map(([name, code, latitude, longitude, region]) => {
    const countryName = countries[code] ?? code;
    const country = region ? `${region}, ${countryName}` : countryName;
    return {
      key: `${name}|${code}|${latitude}|${longitude}`,
      name, country, latitude, longitude,
      nameKey: searchKey(name),
      countryKey: searchKey(countryName),
    };
  }));
}

/** Cities matching what was typed: names that start with it first, then the rest. */
export function searchCities(query: string, limit = 60): Entry[] {
  const q = searchKey(query);
  if (!q) return all().slice(0, limit);
  const starts: Entry[] = [];
  const others: Entry[] = [];
  for (const c of all()) {
    if (c.nameKey.startsWith(q)) starts.push(c);
    else if (c.nameKey.includes(` ${q}`) || c.countryKey.startsWith(q) || `${c.nameKey} ${c.countryKey}`.startsWith(q)) {
      others.push(c);
    }
  }
  return [...starts, ...others].slice(0, limit);
}

/** The closest bundled city, or null when none is within `maxKm`. */
export function nearestCity(latitude: number, longitude: number, maxKm = 60): City | null {
  let best: City | null = null;
  let bestKm = maxKm;
  for (const c of all()) {
    if (Math.abs(c.latitude - latitude) > 1) continue; // over 110 km away
    const km = distanceKm(latitude, longitude, c.latitude, c.longitude);
    if (km <= bestKm) [best, bestKm] = [c, km];
  }
  return best;
}

export function parseCity(text: string): City | null {
  try {
    const c = JSON.parse(text);
    if (!isPlace(c) || typeof (c as City).name !== 'string' || typeof (c as City).country !== 'string') return null;
    const { name, country, latitude, longitude } = c as City;
    return { name, country, latitude, longitude };
  } catch {
    return null;
  }
}

export const loadCity = () => loadJson(FILE, parseCity);
export const saveCity = (city: City | null) => saveJson(FILE, city);
