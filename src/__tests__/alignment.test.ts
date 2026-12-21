import { nextAligned, turnHint } from '../alignment';

describe('nextAligned', () => {
  test('aligns only within 2°', () => {
    expect(nextAligned(false, 119, 117)).toBe(true);
    expect(nextAligned(false, 119, 116.9)).toBe(false);
  });
  test('stays aligned until more than 4° off', () => {
    expect(nextAligned(true, 119, 123)).toBe(true);
    expect(nextAligned(true, 119, 123.1)).toBe(false);
  });
  test('works across north', () => {
    expect(nextAligned(false, 1, 359)).toBe(true);
    expect(nextAligned(true, 358, 3)).toBe(false);
  });
  test('jitter at the edge triggers alignment once', () => {
    let aligned = false;
    let starts = 0;
    for (const heading of [115, 117.1, 116.8, 117.2, 116.5, 117.3, 115.5]) {
      const next = nextAligned(aligned, 119, heading);
      if (next && !aligned) starts++;
      aligned = next;
    }
    expect(starts).toBe(1);
  });
});

describe('turnHint', () => {
  test('takes the short way round', () => {
    expect(turnHint(119, 84)).toBe('Turn right 35°');
    expect(turnHint(119, 150)).toBe('Turn left 31°');
    expect(turnHint(10, 350)).toBe('Turn right 20°');
    expect(turnHint(350, 10)).toBe('Turn left 20°');
  });
});
