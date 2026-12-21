import { normalizeDegrees } from './qibla';

type Vector = { x: number; y: number; z: number };

/**
 * Magnetic heading in degrees from Android's fused rotation sensor
 * (gyroscope + magnetometer + accelerometer), as reported by DeviceMotion.
 *
 * Angles are in radians: alpha = -azimuth, beta = -pitch, gamma = roll, where
 * azimuth/pitch/roll come from Android's SensorManager.getOrientation().
 */
export function headingFromRotation(alpha: number, beta: number, gamma: number): number {
  const [sinAz, cosAz] = [Math.sin(-alpha), Math.cos(-alpha)];
  const topUp = Math.sin(beta);
  const [sinRoll, cosRoll] = [Math.sin(gamma), Math.cos(gamma)];
  return headingFromAxes(
    topUp,
    [sinAz, cosAz],
    [-(cosAz * sinRoll - sinAz * topUp * cosRoll), sinAz * sinRoll + cosAz * topUp * cosRoll],
  );
}

/**
 * Magnetic heading in degrees from the accelerometer and magnetometer, for
 * phones with no gyroscope. Both use Android's axes; at rest the
 * accelerometer points up. Null if the readings don't give a direction.
 */
export function headingFromVectors(up: Vector, magnetic: Vector): number | null {
  const u = unit(up);
  const east = u && unit(cross(magnetic, u));
  if (!u || !east) return null;
  const north = cross(u, east);
  const level = Math.hypot(east.y, north.y) || 1;
  return headingFromAxes(u.y, [east.y / level, north.y / level], [-east.z, -north.z]);
}

/**
 * Held flat, the heading is where the top edge points. Held upright, the top
 * edge points at the sky and has no direction, so the heading becomes where
 * the back of the phone faces. In between the two are blended.
 *
 * @param topUp how steeply the top edge points up: 0 = level, 1 = straight up
 * @param top direction of the top edge on the ground (east, north), unit length
 * @param back direction of the back of the phone on the ground (east, north)
 */
function headingFromAxes(topUp: number, top: [number, number], back: [number, number]): number {
  const upright = smoothstep(Math.sin(rad(45)), Math.sin(rad(65)), topUp);
  const east = (1 - upright) * top[0] + upright * back[0];
  const north = (1 - upright) * top[1] + upright * back[1];
  return normalizeDegrees((Math.atan2(east, north) * 180) / Math.PI);
}

const rad = (deg: number) => (deg * Math.PI) / 180;

function cross(a: Vector, b: Vector): Vector {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function unit(v: Vector): Vector | null {
  const length = Math.hypot(v.x, v.y, v.z);
  return length > 1e-6 ? { x: v.x / length, y: v.y / length, z: v.z / length } : null;
}

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
