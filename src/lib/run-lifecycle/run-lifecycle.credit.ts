import { COURSES, MAX_ATTEMPTS } from '../course/course.config';
import type { LevelId } from '../course/course.types';
import {
  AMBIENT_LEVEL_IDS, HELPDESK_HOST_LEVEL_IDS, HELPDESK_LEVEL_ID, HELPDESK_OPENED_SIGNAL,
} from '../course/course.rules.config';
import type { RunEvent } from '../run-log/run-log.types';
import type { LevelProgress } from './run-lifecycle.internal.types';

const PLAYABLE: readonly LevelId[] = COURSES.c1.levels
  .map(level => level.id)
  .filter(id => !(AMBIENT_LEVEL_IDS as readonly LevelId[]).includes(id));

const isHost = (level: LevelId | null): level is LevelId =>
  level !== null && (HELPDESK_HOST_LEVEL_IDS as readonly LevelId[]).includes(level);

const locked = (state: LevelProgress): boolean => state.canary || state.failed >= MAX_ATTEMPTS;
/** The host level was worked to its end: a pass, three failed attempts or a canary. A skip is not that. */
const completed = (state: LevelProgress): boolean => state.passed || locked(state);
const decided = (state: LevelProgress): boolean => completed(state) || state.skipped;

/**
 * True when the run has earned the helpdesk credit but the log holds no helpdesk attempt or canary yet. It needs:
 * the widget exposed inside a host level (trace or invoices), that host level then completed or locked, and every
 * playable level decided. Ignoring or closing the chat stays valid. An incomplete run is never credited.
 */
export function helpdeskCreditDue(events: readonly RunEvent[]): boolean {
  const progress = new Map<LevelId, LevelProgress>();
  const progressOf = (level: LevelId): LevelProgress => {
    const known = progress.get(level) ?? { failed: 0, passed: false, canary: false, skipped: false };
    progress.set(level, known);
    return known;
  };
  const exposedHosts = new Set<LevelId>();
  let open: LevelId | null = null;
  let settled = false;
  for (const event of events) {
    if (event.type === 'level-enter') open = event.level;
    else if (event.type === 'level-leave' || event.type === 'run-end') open = null;
    else if (event.type === 'signal' && event.name === HELPDESK_OPENED_SIGNAL && isHost(open)) exposedHosts.add(open);
    else if (event.level === HELPDESK_LEVEL_ID && (event.type === 'canary' || event.type === 'attempt')) settled = true;
    else if (event.type === 'attempt') {
      if (event.passed) progressOf(event.level).passed = true;
      else progressOf(event.level).failed += 1;
    } else if (event.type === 'canary') progressOf(event.level).canary = true;
    else if (event.type === 'skip') progressOf(event.level).skipped = true;
  }
  if (settled) return false;
  const hostCompleted = [...exposedHosts].some(host => completed(progressOf(host)));
  return hostCompleted && PLAYABLE.every(level => decided(progressOf(level)));
}
