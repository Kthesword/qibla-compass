import { headingFromRotation } from '../attitude';
import { angleDifference } from '../qibla';

type V = [number, number, number]; // east, north, up
const rad = (d: number) => (d * Math.PI) / 180;

/** Rotates v about unit axis k by `deg` (right-handed). */
function rotate(v: V, k: V, deg: number): V {
  const [c, s] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
  const dot = v[0] * k[0] + v[1] * k[1] + v[2] * k[2];
  const cross: V = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return v.map((x, i) => x * c + cross[i] * s + k[i] * dot * (1 - c)) as V;
}

/**
 * Physically places a phone (flat facing `heading`, top edge raised by `tilt`,
 * then rolled about its long side) and reads it the way Android's
 * getOrientation and Expo's DeviceMotion do.
 */
function reading(heading: number, tilt: number, roll: number) {
  let x: V = [1, 0, 0];
  let y: V = [0, 1, 0];
  let z: V = [0, 0, 1];
  const all = (k: V, d: number) => ([x, y, z] = [rotate(x, k, d), rotate(y, k, d), rotate(z, k, d)]);
  all([0, 0, 1], -heading);
  all(x, tilt);
  all(y, roll);
  const azimuth = Math.atan2(y[0], y[1]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, -y[2])));
  const rollOut = Math.atan2(-x[2], z[2]);
  return headingFromRotation(-azimuth, -pitch, rollOut);
}

const error = (heading: number, tilt: number, roll = 0) =>
  Math.abs(angleDifference(heading, reading(heading, tilt, roll)));

test('is exact at every heading and tilt, from flat to upright and past it', () => {
  for (let heading = 0; heading < 360; heading += 15) {
    for (let tilt = -40; tilt <= 120; tilt += 5) {
      expect(error(heading, tilt)).toBeLessThan(0.01);
    }
  }
});

test('leaning the phone sideways does not turn the compass', () => {
  for (const roll of [-40, -20, 20, 40]) {
    for (const tilt of [0, 20, 40]) expect(error(75, tilt, roll)).toBeLessThan(0.01);
  }
});
