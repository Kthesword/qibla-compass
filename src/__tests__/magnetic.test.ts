import { isDisturbed, magneticFieldAt } from '../magnetic';

const yearToDate = (y: number) => new Date(Date.UTC(Math.floor(y), 0, 1) + (y % 1) * 365.25 * 86_400_000);

// Official NOAA WMM2025 test values (rows at 14 km altitude or lower).
test.each([
  [2025.0, -50, -103, 27.96, 38.43],
  [2025.5, -36, -137, 20.28, 41.28],
  [2025.5, -52, -75, 14.91, 30.89],
  [2026.5, 0, 80, -3.1, 41.33],
  [2027.5, -13, -59, -17.49, 23.22],
  [2028.0, -76, -75, 29.87, 46.78],
  [2028.5, 34, 0, 1.57, 42.47],
])('matches NOAA in %f at %f, %f', (year, lat, lon, declination, strength) => {
  const field = magneticFieldAt(lat, lon, yearToDate(year));
  expect(Math.abs(field.declination - declination)).toBeLessThan(0.1);
  expect(Math.abs(field.strength - strength)).toBeLessThan(0.4);
});

test('gives a usable answer everywhere, and after the model period ends', () => {
  for (const date of [new Date('2026-12-21'), new Date('2032-01-01')]) {
    for (let lat = -90; lat <= 90; lat += 15) {
      for (let lon = -180; lon <= 180; lon += 30) {
        const f = magneticFieldAt(lat, lon, date);
        expect(Number.isFinite(f.declination)).toBe(true);
        expect(f.strength).toBeGreaterThan(20);
        expect(f.strength).toBeLessThan(70);
      }
    }
  }
});

test('detects interference relative to the local field, with hysteresis', () => {
  expect(isDisturbed(23, 23)).toBe(false); // normal in South America
  expect(isDisturbed(60, 60)).toBe(false); // normal in Canada
  expect(isDisturbed(60, 35)).toBe(true);
  expect(isDisturbed(15, 35)).toBe(true);
  expect(isDisturbed(45.5, 35)).toBe(false);
  expect(isDisturbed(45.5, 35, true)).toBe(true);
  expect(isDisturbed(0, 35)).toBe(false); // sensor not ready
});
