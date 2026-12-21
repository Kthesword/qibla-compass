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

/** Whole degrees to turn to face the Qibla: positive to the right, negative to the left. */
export function turnToFace(qibla: number, heading: number): number {
  return Math.round(angleDifference(heading, qibla));
}
