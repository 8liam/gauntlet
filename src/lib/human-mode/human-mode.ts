import type { Mode } from '../course/course.types';

/** Human mode only adds skip and keyboard hints. It never changes a pass rule or a timer. */
export function isHumanMode(mode: Mode): boolean {
  return mode === 'human';
}
