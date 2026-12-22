/** Kaaba coordinates (degrees). */
export const KAABA = { latitude: 21.4225, longitude: 39.8262 } as const;

const EARTH_RADIUS_KM = 6371.0088;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Wraps any angle into [0, 360). */
export function normalizeDegrees(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Signed shortest difference `to - from`, in (-180, 180]. */
export function angleDifference(from: number, to: number): number {
  const d = normalizeDegrees(to - from);
  return d > 180 ? d - 360 : d;
}

/**
 * Initial great-circle bearing from (lat, lon) to the Kaaba,
 * in degrees clockwise from TRUE north, in [0, 360).
 */
export function qiblaBearing(latitude: number, longitude: number): number {
  const φ1 = toRad(latitude);
  const φ2 = toRad(KAABA.latitude);
  const Δλ = toRad(KAABA.longitude - longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return normalizeDegrees(toDeg(Math.atan2(y, x)));
}

/** Great-circle (haversine) distance between two places in kilometres. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = φ2 - φ1;
  const Δλ = toRad(lon2 - lon1);
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Great-circle distance to the Kaaba in kilometres. */
export function distanceToKaabaKm(latitude: number, longitude: number): number {
  return distanceKm(latitude, longitude, KAABA.latitude, KAABA.longitude);
}

/**
 * Where to draw the Qibla marker relative to the top of the screen,
 * given the device's true heading. 0 = straight ahead.
 */
export function qiblaRelativeAngle(qibla: number, trueHeading: number): number {
  return normalizeDegrees(qibla - trueHeading);
}

/** True when the device points within `toleranceDeg` of the Qibla. */
export function isAligned(qibla: number, trueHeading: number, toleranceDeg = 2): boolean {
  return Math.abs(angleDifference(trueHeading, qibla)) <= toleranceDeg;
}
