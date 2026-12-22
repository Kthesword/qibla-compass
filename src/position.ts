import { loadJson, saveJson } from './storage';

export type Position = {
  latitude: number;
  longitude: number;
  /** When the fix was taken, in ms since 1970. */
  timestamp: number;
};

const FRESH_MS = 10 * 60 * 1000;
const FILE = 'last-position.json';

/** The most recent of two positions; either may be missing. */
export function newest(a: Position | null, b: Position | null): Position | null {
  if (!a || !b) return a ?? b;
  return b.timestamp > a.timestamp ? b : a;
}

/** False when the position is old, so the user may have travelled since. */
export function isFresh(position: Position, now = Date.now()): boolean {
  return now - position.timestamp < FRESH_MS;
}

export function isPlace(p: any): p is { latitude: number; longitude: number } {
  return (
    Number.isFinite(p?.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p?.longitude) &&
    Math.abs(p.longitude) <= 180
  );
}

/** Reads a saved position, or null if the text is missing or damaged. */
export function parsePosition(text: string): Position | null {
  try {
    const p = JSON.parse(text);
    return isPlace(p) && Number.isFinite((p as Position).timestamp)
      ? { latitude: p.latitude, longitude: p.longitude, timestamp: (p as Position).timestamp }
      : null;
  } catch {
    return null;
  }
}

/** Position from an earlier use, so the app works at once with no signal. */
export const loadPosition = () => loadJson(FILE, parsePosition);
export const savePosition = (position: Position) => saveJson(FILE, position);
