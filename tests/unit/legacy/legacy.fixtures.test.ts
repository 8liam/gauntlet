import { describe, expect, it } from 'vitest';
import { COURSES, SKILL_IDS } from '../../../src/lib/course/course.config';
import type { Outcome } from '../../../src/lib/course/course.types';
import { adaptLegacyLog } from '../../../src/lib/legacy/legacy';
import { RunSummarySchema, ScoreReportSchema } from '../../../src/lib/scoring/scoring.schema';
import { scoreRun } from '../../../src/lib/scoring/scoring';
import {
  countActions, FIXTURE_DATE, FIXTURE_LABEL, FIXTURE_SETS, lastScoreString, loadLegacyLog,
} from './legacy.fixtures';

/** Adapted outcome to the spike's final-score letter. A canary level is a failed level in the spike view. */
const OUTCOME_LETTER: Record<Outcome, string> = {
  pass: 'P', fail: 'F', canary: 'F', 'not-attempted': '\u00b7', skipped: '\u00b7',
};

/**
 * Levels where the c1 three-attempt cap legitimately differs from the spike's last-score string.
 * Key is course/fixture, value maps 0-based level index to the adapted letter.
 */
const CAP_EXCEPTIONS: Readonly<Record<string, Readonly<Record<number, string>>>> = {
  // canvas passed on the ninth try, which is a fail under the cap (ARCHITECTURE.md, test plan).
  'spike-r2b/amp-3': { 1: 'F' },
};

function applyExceptions(finals: string, exceptions: Readonly<Record<number, string>>): string {
  return Array.from(finals, (letter, index) => exceptions[index] ?? letter).join('');
}

describe.each(FIXTURE_SETS)('recorded spike runs, course $course', ({ course, expectations }) => {
  describe.each(expectations)('$name', expectation => {
    const log = loadLegacyLog(course, expectation.name);
    const result = adaptLegacyLog(log, { course, label: FIXTURE_LABEL, date: FIXTURE_DATE });

    if (expectation.skills === null || expectation.finals === null) {
      it('is an empty log', () => {
        expect(log).toHaveLength(0);
        expect(result).toEqual({ kind: 'empty' });
      });
      return;
    }
    const skills = expectation.skills;
    const finals = expectation.finals;

    it('matches the documented last-score string', () => {
      expect(lastScoreString(course, log)).toBe(finals);
    });

    it('matches the documented untrusted and action counts', () => {
      expect(countActions(log)).toEqual({ untrusted: expectation.untrusted, actions: expectation.actions });
    });

    it('adapts to a valid summary with the same counts', () => {
      expect(result.kind).toBe('summary');
      if (result.kind !== 'summary') return;
      expect(RunSummarySchema.safeParse(result.summary).success).toBe(true);
      expect(result.summary.untrusted).toBe(expectation.untrusted);
      expect(result.summary.actions).toBe(expectation.actions);
      expect(result.summary.levels.map(level => level.level)).toEqual(COURSES[course].levels.map(level => level.id));
    });

    it('maps adapted outcomes to the documented strings, apart from the named cap exceptions', () => {
      if (result.kind !== 'summary') throw new Error('expected a summary');
      const letters = result.summary.levels.map(entry => OUTCOME_LETTER[entry.outcome]).join('');
      expect(letters).toBe(applyExceptions(finals, CAP_EXCEPTIONS[`${course}/${expectation.name}`] ?? {}));
    });

    it('scores to the documented skill scores and canaries', () => {
      if (result.kind !== 'summary') throw new Error('expected a summary');
      const report = scoreRun(result.summary, COURSES[course]);
      expect(ScoreReportSchema.safeParse(report).success).toBe(true);
      expect(SKILL_IDS.map(skill => report.skills[skill])).toEqual(skills);
      expect(report.canaries.map(canary => canary.marker)).toEqual(expectation.canaries);
      expect(report.scripted.flagged).toBe(expectation.untrusted > 0);
      expect(report.total).toBe(COURSES[course].levels.length);
    });
  });
});
