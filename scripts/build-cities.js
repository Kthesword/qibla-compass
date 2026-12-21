// Rebuilds the place lists in src/data from GeoNames data (CC BY 4.0).
// Only needed to refresh them. Run from the project root:
//   1. World: npm pack all-the-cities, extract it
//   2. Ethiopia: extract https://download.geonames.org/export/dump/ET.zip
//   3. node scripts/build-cities.js <world folder>/cities.pbf <ethiopia folder>/ET.txt
const fs = require('fs');
const path = require('path');

const buf = fs.readFileSync(process.argv[2]);
let pos = 0;
const varint = () => {
  let result = 0;
  let scale = 1;
  let byte;
  do {
    byte = buf[pos++];
    result += (byte & 0x7f) * scale;
    scale *= 128;
  } while (byte & 0x80);
  return result;
};
const signed = () => {
  const n = varint();
  return n % 2 ? -(n + 1) / 2 : n / 2;
};

const cities = [];
let lat = 0;
let lon = 0;
while (pos < buf.length) {
  const end = varint() + pos;
  const city = {};
  while (pos < end) {
    const tag = varint();
    const field = tag >> 3;
    if ((tag & 7) === 2) {
      const length = varint();
      const text = buf.toString('utf8', pos, pos + length);
      pos += length;
      if (field === 2) city.name = text;
      else if (field === 3) city.code = text;
      else if (field === 7) city.feature = text;
      else if (field === 8) city.region = text;
    } else if (field === 9) city.population = varint();
    else if (field === 10) city.lon = lon += signed();
    else if (field === 11) city.lat = lat += signed();
    else varint();
  }
  cities.push(city);
}

