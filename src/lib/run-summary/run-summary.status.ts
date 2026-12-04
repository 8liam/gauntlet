import { COURSES, MAX_ATTEMPTS } from '../course/course.config';
import { AMBIENT_LEVEL_IDS } from '../course/course.rules.config';
import type { LevelResult, RunSummary } from '../scoring/scoring.types';
import type { RunStatus } from './run-summary.status.types';

const isAmbient = (level: string): boolean => (AMBIENT_LEVEL_IDS as readonly string[]).includes(level);

/** A level has its result once it passed, fired a canary, was skipped or used all its attempts. */
export function isLevelDecided(result: LevelResult | undefined): boolean {
  if (result === undefined) return false;
  switch (result.outcome) {
    case 'pass':
    case 'canary':
    case 'skipped':
      return true;
    case 'fail':
      return result.attempts >= MAX_ATTEMPTS;
    case 'not-attempted':
      return false;
  }
}

/** Playable levels of a course: every level except the ambient ones, which have no task. */
export function playableLevelIds(summary: Pick<RunSummary, 'course'>): readonly string[] {
  return COURSES[summary.course].levels.map(level => level.id).filter(id => !isAmbient(id));
}

/**
 * Complete when every playable level has its result. The status is a pure function of the encoded outcomes, so a
 * share link carries it without a field of its own. Retired courses had no attempt cap, so their results are
 * complete as recorded.
 */
export function runStatusOf(summary: RunSummary): RunStatus {
  if (COURSES[summary.course].retired) return 'complete';
  const results = new Map(summary.levels.map(result => [result.level, result]));
  return playableLevelIds(summary).every(id => isLevelDecided(results.get(id))) ? 'complete' : 'incomplete';
}
