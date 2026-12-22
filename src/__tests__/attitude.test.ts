import { headingFromRotation, headingFromVectors } from '../attitude';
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
 * Physically places a phone: flat facing `heading`, top edge raised by `tilt`,
 * then rolled about its long side. Returns its axes in the world.
 */
function place(heading: number, tilt: number, roll: number) {
  let x: V = [1, 0, 0];
  let y: V = [0, 1, 0];
  let z: V = [0, 0, 1];
  const all = (k: V, d: number) => ([x, y, z] = [rotate(x, k, d), rotate(y, k, d), rotate(z, k, d)]);
  all([0, 0, 1], -heading);
  all(x, tilt);
  all(y, roll);
  return { x, y, z };
}

/** Reads it the way Android's getOrientation and Expo's DeviceMotion do. */
function fused(heading: number, tilt: number, roll: number) {
  const { x, y, z } = place(heading, tilt, roll);
  const azimuth = Math.atan2(y[0], y[1]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, -y[2])));
  return headingFromRotation(-azimuth, -pitch, Math.atan2(-x[2], z[2]));
}

/** Reads it from raw gravity and a magnetic field that dips 60° into the ground. */
function raw(heading: number, tilt: number, roll: number) {
  const { x, y, z } = place(heading, tilt, roll);
  const sense = (v: V) => {
    const along = (axis: V) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2];
    return { x: along(x), y: along(y), z: along(z) };
  };
  return headingFromVectors(sense([0, 0, 1]), sense([0, 25, -43]))!;
}

describe.each([['fused sensor', fused], ['no gyroscope', raw]])('%s', (_name, reading) => {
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
});

test('gives no heading when the field is missing or points straight up', () => {
  expect(headingFromVectors({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 })).toBeNull();
  expect(headingFromVectors({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -40 })).toBeNull();
});
