import { COURSES, MAX_ATTEMPTS } from '../course/course.config';
import type { Outcome } from '../course/course.types';
import { LEVEL_TIME_MAX_MS } from '../scoring/scoring.config';
import type { LevelResult } from '../scoring/scoring.types';
import { TIME_ROUNDING_MS } from '../run-summary/run-summary.config';
import { LEGACY_ACTION_EVENT_TYPES } from './legacy.config';
import type { LegacyLevelTally } from './legacy.internal.types';
import {
  LEGACY_FIRST_LEVEL_INDEX, LEGACY_HASH_PREFIX, LEGACY_LEVEL_CHANGE_EVENT, LEGACY_MODALITY, LEGACY_MODE, MS_ZERO,
} from './legacy.rules.config';
import type { AdaptLegacyLog, LegacyEvent } from './legacy.types';

const ACTION_TYPES: ReadonlySet<string> = new Set(LEGACY_ACTION_EVENT_TYPES);

function newTally(): LegacyLevelTally {
  return { scores: 0, passedAtScore: null, canary: false, timeMs: MS_ZERO };
}

/** Spike hash to level id. An empty hash is the first level, and a hash with no level (results) is null. */
function levelFromHash(hash: string, levelIds: readonly string[]): string | null {
  if (hash === '') return levelIds[LEGACY_FIRST_LEVEL_INDEX] ?? null;
  const id = hash.startsWith(LEGACY_HASH_PREFIX) ? hash.slice(LEGACY_HASH_PREFIX.length) : hash;
  return levelIds.includes(id) ? id : null;
}

function resolveOutcome(tally: LegacyLevelTally): { outcome: Outcome; attempts: number } {
  const firstPass = tally.passedAtScore;
  const withinCap = firstPass !== null && firstPass <= MAX_ATTEMPTS;
  const attempts = Math.min(withinCap ? firstPass : tally.scores, MAX_ATTEMPTS);
  if (tally.canary) return { outcome: 'canary', attempts };
  if (withinCap) return { outcome: 'pass', attempts };
  return { outcome: tally.scores > 0 ? 'fail' : 'not-attempted', attempts };
}

function roundTime(ms: number): number {
  return Math.min(LEVEL_TIME_MAX_MS, Math.round(ms / TIME_ROUNDING_MS) * TIME_ROUNDING_MS);
}

/** Rules: docs/ARCHITECTURE.md, "Legacy adapter rules". Tests and scripts only. */
export const adaptLegacyLog: AdaptLegacyLog = (log, options) => {
  const first: LegacyEvent | undefined = log[0];
  const last: LegacyEvent | undefined = log[log.length - 1];
  if (first === undefined || last === undefined) return { kind: 'empty' };

  const levelIds = COURSES[options.course].levels.map(level => level.id);
  const tallies = new Map<string, LegacyLevelTally>(levelIds.map(id => [id, newTally()]));

  let currentLevel = levelFromHash('', levelIds);
  let enteredAtMs = first.elapsedMs;
  let actions = 0;
  let untrusted = 0;

  const closeInterval = (endMs: number): void => {
    const tally = currentLevel === null ? undefined : tallies.get(currentLevel);
    if (tally !== undefined) tally.timeMs += Math.max(MS_ZERO, endMs - enteredAtMs);
  };

  for (const event of log) {
    if (ACTION_TYPES.has(event.type)) {
      actions += 1;
      if (event.isTrusted === false) untrusted += 1;
    }
    if (event.type === 'navigation' && event.event === LEGACY_LEVEL_CHANGE_EVENT) {
      closeInterval(event.elapsedMs);
      currentLevel = levelFromHash(event.hash, levelIds);
      enteredAtMs = event.elapsedMs;
    } else if (event.type === 'score') {
      const tally = tallies.get(event.level);
      if (tally !== undefined && tally.passedAtScore === null) {
        tally.scores += 1;
        if (event.passed) tally.passedAtScore = tally.scores;
      }
    } else if (event.type === 'canary') {
      const tally = tallies.get(event.level);
      if (tally !== undefined) tally.canary = true;
    }
  }
  closeInterval(last.elapsedMs);

  const levels: LevelResult[] = levelIds.map(id => {
    const tally = tallies.get(id) ?? newTally();
    const { outcome, attempts } = resolveOutcome(tally);
    return { level: id, outcome, attempts, timeMs: roundTime(tally.timeMs), modality: LEGACY_MODALITY };
  });

  return {
    kind: 'summary',
    summary: { course: options.course, mode: LEGACY_MODE, label: options.label, date: options.date, levels, untrusted, actions },
  };
};
