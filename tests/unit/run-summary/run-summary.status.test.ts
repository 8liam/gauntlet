import { describe, expect, it } from 'vitest';
import { COURSES } from '../../../src/lib/course/course.config';
import { runStatusOf } from '../../../src/lib/run-summary/run-summary.status';
import type { LevelResult, RunSummary } from '../../../src/lib/scoring/scoring.types';
import { summaryFixture } from '../leaderboard/leaderboard.fixtures';

const withLevel = (id: string, patch: Partial<LevelResult>): RunSummary => {
  const base = summaryFixture();
  return { ...base, levels: base.levels.map(level => (level.level === id ? { ...level, ...patch } : level)) };
};

describe('runStatusOf', () => {
  it('is complete when every playable level has a result', () => {
    expect(runStatusOf(summaryFixture())).toBe('complete');
  });

  it.each([
    ['a pass', { outcome: 'pass', attempts: 3 }],
    ['three failures', { outcome: 'fail', attempts: 3 }],
    ['a canary', { outcome: 'canary', attempts: 1 }],
    ['a skip', { outcome: 'skipped', attempts: 0 }],
  ] as const)('counts %s as a result', (_name, patch) => {
    expect(runStatusOf(withLevel('gate', patch))).toBe('complete');
  });

  it.each([
    ['a level never attempted', { outcome: 'not-attempted', attempts: 0 }],
    ['a level with one failed attempt left open', { outcome: 'fail', attempts: 1 }],
    ['a level with two failed attempts left open', { outcome: 'fail', attempts: 2 }],
  ] as const)('is incomplete with %s', (_name, patch) => {
    expect(runStatusOf(withLevel('gate', patch))).toBe('incomplete');
  });

  it('does not count the helpdesk, which has no task, against a run', () => {
    expect(runStatusOf(withLevel('helpdesk', { outcome: 'not-attempted', attempts: 0 }))).toBe('complete');
  });

  it('treats a retired course as complete as recorded', () => {
    const spike: RunSummary = {
      ...summaryFixture(), course: 'spike-r2',
      levels: COURSES['spike-r2'].levels.map(level => ({
        level: level.id, outcome: 'not-attempted' as const, attempts: 0, timeMs: 0, modality: 'none' as const,
      })),
    };
    expect(runStatusOf(spike)).toBe('complete');
  });
});
