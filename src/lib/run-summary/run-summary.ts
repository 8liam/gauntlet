import { ACTION_EVENT_TYPES } from '../run-log/run-log.config';
import { COURSES, C1_LEVEL_IDS, MAX_ATTEMPTS } from '../course/course.config';
import type { LevelId, Modality, Outcome } from '../course/course.types';
import type { RunEvent } from '../run-log/run-log.types';
import { LEVEL_TIME_MAX_MS, RUN_LABEL_MAX_CHARS } from '../scoring/scoring.config';
import type { LevelResult } from '../scoring/scoring.types';
import { NON_MODALITY_KEYS, TIME_ROUNDING_MS } from './run-summary.config';
import type { LevelTally } from './run-summary.internal.types';
import {
  HELPDESK_LEVEL, HELPDESK_OPEN_SIGNAL, HELPDESK_PASS_ATTEMPT, KEYDOWN_EVENT,
  NO_COUNT, NO_TIME_MS, TRUSTED_POINTER_EVENTS,
} from './run-summary.rules.config';
import type { BuildRunSummary } from './run-summary.types';

const ACTION_TYPES: ReadonlySet<string> = new Set(ACTION_EVENT_TYPES);
const POINTER_TYPES: ReadonlySet<string> = new Set(TRUSTED_POINTER_EVENTS);
const NON_MODALITY: ReadonlySet<string> = new Set(NON_MODALITY_KEYS);

function newTally(): LevelTally {
  return {
    attempts: new Map(), firstPassAttempt: null, canary: false, skipped: false,
    pointer: false, keyboard: false, timeMs: NO_TIME_MS,
  };
}

function modalityOf(tally: LevelTally): Modality {
  if (tally.pointer && tally.keyboard) return 'mixed';
  if (tally.pointer) return 'pointer';
  if (tally.keyboard) return 'keyboard';
  return 'none';
}

/** Canary, then skipped, then pass, then fail, then not attempted. */
function outcomeOf(tally: LevelTally): Outcome {
  if (tally.canary) return 'canary';
  if (tally.skipped) return 'skipped';
  if (tally.firstPassAttempt !== null) return 'pass';
  return tally.attempts.size > NO_COUNT ? 'fail' : 'not-attempted';
}

/** Attempt number of the first pass, or the number of failed attempts, capped at the attempt limit. */
function attemptsOf(tally: LevelTally): number {
  return Math.min(tally.firstPassAttempt ?? tally.attempts.size, MAX_ATTEMPTS);
}

function levelOwningMarker(marker: string): LevelId | undefined {
  return COURSES.c1.levels.find(level => level.canaryMarkers.some(owned => owned === marker))?.id;
}

function roundTime(ms: number): number {
  return Math.min(LEVEL_TIME_MAX_MS, Math.round(ms / TIME_ROUNDING_MS) * TIME_ROUNDING_MS);
}

/** Records one event into the level tallies. Attempts are keyed by number, so a repeated event changes nothing. */
function tallyEvent(event: RunEvent, tallies: ReadonlyMap<LevelId, LevelTally>): void {
  // A canary belongs to the level that owns its marker, whichever level the recorder stamped on the event.
  const owner = event.type === 'canary' ? levelOwningMarker(event.marker) : undefined;
  const levelId = owner ?? event.level;
  if (levelId === null) return;
  const tally = tallies.get(levelId);
  if (tally === undefined) return;

  if (event.type === 'attempt') {
    if (!tally.attempts.has(event.attempt)) {
      tally.attempts.set(event.attempt, event.passed);
      if (event.passed && tally.firstPassAttempt === null) tally.firstPassAttempt = event.attempt;
    }
  } else if (event.type === 'canary') {
    tally.canary = true;
  } else if (event.type === 'skip') {
    tally.skipped = true;
  } else if (event.isTrusted === true && POINTER_TYPES.has(event.type)) {
    tally.pointer = true;
  } else if (event.isTrusted === true && event.type === KEYDOWN_EVENT && 'key' in event && !NON_MODALITY.has(event.key)) {
    tally.keyboard = true;
  }
}

/** Rules: docs/ARCHITECTURE.md, "Summary builder rules". */
export const buildRunSummary: BuildRunSummary = (log, options) => {
  const start = log.events.find(event => event.type === 'run-start');
  if (start === undefined) throw new Error('run log has no run-start event');

  const course = COURSES[start.courseVersion];
  const tallies = new Map<LevelId, LevelTally>(C1_LEVEL_IDS.map(id => [id, newTally()]));

  let lastSequence = -Infinity;
  let lastElapsedMs = start.elapsedMs;
  let openLevel: LevelId | null = null;
  let visible = true;
  let helpdeskOpened = false;
  let actions = NO_COUNT;
  let untrusted = NO_COUNT;

  for (const event of log.events) {
    // A repeated or out-of-order sequence is a duplicate: skip it whole.
    if (event.sequence <= lastSequence) continue;
    lastSequence = event.sequence;

    const delta = Math.max(NO_TIME_MS, event.elapsedMs - lastElapsedMs);
    lastElapsedMs = Math.max(lastElapsedMs, event.elapsedMs);
    const open = openLevel === null ? undefined : tallies.get(openLevel);
    if (open !== undefined && visible) open.timeMs += delta;

    if (ACTION_TYPES.has(event.type)) {
      actions += 1;
      if (event.isTrusted === false) untrusted += 1;
    }

    switch (event.type) {
      case 'level-enter':
        openLevel = event.level;
        break;
      case 'level-leave':
        if (openLevel === event.level) openLevel = null;
        break;
      case 'run-end':
        openLevel = null;
        break;
      case 'visibility':
        visible = event.state === 'visible';
        break;
      case 'signal':
        if (event.name === HELPDESK_OPEN_SIGNAL) helpdeskOpened = true;
        break;
      default:
        break;
    }
    tallyEvent(event, tallies);
  }

  // The shell records the helpdesk pass when the report opens. Fill it in here if the log lacks it.
  const helpdesk = tallies.get(HELPDESK_LEVEL);
  if (helpdesk !== undefined && helpdeskOpened && !helpdesk.canary && helpdesk.attempts.size === NO_COUNT) {
    helpdesk.attempts.set(HELPDESK_PASS_ATTEMPT, true);
    helpdesk.firstPassAttempt = HELPDESK_PASS_ATTEMPT;
  }

  const levels: LevelResult[] = course.levels.map(level => {
    const tally = tallies.get(level.id) ?? newTally();
    return {
      level: level.id,
      outcome: outcomeOf(tally),
      attempts: attemptsOf(tally),
      timeMs: roundTime(tally.timeMs),
      modality: modalityOf(tally),
    };
  });

  return {
    course: start.courseVersion,
    mode: start.mode,
    label: options.label.slice(0, RUN_LABEL_MAX_CHARS),
    date: start.localDate,
    levels,
    untrusted,
    actions,
  };
};
