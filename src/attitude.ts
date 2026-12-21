import { normalizeDegrees } from './qibla';

/**
 * Magnetic heading in degrees from Android's fused rotation sensor
 * (gyroscope + magnetometer + accelerometer), as reported by DeviceMotion.
 *
 * Angles are in radians: alpha = -azimuth, beta = -pitch, gamma = roll, where
 * azimuth/pitch/roll come from Android's SensorManager.getOrientation().
 *
 * Held flat, the heading is where the top edge points. Held upright, the top
 * edge points at the sky and has no direction, so the heading becomes where
 * the back of the phone faces. In between the two are blended.
 */
export function headingFromRotation(alpha: number, beta: number, gamma: number): number {
  const azimuth = -alpha;
  const [sinAz, cosAz] = [Math.sin(azimuth), Math.cos(azimuth)];

  // How steeply the top edge points up: 0 = level, 1 = straight up.
  const topUp = Math.sin(beta);
  const upright = smoothstep(Math.sin(rad(45)), Math.sin(rad(65)), topUp);

  // Top edge of the phone, projected on the ground (east, north), unit length.
  const top = [sinAz, cosAz];

  // Back of the phone, projected on the ground (east, north).
  const [sinRoll, cosRoll] = [Math.sin(gamma), Math.cos(gamma)];
  const back = [
    -(cosAz * sinRoll - sinAz * topUp * cosRoll),
    -(-sinAz * sinRoll - cosAz * topUp * cosRoll),
  ];

  const east = (1 - upright) * top[0] + upright * back[0];
  const north = (1 - upright) * top[1] + upright * back[1];
  return normalizeDegrees((Math.atan2(east, north) * 180) / Math.PI);
}

const rad = (deg: number) => (deg * Math.PI) / 180;

function smoothstep(from: number, to: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
