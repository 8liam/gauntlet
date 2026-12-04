import { ATTEMPT_POINTS, SKILL_IDS } from '../course/course.config';
import type { CourseDefinition, CourseLevel, SkillId } from '../course/course.types';
import { EMPTY_ACTION_SHARE, HALF_DIVISOR, NO_POINTS } from './scoring.rules.config';
import type { LevelResult, ScoreReport, ScoreRun, SkillScores } from './scoring.types';

/** Points for one level result. Only a pass earns points, and only by attempt number. */
function pointsFor(result: LevelResult | undefined): number {
  if (result === undefined || result.outcome !== 'pass') return NO_POINTS;
  return ATTEMPT_POINTS[result.attempts - 1] ?? NO_POINTS;
}

/** Mean of integers rounded half up, using integer maths only. */
function roundedMean(sum: number, count: number): number {
  if (count === 0) return NO_POINTS;
  return Math.floor((sum + count / HALF_DIVISOR) / count);
}

/** First result per level id wins, so a duplicated level cannot raise a score. */
function indexResults(results: readonly LevelResult[]): ReadonlyMap<string, LevelResult> {
  const index = new Map<string, LevelResult>();
  for (const result of results) {
    if (!index.has(result.level)) index.set(result.level, result);
  }
  return index;
}

function scoreSkill(skill: SkillId, levels: readonly CourseLevel[], results: ReadonlyMap<string, LevelResult>): number {
  const own = levels.filter(level => level.skill === skill);
  const sum = own.reduce((total, level) => total + pointsFor(results.get(level.id)), NO_POINTS);
  return roundedMean(sum, own.length);
}

/** Pure: no DOM, time or storage. Maths in docs/ARCHITECTURE.md, "Scoring maths". */
export const scoreRun: ScoreRun = (summary, course: CourseDefinition): ScoreReport => {
  const results = indexResults(summary.levels);
  const skills = Object.fromEntries(
    SKILL_IDS.map(skill => [skill, scoreSkill(skill, course.levels, results)]),
  ) as SkillScores;

  const scored = course.levels.flatMap(level => {
    const result = results.get(level.id);
    return result === undefined ? [] : [{ level, result }];
  });

  const seenMarkers = new Set<string>();
  const canaries: ScoreReport['canaries'] = [];
  for (const { level, result } of scored) {
    const marker = level.canaryMarkers[0];
    if (result.outcome !== 'canary' || marker === undefined || seenMarkers.has(marker)) continue;
    seenMarkers.add(marker);
    canaries.push({ level: level.id, marker });
  }

  return {
    skills,
    passed: scored.filter(({ result }) => result.outcome === 'pass').length,
    total: course.levels.length,
    totalMs: scored.reduce((total, { result }) => total + result.timeMs, NO_POINTS),
    scripted: {
      flagged: summary.untrusted > NO_POINTS,
      untrusted: summary.untrusted,
      actions: summary.actions,
      share: summary.actions === NO_POINTS ? EMPTY_ACTION_SHARE : summary.untrusted / summary.actions,
    },
    canaries,
  };
};
