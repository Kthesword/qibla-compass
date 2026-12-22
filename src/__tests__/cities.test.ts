import data from '../data/cities.json';
import ethiopia from '../data/ethiopia-villages.json';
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

test('covers the whole world with valid, distinct places', () => {
  expect(Object.keys(data.countries).length).toBeGreaterThan(200);
  const places = [
    ...data.cities.map(([name, code, lat, lon]) => [`${name}|${code}`, lat, lon]),
    ...ethiopia.villages.map(([name, lat, lon]) => [`${name}|village`, lat, lon]),
  ] as [string, number, number][];
  expect(places.length).toBeGreaterThan(18000);
  expect(new Set(places.map((p) => p.join('|'))).size).toBe(places.length);
  expect(places.every(([name, lat, lon]) => !name.startsWith('|') && Math.abs(lat) <= 90 && Math.abs(lon) <= 180)).toBe(true);
});

describe('Ethiopia', () => {
  test.each([
    ['Hawassa', 'Hawassa'], ['awasa', 'Hawassa'], ['ሀዋሳ', 'Hawassa'],
    ['Adama', 'Adama'], ['nazret', 'Adama'], ['Nazreth', 'Adama'],
    ['debre zeyit', 'Bishoftu'], ['mekele', 'Mekelle'], ['መቀሌ', 'Mekelle'],
    ['Woldia', 'Woldia'], ['weldiya', 'Woldia'], ['dessie', 'Dessie'],
    ['ambo', 'Ambo'], ['holeta', 'Holeta'], ['jigjiga', 'Jijiga'], ['axum', 'Axum'],
    ['harar', 'Harar'], ['Finfinne', 'Addis Ababa'], ['አዲስ አበባ', 'Addis Ababa'],
    ['moyale', 'Moyale'], ['legetafo', 'Lege Tafo'], ['wolaita sodo', 'Wolaita Sodo'],
  ])('%s finds %s', (typed, name) => {
    expect(searchCities(typed)[0].name).toBe(name);
  });

  test('every place is inside Ethiopia', () => {
    const towns = data.cities.filter((c) => c[1] === 'ET').map((c) => [c[2], c[3]]);
    for (const [lat, lon] of [...towns, ...ethiopia.villages.map((v) => [v[1], v[2]])] as [number, number][]) {
      expect(lat > 3.3 && lat < 15 && lon > 32.9 && lon < 48.1).toBe(true);
    }
  });

  test('villages sharing a name can be told apart', () => {
    const same = searchCities('Robit').filter((c) => c.name === 'Robit');
    expect(same.length).toBeGreaterThan(2);
    expect(new Set(same.map((c) => c.country)).size).toBe(same.length);
  });

  test('GPS is labelled with a town, not a village', () => {
    const near = nearestCity(9.183, 38.75)!; // Sululta, a village in the data
    expect(data.cities.some((c) => c[0] === near.name)).toBe(true);
  });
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

describe('Arabic', () => {
  test.each([
    ['مكة', 'SA'], ['القاهرة', 'EG'], ['القاهره', 'EG'], ['الرياض', 'SA'], ['إسطنبول', 'TR'], ['اسطنبول', 'TR'], ['لندن', 'GB'],
  ])('%s finds a city in %s', (typed, code) => {
    expect(searchCities(typed, 'ar')[0].key.split('|')[1]).toBe(code);
  });

  test('finds places by country and names the country in Arabic', () => {
    expect(searchCities('إثيوبيا', 'ar')[0]).toMatchObject({ name: 'Addis Ababa', country: 'إثيوبيا' });
    expect(searchCities('السعودية', 'ar').length).toBeGreaterThan(10);
    expect(searchCities('Hawassa', 'ar')[0].country).toBe('سيداما، إثيوبيا');
  });
});
