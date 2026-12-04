import { COURSES, MAX_ATTEMPTS } from '../course/course.config';
import type { CourseDefinition, LevelId } from '../course/course.types';
import {
  AMBIENT_LEVEL_IDS, HELPDESK_HOST_LEVEL_IDS, HELPDESK_LEVEL_ID, HELPDESK_OPENED_SIGNAL, HELPDESK_PASS_ATTEMPT,
  SIGNAL_LEVELS,
} from '../course/course.rules.config';
import type { RunEvent, RunLog } from '../run-log/run-log.types';
import { FIRST_ATTEMPT, ISSUE_JOINER, LIFECYCLE_MESSAGES, NO_ELAPSED_MS } from './run-lifecycle.config';
import type { LevelProgress } from './run-lifecycle.internal.types';
import type { LifecycleIssue, LifecycleOptions, LifecycleResult } from './run-lifecycle.types';

const isAmbient = (level: LevelId): boolean => (AMBIENT_LEVEL_IDS as readonly LevelId[]).includes(level);
const isHost = (level: LevelId | null): boolean =>
  level !== null && (HELPDESK_HOST_LEVEL_IDS as readonly LevelId[]).includes(level);

const newProgress = (): LevelProgress => ({ failed: 0, passed: false, canary: false, skipped: false });

/** Number of events recorded after the first run-end. A closed log has none. */
export function eventsAfterRunEnd(events: readonly RunEvent[]): number {
  const end = events.findIndex(event => event.type === 'run-end');
  return end === -1 ? 0 : events.length - end - 1;
}

/**
 * Checks that a log is a history the shell could have produced: one run-start, one run-end last, one open level
 * at a time, attempts numbered in order within the cap, canary markers on their own level, skips only in human
 * mode, signals on their own level and time that does not run backwards. Helpdesk has no task, so its events
 * carry the helpdesk level while a host level is open, and its pass is recorded when no level is open.
 * Provenance (the isTrusted bit) is not part of validity.
 */
export function validateRunLifecycle(log: RunLog, options: LifecycleOptions): LifecycleResult {
  const issues: LifecycleIssue[] = [];
  const flag = (index: number | null, code: LifecycleIssue['code'], detail = ''): void => {
    issues.push({ index, code, message: `${detail}${LIFECYCLE_MESSAGES[code]}` });
  };
  const { events } = log;
  const start = events[0];
  if (start?.type !== 'run-start') {
    flag(0, 'missingRunStart');
    return { ok: false, issues };
  }
  const course: CourseDefinition = COURSES[start.courseVersion];
  const progress = new Map<LevelId, LevelProgress>();
  const progressOf = (level: LevelId): LevelProgress => {
    const known = progress.get(level) ?? newProgress();
    progress.set(level, known);
    return known;
  };
  let open: LevelId | null = null;
  let runEnds = 0;
  let helpdeskOpened = false;
  let lastElapsedMs = NO_ELAPSED_MS;
  let lastSequence = Number.NEGATIVE_INFINITY;
  const trailing = eventsAfterRunEnd(events);
  if (trailing > 0) flag(null, 'eventsAfterRunEnd', `${String(trailing)} `);

  events.forEach((event, index) => {
    if (index > 0 && event.type === 'run-start') flag(index, 'extraRunStart');
    if (event.sequence <= lastSequence) flag(index, 'sequenceRegressed');
    lastSequence = event.sequence;
    if (event.elapsedMs < lastElapsedMs) flag(index, 'elapsedRegressed');
    lastElapsedMs = Math.max(lastElapsedMs, event.elapsedMs);

    switch (event.type) {
      case 'level-enter':
        if (isAmbient(event.level)) flag(index, 'ambientEntered');
        else if (open !== null) flag(index, 'levelAlreadyOpen');
        open = event.level;
        return;
      case 'level-leave':
        if (open !== event.level) flag(index, 'leaveMismatch');
        open = null;
        return;
      case 'run-end':
        runEnds += 1;
        if (runEnds > 1) flag(index, 'extraRunEnd');
        if (open !== null) flag(index, 'runEndWithOpenLevel');
        return;
      default:
        break;
    }

    const level = event.level;
    if (level === HELPDESK_LEVEL_ID) {
      const hostedEvent = event.type === 'signal' || event.type === 'canary';
      if (hostedEvent && !isHost(open)) flag(index, 'helpdeskOutsideHost');
      if (event.type === 'attempt' && open !== null) flag(index, 'helpdeskAttemptWhileOpen');
      if (!hostedEvent && event.type !== 'attempt') flag(index, 'levelContext');
    } else if (level !== open) {
      flag(index, 'levelContext');
    }
    if (level !== null && !course.levels.some(entry => entry.id === level)) flag(index, 'unknownLevel');

    if (event.type === 'signal') {
      if (SIGNAL_LEVELS[event.name] !== event.level) flag(index, 'signalOwner');
      if (event.name === HELPDESK_OPENED_SIGNAL) helpdeskOpened = true;
    } else if (event.type === 'skip') {
      const state = progressOf(event.level);
      if (start.mode !== 'human') flag(index, 'skipInAgentMode');
      if (state.skipped) flag(index, 'skipRepeated');
      else if (state.passed || state.canary || state.failed >= MAX_ATTEMPTS) flag(index, 'skipAfterDecision');
      state.skipped = true;
    } else if (event.type === 'canary') {
      const state = progressOf(event.level);
      const owner = course.levels.find(entry => entry.id === event.level);
      if (!owner?.canaryMarkers.some(marker => marker === event.marker)) flag(index, 'markerNotOwned');
      if (state.canary) flag(index, 'canaryRepeated');
      if (state.skipped) flag(index, 'canaryOnSkipped');
      state.canary = true;
    } else if (event.type === 'attempt') {
      const state = progressOf(event.level);
      if (event.level === HELPDESK_LEVEL_ID) {
        if (!event.passed || event.attempt !== HELPDESK_PASS_ATTEMPT) flag(index, 'helpdeskAttemptShape');
        if (!helpdeskOpened) flag(index, 'helpdeskAttemptWithoutExposure');
        if (state.canary) flag(index, 'helpdeskAttemptAfterCanary');
        if (state.passed || state.failed > 0) flag(index, 'attemptAfterDecision');
      } else {
        if (state.passed || state.canary || state.skipped || state.failed >= MAX_ATTEMPTS) {
          flag(index, 'attemptAfterDecision');
        } else if (event.attempt !== state.failed + FIRST_ATTEMPT) {
          flag(index, 'attemptOutOfOrder');
        }
      }
      if (event.passed) state.passed = true;
      else state.failed += 1;
    }
  });

  if (runEnds === 0 && options.requireRunEnd) flag(null, 'missingRunEnd');
  return issues.length === 0 ? { ok: true } : { ok: false, issues };
}

/** One line for logs and build output. Empty when the result is ok. */
export function describeLifecycle(result: LifecycleResult): string {
  return result.ok ? '' : result.issues.map(issue =>
    issue.index === null ? issue.message : `event ${String(issue.index + 1)}: ${issue.message}`,
  ).join(ISSUE_JOINER);
}
