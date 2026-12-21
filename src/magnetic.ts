import geomagnetism from 'geomagnetism';

export type MagneticField = {
  /** Degrees to add to a magnetic heading to get a true heading. */
  declination: number;
  /** Expected total field strength in microtesla. */
  strength: number;
};

/**
 * Earth's magnetic field at a place, from the World Magnetic Model bundled
 * with the app. Works worldwide with no network.
 */
export function magneticFieldAt(latitude: number, longitude: number, date = new Date()): MagneticField {
  // Past the model's end date (late 2029) use the newest model rather than fail.
  const point = geomagnetism
    .model(date, { allowOutOfBoundsModel: true })
    .point([latitude, longitude]);
  return { declination: point.decl, strength: point.f / 1000 };
}

/**
 * True when the measured field is far from what Earth's field should be here,
 * which means metal or a magnet is bending the compass.
 */
export function isDisturbed(measured: number, expected: number, wasDisturbed = false): boolean {
  if (measured <= 0) return false; // sensor not ready
  const off = Math.abs(measured / expected - 1);
  return off > (wasDisturbed ? 0.25 : 0.35);
}
