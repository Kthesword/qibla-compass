import data from './data/cities.json';
import ethiopia from './data/ethiopia-villages.json';
import { isPlace } from './position';
import { distanceKm } from './qibla';
import { loadJson, saveJson } from './storage';
import { STRINGS, type Language } from './strings';

export type City = { name: string; country: string; latitude: number; longitude: number };

type Entry = {
  key: string;
  name: string;
  code: string;
  region: string;
  latitude: number;
  longitude: number;
  /** The name and its other spellings, as search keys; the name is first. */
  names: string[];
  /** Small places only: villages share names, so the nearest town is shown too. */
  village?: boolean;
};

const FILE = 'chosen-city.json';

const REGIONS_AR: Record<string, string> = {
  'Addis Ababa': 'أديس أبابا', Afar: 'عفر', Amhara: 'أمهرة', 'Benishangul-Gumuz': 'بني شنقول-جوموز', 'Dire Dawa': 'ديري داوا',
  Gambela: 'جامبيلا', Harari: 'هرر', Oromia: 'أوروميا', Somali: 'الصومالي', Tigray: 'تيغراي', 'Central Ethiopia': 'وسط إثيوبيا',
  'South Ethiopia': 'جنوب إثيوبيا', Sidama: 'سيداما', 'South West Ethiopia': 'جنوب غرب إثيوبيا',
};

/**
 * Lower case with no accents or punctuation, so "sao paulo" finds "São Paulo".
 * Arabic letters that people type interchangeably (أ ا, ة ه, ى ي) are made the same.
 * scripts/build-cities.js does the same to the Arabic spellings it stores.
 */
export function searchKey(text: string): string {
  if (/^[A-Za-z ]+$/.test(text)) return text.toLowerCase().trim(); // most names, and much faster
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670'’ʼ‘ʻ`]/g, '')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function entry(name: string, code: string, region: string, lat: number, lon: number, spellings?: string): Entry {
  return {
    key: `${name}|${code}|${lat}|${lon}`,
    name, code, region: region === name ? '' : region, latitude: lat, longitude: lon,
    names: [searchKey(name), ...(spellings ? spellings.split('|') : [])],
  };
}

const { countries, countriesAr, cities: cityRows } = data as unknown as {
  countries: Record<string, string>;
  countriesAr: Record<string, string>;
  cities: [name: string, code: string, lat: number, lon: number, region?: string, spellings?: string][];
};

let cityEntries: Entry[] | null = null;
let villageEntries: Entry[] | null = null;

/** Cities of the world and towns of Ethiopia, most populous first. Built on first use. */
function cities(): Entry[] {
  return (cityEntries ??= cityRows.map(([name, code, lat, lon, region = '', spellings]) =>
    entry(name, code, region, lat, lon, spellings)));
}

/** Smaller places of Ethiopia. Built only when searching. */
function villages(): Entry[] {
  const { regions, villages: rows } = ethiopia as unknown as {
    regions: string[];
    villages: [name: string, lat: number, lon: number, region: number, spellings?: string][];
  };
  return (villageEntries ??= rows.map(([name, lat, lon, region, spellings]) => ({
    ...entry(name, 'ET', regions[region] ?? '', lat, lon, spellings),
    village: true,
  })));
}

let countryKeys: Map<string, string[]> | null = null;
/** English and Arabic search keys of a country. */
function keysOfCountry(code: string): string[] {
  countryKeys ??= new Map(Object.keys(countries).map((c) => [c, [searchKey(countries[c]), searchKey(countriesAr[c])]]));
  return countryKeys.get(code) ?? [];
}

/** Best match first: 0 exact name, 1 name starts with it, 2 a later word or the country, -1 none. */
function rank(c: Entry, q: string, inCountry: Set<string>): number {
  let best = -1;
  for (const name of c.names) {
    if (name === q) return 0;
    if (name.startsWith(q)) best = 1;
    else if (best < 0 && name.includes(` ${q}`)) best = 2;
  }
  if (best >= 0) return best;
  if (inCountry.has(c.code)) return 2;
  if (!q.includes(' ')) return -1;
  const both = c.names.some((name) => q.startsWith(`${name} `) && keysOfCountry(c.code).some((k) => `${name} ${k}`.startsWith(q)));
  return both ? 2 : -1;
}

/** Places matching what was typed. Exact names come first, and towns before villages. */
export function searchCities(query: string, language: Language = 'en', limit = 80): (City & { key: string })[] {
  const q = searchKey(query);
  if (!q) return [];
  const inCountry = new Set(
    Object.keys(countries).filter((code) => keysOfCountry(code).some((k) => k.startsWith(q) || k.includes(` ${q}`))),
  );
  const found: Entry[][] = [[], [], [], [], [], []];
  for (const c of cities()) {
    const r = rank(c, q, inCountry);
    if (r >= 0) found[r * 2].push(c);
  }
  for (const c of villages()) {
    const r = rank(c, q, inCountry);
    if (r >= 0) found[r * 2 + 1].push(c);
  }
  const results = found.flat().slice(0, limit);
  const label = (c: Entry) => `${c.name}|${c.region}|${c.code}`;
  const times = new Map<string, number>();
  for (const c of results) times.set(label(c), (times.get(label(c)) ?? 0) + 1);
  // Say which one it is when it is a small place or shares its name.
  const t = STRINGS[language];
  return results.map((c) => {
    const where = [
      language === 'ar' ? (REGIONS_AR[c.region] ?? c.region) : c.region,
      (language === 'ar' ? countriesAr : countries)[c.code] ?? c.code,
    ];
    if (c.village || times.get(label(c))! > 1) {
      // Comparing only with the same country's towns keeps typing fast.
      const town = nearest(townsOf(c.code).filter((o) => o.name !== c.name), c.latitude, c.longitude, 60);
      if (town) where.unshift(t.near(town.name));
    }
    const { key, name, latitude, longitude } = c;
    return { key, name, country: where.filter(Boolean).join(t.comma), latitude, longitude };
  });
}

const towns = new Map<string, Entry[]>();
function townsOf(code: string): Entry[] {
  let list = towns.get(code);
  if (!list) towns.set(code, (list = cities().filter((c) => c.code === code)));
  return list;
}

/** The closest city or town, or null when none is within `maxKm`. */
export function nearestCity(latitude: number, longitude: number, maxKm = 60): { name: string } | null {
  return nearest(cities(), latitude, longitude, maxKm);
}

function nearest(places: Entry[], latitude: number, longitude: number, maxKm: number): Entry | null {
  let best: Entry | null = null;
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
