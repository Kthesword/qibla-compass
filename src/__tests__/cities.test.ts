import data from '../data/cities.json';
import { nearestCity, parseCity, searchCities, searchKey } from '../cities';

test('finds cities without accents, by country, and by start of name first', () => {
  expect(searchCities('sao paulo')[0]).toMatchObject({ name: 'São Paulo', country: 'Brazil' });
  expect(searchCities('ADDIS')[0]).toMatchObject({ name: 'Addis Ababa', country: 'Ethiopia' });
  expect(searchCities('ethiopia').length).toBeGreaterThan(10);
  expect(searchCities('york')[0].name).toMatch(/^York/);
  expect(searchCities('london united')[0]).toMatchObject({ name: 'London', country: 'United Kingdom' });
  expect(searchCities('zzzzzz')).toEqual([]);
  expect(searchKey("N'Djamena")).toBe('ndjamena');
});

test('covers the whole world with valid places', () => {
  expect(Object.keys(data.countries).length).toBeGreaterThan(200);
  const all = searchCities('', Infinity);
  expect(new Set(all.map((c) => c.key)).size).toBe(all.length);
  expect(all.every((c) => c.name && Math.abs(c.latitude) <= 90 && Math.abs(c.longitude) <= 180)).toBe(true);
});

test('names the nearest city, but not one far away', () => {
  expect(nearestCity(9.02, 38.75)?.name).toBe('Addis Ababa');
  expect(nearestCity(0, -30)).toBeNull(); // middle of the Atlantic
});

test('reads back a chosen city and rejects damaged data', () => {
  const city = { name: 'Paris', country: 'France', latitude: 48.85, longitude: 2.35 };
  expect(parseCity(JSON.stringify(city))).toEqual(city);
  for (const bad of ['', 'null', '{"name":"X","country":"Y","latitude":95,"longitude":0}', '{"latitude":1,"longitude":1}']) {
    expect(parseCity(bad)).toBeNull();
  }
});
