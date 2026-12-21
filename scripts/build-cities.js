// Rebuilds src/data/cities.json from the GeoNames data (CC BY 4.0) in the
// `all-the-cities` npm package. Run from the project root. Only needed to refresh the list:
//   npm pack all-the-cities, extract it, then
//   node scripts/build-cities.js <extracted folder>/cities.pbf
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

// Large cities everywhere, every capital, and the biggest places of each country.
const perCountry = {};
const kept = cities
  .filter((c) => c.feature !== 'PPLX') // districts of a city
  .sort((a, b) => (b.population || 0) - (a.population || 0))
  .filter((c) => {
    perCountry[c.code] = (perCountry[c.code] || 0) + 1;
    return c.population >= 75000 || c.feature === 'PPLC' || perCountry[c.code] <= 15;
  });

const countryName = new Intl.DisplayNames(['en'], { type: 'region' });
const countries = {};
for (const { code } of kept) countries[code] = countryName.of(code);

// US states tell apart cities with the same name.
const rows = kept.map((c) => JSON.stringify([c.name, c.code, +(c.lat / 1e5).toFixed(3), +(c.lon / 1e5).toFixed(3), ...(c.code === 'US' ? [c.region] : [])]));
fs.writeFileSync(
  path.join(process.cwd(), 'src/data/cities.json'),
  `{"countries":${JSON.stringify(countries)},\n"cities":[\n${rows.join(',\n')}\n]}\n`,
);
console.log(`${cities.length} read, ${kept.length} kept, ${Object.keys(countries).length} countries`);
