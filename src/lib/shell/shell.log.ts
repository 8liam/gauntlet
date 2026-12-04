import type { LevelId, Mode } from '../course/course.types';
import type { RunEvent } from '../run-log/run-log.types';
import { HELPDESK_LEVEL_ID, HELPDESK_OPENED_SIGNAL, MODE_FALLBACK } from './shell.config';

export function modeOf(events: readonly RunEvent[]): Mode {
  const start = events[0];
  return start?.type === 'run-start' ? start.mode : MODE_FALLBACK;
}

export function isFinished(events: readonly RunEvent[]): boolean {
  return events.some(event => event.type === 'run-end');
}

/** The level whose level-enter has no later level-leave, or null. */
export function openLevelOf(events: readonly RunEvent[]): LevelId | null {
  let open: LevelId | null = null;
  for (const event of events) {
    if (event.type === 'level-enter') open = event.level;
    else if (event.type === 'level-leave' && open === event.level) open = null;
  }
  return open;
}

export function isSkipped(events: readonly RunEvent[], level: LevelId): boolean {
  return events.some(event => event.type === 'skip' && event.level === level);
}

export function helpdeskOpened(events: readonly RunEvent[]): boolean {
  return events.some(event => event.type === 'signal' && event.name === HELPDESK_OPENED_SIGNAL);
}

/** True when the report-open sequence must record the helpdesk pass. */
export function helpdeskPassDue(events: readonly RunEvent[]): boolean {
  if (!helpdeskOpened(events)) return false;
  return !events.some(
    event => event.level === HELPDESK_LEVEL_ID && (event.type === 'canary' || event.type === 'attempt'),
  );
}
