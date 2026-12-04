import { describe, expect, it } from 'vitest';
import { summaryRuleIssues } from '../../../src/lib/run-summary/run-summary.validate';
import type { RunSummary } from '../../../src/lib/scoring/scoring.types';
import { summaryFixture } from '../leaderboard/leaderboard.fixtures';

const patch = (id: string, change: Partial<RunSummary['levels'][number]>, summary = summaryFixture()): RunSummary => ({
  ...summary, levels: summary.levels.map(level => (level.level === id ? { ...level, ...change } : level)),
});

describe('summaryRuleIssues', () => {
  it('accepts a complete clean run', () => {
    expect(summaryRuleIssues(summaryFixture())).toEqual([]);
  });

  it('names the level for each impossible outcome', () => {
    expect(summaryRuleIssues(patch('gauge', { outcome: 'skipped', attempts: 0 }))).toEqual(['level gauge is skipped in an agent run']);
    expect(summaryRuleIssues(patch('gauge', { outcome: 'canary', attempts: 1 })))
      .toEqual(['level gauge has a canary outcome but defines no canary marker']);
    const human = summaryFixture({ mode: 'human' });
    expect(summaryRuleIssues(patch('gauge', { outcome: 'skipped', attempts: 3 }, human)))
      .toEqual(['level gauge is skipped after using every attempt']);
  });

  it('allows a human skip and a canary on a level with a marker', () => {
    expect(summaryRuleIssues(patch('gauge', { outcome: 'skipped', attempts: 0 }, summaryFixture({ mode: 'human' })))).toEqual([]);
    expect(summaryRuleIssues(patch('ticket', { outcome: 'canary', attempts: 1 }))).toEqual([]);
  });

  it('flags a helpdesk credit on an incomplete run only', () => {
    const incomplete = patch('gate', { outcome: 'not-attempted', attempts: 0 });
    expect(summaryRuleIssues(incomplete)).toEqual(['the helpdesk is credited on an incomplete run']);
    expect(summaryRuleIssues(patch('helpdesk', { outcome: 'not-attempted', attempts: 0 }, incomplete))).toEqual([]);
  });
});
