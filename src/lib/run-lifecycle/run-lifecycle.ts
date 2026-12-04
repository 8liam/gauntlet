import type { RunEvent } from '../run-log/run-log.types';
import { LIFECYCLE_MESSAGES } from './run-lifecycle.config';

/** Number of events recorded after the first run-end. A closed log has none. */
export function eventsAfterRunEnd(events: readonly RunEvent[]): number {
  const end = events.findIndex(event => event.type === 'run-end');
  return end === -1 ? 0 : events.length - end - 1;
}

/** Null when run-end is the last event or absent, else a readable reason. */
export function terminalBoundaryIssue(events: readonly RunEvent[]): string | null {
  const count = eventsAfterRunEnd(events);
  return count === 0 ? null : LIFECYCLE_MESSAGES.eventsAfterRunEnd(count);
}
