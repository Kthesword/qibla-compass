import data from './data/cities.json';
import ethiopia from './data/ethiopia-villages.json';
import { isPlace } from './position';
import { distanceKm } from './qibla';
import { loadJson, saveJson } from './storage';

export type City = { name: string; country: string; latitude: number; longitude: number };

type Entry = City & {
  key: string;
  /** The name and its other spellings, as search keys; the name is first. */
  names: string[];
  countryKey: string;
  /** Small places only: villages share names, so the nearest town is shown too. */
  village?: boolean;
};

const FILE = 'chosen-city.json';

/** Lower case with no accents or punctuation, so "sao paulo" finds "São Paulo". */
export function searchKey(text: string): string {
  if (/^[A-Za-z ]+$/.test(text)) return text.toLowerCase().trim(); // most names, and much faster
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’ʼ‘ʻ`]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function entry(name: string, country: string, countryName: string, lat: number, lon: number, spellings?: string): Entry {
  return {
    key: `${name}|${country}|${lat}|${lon}`,
    name, country, latitude: lat, longitude: lon,
    names: [searchKey(name), ...(spellings ? spellings.split('|') : [])],
    countryKey: searchKey(countryName),
  };
}

let cityEntries: Entry[] | null = null;
let villageEntries: Entry[] | null = null;

/** Cities of the world and towns of Ethiopia, most populous first. Built on first use. */
function cities(): Entry[] {
  const { countries, cities: rows } = data as unknown as {
    countries: Record<string, string>;
    cities: [name: string, code: string, lat: number, lon: number, region?: string, spellings?: string][];
  };
  return (cityEntries ??= rows.map(([name, code, lat, lon, region, spellings]) => {
    const countryName = countries[code] ?? code;
    return entry(name, region && region !== name ? `${region}, ${countryName}` : countryName, countryName, lat, lon, spellings);
  }));
}

/** Smaller places of Ethiopia. Built only when searching. */
function villages(): Entry[] {
  const { regions, villages: rows } = ethiopia as unknown as {
    regions: string[];
    villages: [name: string, lat: number, lon: number, region: number, spellings?: string][];
  };
  return (villageEntries ??= rows.map(([name, lat, lon, region, spellings]) => ({
    ...entry(name, regions[region] ? `${regions[region]}, Ethiopia` : 'Ethiopia', 'Ethiopia', lat, lon, spellings),
    village: true,
  })));
}

/** Best match first: 0 exact name, 1 name starts with it, 2 a later word or the country, -1 none. */
function rank(c: Entry, q: string): number {
  let best = -1;
  for (const name of c.names) {
    if (name === q) return 0;
    if (name.startsWith(q)) best = 1;
    else if (best < 0 && name.includes(` ${q}`)) best = 2;
  }
  if (best < 0 && (c.countryKey.startsWith(q) || (q.includes(' ') && `${c.names[0]} ${c.countryKey}`.startsWith(q)))) best = 2;
  return best;
}

/** Places matching what was typed. Exact names come first, and towns before villages. */
export function searchCities(query: string, limit = 80): Entry[] {
  const q = searchKey(query);
  if (!q) return [];
  const found: Entry[][] = [[], [], [], [], [], []];
  for (const c of cities()) {
    const r = rank(c, q);
    if (r >= 0) found[r * 2].push(c);
  }
  for (const c of villages()) {
    const r = rank(c, q);
    if (r >= 0) found[r * 2 + 1].push(c);
  }
  const results = found.flat().slice(0, limit);
  const label = (c: Entry) => `${c.name}|${c.country}`;
  const times = new Map<string, number>();
  for (const c of results) times.set(label(c), (times.get(label(c)) ?? 0) + 1);
  // Say which one it is when it is a small place or shares its name.
  return results.map((c) => {
    if (!c.village && times.get(label(c)) === 1) return c;
    // Comparing only with the same country's towns keeps typing fast.
    const town = nearest(townsOf(c.countryKey).filter((t) => t.name !== c.name), c.latitude, c.longitude, 60);
    return town ? { ...c, country: `Near ${town.name}, ${c.country}` } : c;
  });
}

const towns = new Map<string, Entry[]>();
function townsOf(countryKey: string): Entry[] {
  let list = towns.get(countryKey);
  if (!list) towns.set(countryKey, (list = cities().filter((c) => c.countryKey === countryKey)));
  return list;
}

/** The closest city or town, or null when none is within `maxKm`. */
export function nearestCity(latitude: number, longitude: number, maxKm = 60): City | null {
  return nearest(cities(), latitude, longitude, maxKm);
}

function nearest(places: City[], latitude: number, longitude: number, maxKm: number): City | null {
  let best: City | null = null;
  let bestKm = maxKm;
  for (const c of places) {
    if (Math.abs(c.latitude - latitude) > 1) continue; // 1° is over 110 km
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
