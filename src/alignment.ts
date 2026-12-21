import { angleDifference } from './qibla';

const ENTER_DEG = 2;
const EXIT_DEG = 4;

/**
 * Whether the phone faces the Qibla. Aligns within 2° but only releases
 * beyond 4°, so small hand movements don't cause repeated vibrations.
 */
export function nextAligned(wasAligned: boolean, qibla: number, heading: number): boolean {
  const off = Math.abs(angleDifference(heading, qibla));
  return off <= (wasAligned ? EXIT_DEG : ENTER_DEG);
}

/** Which way to turn to face the Qibla, e.g. "Turn right 35°". */
export function turnHint(qibla: number, heading: number): string {
  const diff = angleDifference(heading, qibla);
  return `Turn ${diff >= 0 ? 'right' : 'left'} ${Math.round(Math.abs(diff))}°`;
}
