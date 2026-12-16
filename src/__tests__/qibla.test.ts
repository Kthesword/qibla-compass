import {
  angleDifference,
  distanceToKaabaKm,
  isAligned,
  KAABA,
  normalizeDegrees,
  qiblaBearing,
  qiblaRelativeAngle,
} from '../qibla';

// Published Qibla bearings (degrees from true north).
const CITIES: [string, number, number, number][] = [
  ['New York', 40.7128, -74.006, 58.5],
  ['London', 51.5074, -0.1278, 119.0],
  ['Cairo', 30.0444, 31.2357, 136.1],
  ['Jakarta', -6.2088, 106.8456, 295.2],
  ['Sydney', -33.8688, 151.2093, 277.5],
  ['Tokyo', 35.6762, 139.6503, 293.0],
];

describe('qiblaBearing', () => {
  test.each(CITIES)('%s', (_name, lat, lon, expected) => {
    expect(Math.abs(angleDifference(qiblaBearing(lat, lon), expected))).toBeLessThan(0.5);
  });

  test('cardinal sanity: due north / south of the Kaaba', () => {
    expect(qiblaBearing(10, KAABA.longitude)).toBeCloseTo(0, 6);
    expect(qiblaBearing(40, KAABA.longitude)).toBeCloseTo(180, 6);
  });

  test('always within [0, 360)', () => {
    for (let lat = -80; lat <= 80; lat += 20) {
      for (let lon = -180; lon <= 180; lon += 30) {
        const b = qiblaBearing(lat, lon);
        expect(b).toBeGreaterThanOrEqual(0);
        expect(b).toBeLessThan(360);
      }
    }
  });
});

describe('distanceToKaabaKm', () => {
  test('London ≈ 4,790 km', () => {
    expect(distanceToKaabaKm(51.5074, -0.1278)).toBeGreaterThan(4740);
    expect(distanceToKaabaKm(51.5074, -0.1278)).toBeLessThan(4840);
  });
  test('zero at the Kaaba', () => {
    expect(distanceToKaabaKm(KAABA.latitude, KAABA.longitude)).toBeCloseTo(0, 6);
  });
});

describe('angle helpers', () => {
  test('normalizeDegrees', () => {
    expect(normalizeDegrees(-10)).toBe(350);
    expect(normalizeDegrees(370)).toBe(10);
    expect(normalizeDegrees(360)).toBe(0);
  });

  test('angleDifference handles the 359° → 1° wrap', () => {
    expect(angleDifference(359, 1)).toBe(2);
    expect(angleDifference(1, 359)).toBe(-2);
  });

  test('qiblaRelativeAngle', () => {
    expect(qiblaRelativeAngle(119, 119)).toBe(0);
    expect(qiblaRelativeAngle(10, 350)).toBe(20);
  });

  test('isAligned', () => {
    expect(isAligned(0, 359)).toBe(true);
    expect(isAligned(119, 121.5)).toBe(false);
    expect(isAligned(119, 121.5, 3)).toBe(true);
  });
});
