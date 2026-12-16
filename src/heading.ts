import { angleDifference, normalizeDegrees } from './qibla';

/**
 * Low-pass filter for compass angles. Averages on the unit circle
 * (sin/cos), so 359° and 1° average to 0°, not 180°.
 */
export class HeadingSmoother {
  private s = 0;
  private c = 0;
  private started = false;

  /** alpha in (0, 1]: higher = more responsive, lower = steadier. */
  constructor(private readonly alpha = 0.2) {}

  push(deg: number): number {
    const r = (deg * Math.PI) / 180;
    if (!this.started) {
      this.s = Math.sin(r);
      this.c = Math.cos(r);
      this.started = true;
    } else {
      this.s += this.alpha * (Math.sin(r) - this.s);
      this.c += this.alpha * (Math.cos(r) - this.c);
    }
    return this.value();
  }

  value(): number {
    return normalizeDegrees((Math.atan2(this.s, this.c) * 180) / Math.PI);
  }

  reset() {
    this.started = false;
  }
}

/**
 * Turns a wrapped angle stream into a continuous one, so a rotation
 * going 359° → 1° moves +2° instead of −358° (no needle spin).
 */
export function unwrapAngle(previousUnwrapped: number, nextDeg: number): number {
  return previousUnwrapped + angleDifference(previousUnwrapped, nextDeg);
}

/** Short cardinal label for a heading, e.g. 47 → "NE". */
export function cardinal(deg: number): string {
  const labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return labels[Math.round(normalizeDegrees(deg) / 45) % 8];
}
