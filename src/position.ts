import { File, Paths } from 'expo-file-system';

export type Position = {
  latitude: number;
  longitude: number;
  /** When the fix was taken, in ms since 1970. */
  timestamp: number;
};

const FRESH_MS = 10 * 60 * 1000;

/** The most recent of two positions; either may be missing. */
export function newest(a: Position | null, b: Position | null): Position | null {
  if (!a || !b) return a ?? b;
  return b.timestamp > a.timestamp ? b : a;
}

/** False when the position is old, so the user may have travelled since. */
export function isFresh(position: Position, now = Date.now()): boolean {
  return now - position.timestamp < FRESH_MS;
}

/** Reads a saved position, or null if the text is missing or damaged. */
export function parsePosition(text: string): Position | null {
  try {
    const p = JSON.parse(text);
    const ok =
      Number.isFinite(p?.latitude) &&
      Math.abs(p.latitude) <= 90 &&
      Number.isFinite(p?.longitude) &&
      Math.abs(p.longitude) <= 180 &&
      Number.isFinite(p?.timestamp);
    return ok ? { latitude: p.latitude, longitude: p.longitude, timestamp: p.timestamp } : null;
  } catch {
    return null;
  }
}

const savedFile = () => new File(Paths.document, 'last-position.json');

/** Position from an earlier use, so the app works at once with no signal. */
export function loadPosition(): Position | null {
  try {
    const file = savedFile();
    return file.exists ? parsePosition(file.textSync()) : null;
  } catch {
    return null;
  }
}

export function savePosition(position: Position): void {
  try {
    savedFile().writeSync(JSON.stringify(position));
  } catch {
    // Saving only speeds up the next start; the app works without it.
  }
}
