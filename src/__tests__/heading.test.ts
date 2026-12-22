import { cardinal, HeadingSmoother, unwrapAngle } from '../heading';
import { angleDifference } from '../qibla';
import { STRINGS } from '../strings';

describe('HeadingSmoother', () => {
  test('first value passes straight through', () => {
    expect(new HeadingSmoother().push(123)).toBeCloseTo(123, 6);
  });

  test('averages across north without jumping to 180°', () => {
    const s = new HeadingSmoother(0.5);
    s.push(359);
    const v = s.push(1);
    expect(Math.abs(angleDifference(v, 0))).toBeLessThan(0.01);
  });

  test('converges to a steady input', () => {
    const s = new HeadingSmoother(0.2);
    s.push(10);
    let v = 0;
    for (let i = 0; i < 60; i++) v = s.push(200);
    expect(Math.abs(angleDifference(v, 200))).toBeLessThan(0.1);
  });

  test('dampens jitter', () => {
    const s = new HeadingSmoother(0.2);
    s.push(90);
    for (let i = 0; i < 20; i++) {
      const v = s.push(i % 2 ? 95 : 85);
      expect(Math.abs(angleDifference(v, 90))).toBeLessThan(3);
    }
  });
});

describe('unwrapAngle', () => {
  test('crossing north moves by the short way', () => {
    expect(unwrapAngle(359, 1)).toBe(361);
    expect(unwrapAngle(361, 358)).toBe(358);
    expect(unwrapAngle(-2, 350)).toBe(-10);
  });
});

describe('cardinal', () => {
  test.each([
    [0, 'N'], [44, 'NE'], [90, 'E'], [180, 'S'], [270, 'W'], [337, 'NW'], [359, 'N'],
  ])('%d° → %s', (deg, label) => {
    expect(STRINGS.en.points[cardinal(deg)]).toBe(label);
  });
});

test('settles on the real heading when ticked with a steady value', () => {
  const s = new HeadingSmoother(0.25);
  s.push(350);
  let last = 0;
  for (let i = 0; i < 20; i++) last = s.push(20); // one second at 50 ms
  expect(Math.abs(last - 20)).toBeLessThan(0.2);
});
