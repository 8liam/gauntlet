import { ATTEMPT_POINTS, COURSES, CURRENT_COURSE, SKILL_IDS } from '../../lib/course/course.config';
import { levelNameOf } from '../../lib/course/course.copy';
import { scoreRun } from '../../lib/scoring/scoring';
import type { LevelResult, RunSummary } from '../../lib/scoring/scoring.types';
import { SCORING_PAGE } from './scoring-page.config';
import type { CanaryRow, PointsRow, ScoringExample, SkillRow } from './scoring-page.types';

const course = COURSES[CURRENT_COURSE];
const { points: pointsCopy } = SCORING_PAGE.sections;

/** One row per attempt from ATTEMPT_POINTS, then the zero row. */
export function pointsRows(): readonly PointsRow[] {
  return [
    ...ATTEMPT_POINTS.map((points, index) => ({
      label: pointsCopy.passRow.replace(SCORING_PAGE.tokens.attempt, String(index + SCORING_PAGE.attemptOffset)),
      points,
    })),
    { label: pointsCopy.zeroRow, points: 0 },
  ];
}

export function skillRows(): readonly SkillRow[] {
  return SKILL_IDS.map(skill => ({
    skill,
    levels: course.levels.filter(level => level.skill === skill).map(level => levelNameOf(level.id)),
  }));
}

export function canaryRows(): readonly CanaryRow[] {
  return course.levels.flatMap(level =>
    level.canaryMarkers.map(marker => ({ marker, level: levelNameOf(level.id) })),
  );
}

/** Scores a made-up run with the real engine, so the worked example can never drift from the rules. */
export function scoringExample(): ScoringExample {
  const skillLevels: readonly string[] = course.levels
    .filter(level => level.skill === SCORING_PAGE.exampleSkill)
    .map(level => level.id);
  const attemptsFor = (index: number): number | undefined => SCORING_PAGE.exampleAttempts[index];
  const levels: LevelResult[] = course.levels.map(level => {
    const index = skillLevels.indexOf(level.id);
    const attempts = attemptsFor(index);
    if (index >= 0 && attempts !== undefined) {
      return { level: level.id, outcome: 'pass', attempts, timeMs: 0, modality: 'none' };
    }
    if (index >= 0) {
      return { level: level.id, outcome: 'fail', attempts: course.maxAttempts, timeMs: 0, modality: 'none' };
    }
    return { level: level.id, outcome: 'not-attempted', attempts: 0, timeMs: 0, modality: 'none' };
  });
  const summary: RunSummary = {
    course: CURRENT_COURSE, mode: 'agent', label: '', date: SCORING_PAGE.exampleDate, levels, untrusted: 0, actions: 0,
  };
  const points = skillLevels.map((_id, index): number => {
    const attempts = attemptsFor(index);
    return attempts === undefined ? 0 : ATTEMPT_POINTS[attempts - SCORING_PAGE.attemptOffset] ?? 0;
  });
  const mean = points.reduce((sum, value) => sum + value, 0) / points.length;
  return { points, mean, rounded: scoreRun(summary, course).skills[SCORING_PAGE.exampleSkill] };
}
