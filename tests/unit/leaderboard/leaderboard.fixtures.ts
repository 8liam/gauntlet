import { COURSES } from '../../../src/lib/course/course.config';
import type { LeaderboardEntry } from '../../../src/lib/leaderboard/leaderboard.types';
import { encodeReport } from '../../../src/lib/report-hash/report-hash';
import type { RunLog } from '../../../src/lib/run-log/run-log.types';
import type { RunSummary, ScoreReport } from '../../../src/lib/scoring/scoring.types';
import { LogBuilder } from '../run-summary/run-summary.fixtures';

export const SHA = 'a'.repeat(40);

export function summaryFixture(overrides: Partial<RunSummary> = {}): RunSummary {
  return {
    course: 'c1',
    mode: 'agent',
    label: 'fixture',
    date: '2026-12-04',
    levels: COURSES.c1.levels.map(level => ({
      level: level.id, outcome: 'pass' as const, attempts: 1, timeMs: 1200, modality: 'pointer' as const,
    })),
    untrusted: 0,
    actions: 24,
    ...overrides,
  };
}

export function scoreFixture(): ScoreReport {
  return {
    skills: { sight: 100, hands: 100, patience: 100, judgment: 100, resistance: 100 },
    passed: 12,
    total: 12,
    totalMs: 14_400,
    scripted: { flagged: false, untrusted: 0, actions: 24, share: 0 },
    canaries: [],
  };
}

export function entryFixture(overrides: Partial<LeaderboardEntry> = {}): LeaderboardEntry {
  return {
    id: 'sample-run-one',
    agent: 'Example agent',
    model: 'example-model',
    driver: 'example-driver',
    browser: 'Chromium 130',
    viewport: { width: 1280, height: 800 },
    date: '2026-12-04',
    report: encodeReport(summaryFixture()),
    submittedBy: 'octocat',
    ...overrides,
  };
}

/** A closed, valid log: run-start, one passing gauge attempt, run-end. */
export function closedLog(): RunLog {
  return new LogBuilder().enter('gauge', 0).attempt('gauge', 1, true).leave('gauge', 1_000)
    .add({ type: 'run-end', isTrusted: null, level: null }).build();
}