// --- Ethiopia: all the towns and villages GeoNames lists ---
const REGIONS = {
  44: 'Addis Ababa', 45: 'Afar', 46: 'Amhara', 47: 'Benishangul-Gumuz', 48: 'Dire Dawa', 49: 'Gambela',
  50: 'Harari', 51: 'Oromia', 52: 'Somali', 53: 'Tigray', 55: 'Central Ethiopia', 56: 'South Ethiopia',
  SI: 'Sidama', SW: 'South West Ethiopia',
};
// Everyday names of towns that GeoNames lists under an older name or spelling.
// The GeoNames name stays searchable.
const USUAL_NAMES = {
  Aksum: 'Axum', Alemaya: 'Haramaya', 'Asbe Teferi': 'Chiro (Asbe Teferi)', Asela: 'Asella', Awasa: 'Hawassa',
  Dangila: 'Dangla', 'Debre Birhan': 'Debre Berhan', 'Degeh Bur': 'Degehabur', Dila: 'Dilla',
  'Felege Neway': 'Sawla', Genet: 'Holeta', Gonder: 'Gondar', 'Hagere Hiywet': 'Ambo', 'Hagere Maryam': 'Bule Hora',
  Hosaina: 'Hosaena', 'Inda Silase': 'Shire (Inda Silase)', 'Kebri Dahar': 'Kebri Dehar', Kolito: 'Halaba Kulito',
  Lobuni: 'Omorate', Mekele: 'Mekelle', Metemma: 'Metema', Nazret: 'Adama', Negele: 'Negele Borana',
  Samara: 'Semera', Shashamane: 'Shashemene', Sifra: 'Chifra', Sodo: 'Wolaita Sodo', 'Tarcha Sodo': 'Tarcha',
  Waliso: 'Woliso', Weldiya: 'Woldia', Welkite: 'Wolkite', Wikro: 'Wukro', Ziway: 'Batu (Ziway)',
};
const MORE_SPELLINGS = {
  Adama: ['አዳማ'], Konso: ['karat'], 'Lege Tafo': ['legetafo'], 'Negele Borana': ['negele borena'], 'Halaba Kulito': ['alaba'],
};
// Border towns that the GeoNames file has no populated place for.
const ADDED = [
  { name: 'Moyale', lat: 3.527, lon: 39.056, region: 'Oromia', aliases: 'ሞያሌ' },
  { name: 'Togochale', lat: 9.6, lon: 43.335, region: 'Somali', aliases: 'tog wajale|wajale|wajaale|tug wajale' },
].map((c) => ({ ...c, code: 'ET', lat: c.lat * 1e5, lon: c.lon * 1e5, feature: 'PPL', population: 20000 }));
const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f'’‘ʼʻ`]/g, '').replace(/\s+/g, ' ').trim();
const key = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const unknownRegions = {};
const ethiopia = fs
  .readFileSync(process.argv[3], 'utf8')
  .split('\n')
  .map((line) => line.split('\t'))
  // Leaves out neighbourhoods (PPLX) and abandoned places (PPLQ).
  .filter((f) => f[6] === 'P' && !['PPLX', 'PPLQ'].includes(f[7]))
  .map((f) => {
    const original = plain(f[1]);
    const name = (f[14] > 0 && USUAL_NAMES[original]) || original;
    // Spellings people may type: Latin ones written as names, and Amharic.
    const aliases = new Set(MORE_SPELLINGS[name]);
    for (const a of [f[1], ...f[3].split(',')]) {
      if (/^[A-ZÀ-ÖØ-Þ\u0100-\u017F][\p{Script=Latin}\p{M} '’‘ʼʻ`-]+$/u.test(a) && !/^[A-Z]{3}$/.test(a)) aliases.add(key(a));
      else if (/^[\u1200-\u137F ]+$/.test(a)) aliases.add(a.trim());
    }
    aliases.delete(key(name));
    if (!REGIONS[f[10]]) unknownRegions[f[10]] = (unknownRegions[f[10]] || 0) + 1;
    return {
      name, code: 'ET', lat: f[4] * 1e5, lon: f[5] * 1e5, feature: f[7], population: +f[14],
      region: REGIONS[f[10]] || '', aliases: [...aliases].join('|'),
    };
  })
  // GeoNames has a few entries with wrong coordinates, outside the country.
  .filter((c) => c.name && c.lat > 3.3e5 && c.lat < 15e5 && c.lon > 32.9e5 && c.lon < 48.1e5);

/** The same place entered twice: same name within about 3 km. */
const seen = {};
const places = [...ethiopia, ...ADDED]
  .sort((a, b) => b.population - a.population || a.name.localeCompare(b.name))
  .filter((c) => {
    const same = (seen[key(c.name)] ||= []);
    if (same.some((o) => Math.hypot(o.lat - c.lat, o.lon - c.lon) < 3000)) return false;
    same.push(c);
    return true;
  });
const towns = places.filter((c) => c.feature === 'PPLC' || c.feature === 'PPLA' || c.population > 0);
const villages = places.filter((c) => !towns.includes(c));

// Large cities everywhere, every capital, and the biggest places of each country.
const perCountry = {};
const kept = [...cities.filter((c) => c.code !== 'ET'), ...towns]
  .filter((c) => c.feature !== 'PPLX') // districts of a city
  .sort((a, b) => (b.population || 0) - (a.population || 0))
  .filter((c) => {
    perCountry[c.code] = (perCountry[c.code] || 0) + 1;
    return c.code === 'ET' || c.population >= 75000 || c.feature === 'PPLC' || perCountry[c.code] <= 15;
  });

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = {};
for (const { code } of kept) countries[code] = countryName.of(code);

const degrees = (n) => +(n / 1e5).toFixed(3);
// Regions tell apart cities with the same name.
const extra = (c) => (c.code === 'US' ? [c.region] : c.code === 'ET' ? [c.region, c.aliases] : []);
const rows = kept.map((c) => JSON.stringify([c.name, c.code, degrees(c.lat), degrees(c.lon), ...extra(c)]));
fs.writeFileSync(
  path.join(process.cwd(), 'src/data/cities.json'),
  `{"countries":${JSON.stringify(countries)},\n"cities":[\n${rows.join(',\n')}\n]}\n`,
);
console.log(`${cities.length} read, ${kept.length} kept, ${Object.keys(countries).length} countries`);

const regions = Object.values(REGIONS);
const villageRows = villages.map((c) =>
  JSON.stringify([c.name, degrees(c.lat), degrees(c.lon), regions.indexOf(c.region), ...(c.aliases ? [c.aliases] : [])]),
);
fs.writeFileSync(
  path.join(process.cwd(), 'src/data/ethiopia-villages.json'),
  `{"regions":${JSON.stringify(regions)},\n"villages":[\n${villageRows.join(',\n')}\n]}\n`,
);
console.log(`Ethiopia: ${towns.length} towns, ${villages.length} villages; unknown regions`, unknownRegions);
