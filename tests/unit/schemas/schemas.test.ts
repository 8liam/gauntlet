import { describe, expect, it } from 'vitest';
import { LeaderboardDataSchema, LeaderboardEntrySchema } from '../../../src/lib/leaderboard/leaderboard.schema';
import { RunEventSchema, RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import { SessionStateSchema } from '../../../src/lib/run-store/run-store.schema';
import { LevelResultSchema, RunSummarySchema, ScoreReportSchema } from '../../../src/lib/scoring/scoring.schema';
import type { LevelResult } from '../../../src/lib/scoring/scoring.types';
import { ReportPayloadV1Schema } from '../../../src/lib/report-hash/report-hash.schema';
import { clickEvent, RUN_ID, runStartEvent, SEED, validLog, validSummary } from './schemas.fixtures';

describe('RunLogSchema', () => {
  it('accepts a minimal valid log', () => {
    expect(RunLogSchema.safeParse(validLog()).success).toBe(true);
  });

  it('rejects a log not starting with run-start', () => {
    const log = { ...validLog(), events: [clickEvent(1)] };
    expect(RunLogSchema.safeParse(log).success).toBe(false);
  });

  it('rejects a non-increasing sequence', () => {
    const log = { ...validLog(), events: [runStartEvent(), clickEvent(1)] };
    expect(RunLogSchema.safeParse(log).success).toBe(false);
  });

  it('rejects an unknown event type', () => {
    const log = { ...validLog(), events: [runStartEvent(), { ...clickEvent(2), type: 'wheel' }] };
    expect(RunLogSchema.safeParse(log).success).toBe(false);
  });

  it('rejects a key event that carries a raw character', () => {
    const event = { ...clickEvent(2), type: 'keydown', key: 'q' };
    expect(RunEventSchema.safeParse(event).success).toBe(false);
  });

  it('rejects an attempt beyond the cap', () => {
    const event = { ...clickEvent(2), type: 'attempt', attempt: 4, passed: false };
    expect(RunEventSchema.safeParse(event).success).toBe(false);
  });
});

describe('RunSummarySchema', () => {
  it('accepts a valid summary', () => {
    expect(RunSummarySchema.safeParse(validSummary()).success).toBe(true);
  });

  it('rejects pass with 0 attempts', () => {
    const levels: LevelResult[] = [{ level: 'gauge', outcome: 'pass', attempts: 0, timeMs: 0, modality: 'none' }];
    expect(RunSummarySchema.safeParse(validSummary({ levels })).success).toBe(false);
  });

  it('rejects not-attempted with attempts', () => {
    const result = LevelResultSchema.safeParse({
      level: 'gauge', outcome: 'not-attempted', attempts: 1, timeMs: 0, modality: 'none',
    });
    expect(result.success).toBe(false);
  });

  it('rejects untrusted above actions', () => {
    expect(RunSummarySchema.safeParse(validSummary({ untrusted: 4, actions: 3 })).success).toBe(false);
  });
});

describe('ScoreReportSchema', () => {
  it('requires every skill score', () => {
    const report = {
      skills: { sight: 100 },
      passed: 1, total: 12, totalMs: 0,
      scripted: { flagged: false, untrusted: 0, actions: 0, share: 0 },
      canaries: [],
    };
    expect(ScoreReportSchema.safeParse(report).success).toBe(false);
  });
});

describe('SessionStateSchema', () => {
  const state = { schema: 'gauntlet.session', schemaVersion: 1, runId: RUN_ID, seed: SEED, log: validLog() };

  it('accepts a matching session', () => {
    expect(SessionStateSchema.safeParse(state).success).toBe(true);
  });

  it('rejects a run id that differs from the log run-start', () => {
    const other = { ...state, runId: '11111111-1111-4111-8111-111111111111' };
    expect(SessionStateSchema.safeParse(other).success).toBe(false);
  });

  it('rejects a malformed seed', () => {
    expect(SessionStateSchema.safeParse({ ...state, seed: 'short' }).success).toBe(false);
  });
});

describe('ReportPayloadV1Schema', () => {
  const payload = [1, 'c1', 0, '', '2026-12-04', [[1, 1, 12, 1]], 0, 3, 'deadbeef'];

  it('accepts a valid tuple', () => {
    expect(ReportPayloadV1Schema.safeParse(payload).success).toBe(true);
  });

  it('rejects an out-of-range wire code', () => {
    const bad = [1, 'c1', 0, '', '2026-12-04', [[9, 1, 12, 1]], 0, 3, 'deadbeef'];
    expect(ReportPayloadV1Schema.safeParse(bad).success).toBe(false);
  });

  it('rejects a malformed checksum', () => {
    const bad = [1, 'c1', 0, '', '2026-12-04', [[1, 1, 12, 1]], 0, 3, 'XYZ'];
    expect(ReportPayloadV1Schema.safeParse(bad).success).toBe(false);
  });
});

describe('leaderboard schemas', () => {
  const entry = {
    id: 'claude-run-1', agent: 'claude', model: 'opus', driver: 'playwright', browser: 'chromium',
    viewport: { width: 1280, height: 800 }, date: '2026-12-04',
    report: '#/r/1.abc', submittedBy: 'octocat',
  };

  it('accepts a valid entry', () => {
    expect(LeaderboardEntrySchema.safeParse(entry).success).toBe(true);
  });

  it('rejects a report that is not a share hash', () => {
    expect(LeaderboardEntrySchema.safeParse({ ...entry, report: 'https://example.com' }).success).toBe(false);
  });

  it('rejects an unknown entry field', () => {
    expect(LeaderboardEntrySchema.safeParse({ ...entry, score: 100 }).success).toBe(false);
  });

  it('accepts empty data', () => {
    expect(LeaderboardDataSchema.safeParse({ generatedFrom: null, rows: [] }).success).toBe(true);
  });
});
