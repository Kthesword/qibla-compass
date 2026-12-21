import { isFresh, newest, parsePosition } from '../position';

const jakarta = { latitude: -6.2, longitude: 106.8, timestamp: 1000 };
const london = { latitude: 51.5, longitude: -0.1, timestamp: 2000 };

test('an older position never replaces a newer one', () => {
  expect(newest(jakarta, london)).toBe(london);
  expect(newest(london, jakarta)).toBe(london);
  expect(newest(null, jakarta)).toBe(jakarta);
  expect(newest(jakarta, null)).toBe(jakarta);
  expect(newest(null, null)).toBeNull();
});

test('positions go stale after ten minutes', () => {
  expect(isFresh(jakarta, 1000 + 9 * 60_000)).toBe(true);
  expect(isFresh(jakarta, 1000 + 11 * 60_000)).toBe(false);
});

test('reads back a saved position and rejects damaged data', () => {
  expect(parsePosition(JSON.stringify(jakarta))).toEqual(jakarta);
  for (const bad of ['', '{', 'null', '{}', '{"latitude":200,"longitude":0,"timestamp":1}']) {
    expect(parsePosition(bad)).toBeNull();
  }
});
