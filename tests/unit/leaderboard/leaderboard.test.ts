import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildLeaderboard } from '../../../src/lib/leaderboard/leaderboard';
import { LeaderboardDataSchema } from '../../../src/lib/leaderboard/leaderboard.schema';
import { encodeReport } from '../../../src/lib/report-hash/report-hash';
import { buildRunSummary } from '../../../src/lib/run-summary/run-summary';
import { scoreRun } from '../../../src/lib/scoring/scoring';
import { LogBuilder } from '../run-summary/run-summary.fixtures';
import { closedLog, entryFixture, SHA, scoreFixture, summaryFixture } from './leaderboard.fixtures';

vi.mock('../../../src/lib/run-summary/run-summary', () => ({ buildRunSummary: vi.fn() }));
vi.mock('../../../src/lib/scoring/scoring', () => ({ scoreRun: vi.fn() }));

const rebuild = vi.mocked(buildRunSummary);
const score = vi.mocked(scoreRun);

function expectFailures(result: ReturnType<typeof buildLeaderboard>) {
  if (result.ok) throw new Error('expected failures');
  return result.failures;
}

describe('buildLeaderboard', () => {
  beforeEach(() => {
    rebuild.mockReset();
    score.mockReset();
    score.mockReturnValue(scoreFixture());
  });

  it('builds valid empty data when there are no entries', () => {
    const result = buildLeaderboard([], null);
    expect(result).toEqual({ ok: true, data: { generatedFrom: null, rows: [] } });
    expect(score).not.toHaveBeenCalled();
  });

  it('builds a row with summary, score and no-log consistency', () => {
    const entry = entryFixture();
    const result = buildLeaderboard([{ entry, log: null }], SHA);
    if (!result.ok) throw new Error(JSON.stringify(result.failures));
    expect(LeaderboardDataSchema.safeParse(result.data).success).toBe(true);
    expect(result.data.generatedFrom).toBe(SHA);
    expect(result.data.rows).toEqual([
      { ...entry, summary: summaryFixture(), score: scoreFixture(), consistency: 'no-log' },
    ]);
    expect(score).toHaveBeenCalledOnce();
  });

  it('sorts newest first and breaks ties by id, whatever the input order', () => {
    const make = (id: string, date: string) =>
      ({ entry: entryFixture({ id, date, report: encodeReport(summaryFixture({ date })) }), log: null }) as const;
    const inputs = [make('bbb', '2026-01-01'), make('ccc', '2026-12-04'), make('aaa', '2026-12-04'), make('ddd', '2026-06-01')];
    const order = (list: typeof inputs) => {
      const result = buildLeaderboard(list, null);
      if (!result.ok) throw new Error('unexpected failure');
      return result.data.rows.map(row => row.id);
    };
    expect(order(inputs)).toEqual(['aaa', 'ccc', 'ddd', 'bbb']);
    expect(order([...inputs].reverse())).toEqual(['aaa', 'ccc', 'ddd', 'bbb']);
  });

  it('marks a row log-matches-report when the rebuilt summary equals the decoded one, apart from key order', () => {
    const summary = summaryFixture();
    const reordered = Object.fromEntries(Object.entries(summary).reverse()) as typeof summary;
    rebuild.mockReturnValue(reordered);
    const log = closedLog();
    const result = buildLeaderboard([{ entry: entryFixture({ eventLog: 'logs/sample-run-one.events.json' }), log }], null);
    if (!result.ok) throw new Error(JSON.stringify(result.failures));
    expect(result.data.rows[0]?.consistency).toBe('log-matches-report');
    expect(rebuild).toHaveBeenCalledWith(log, { label: summary.label });
  });

  it('fails when the log has events after run-end, before any rebuild', () => {
    const log = new LogBuilder().add({ type: 'run-end', isTrusted: null, level: null }).pointer('gauge', true).build();
    const entry = entryFixture({ eventLog: 'logs/sample-run-one.events.json' });
    const failures = expectFailures(buildLeaderboard([{ entry, log }], null));
    expect(failures[0]?.message).toContain('follow run-end');
    expect(rebuild).not.toHaveBeenCalled();
  });

  describe('metadata and replay', () => {
    const LOG_PATH = (id: string): string => `logs/${id}.events.json`;
    const input = (id: string, log = closedLog()) => ({ entry: entryFixture({ id, eventLog: LOG_PATH(id) }), log });

    beforeEach(() => { rebuild.mockReturnValue(summaryFixture()); });

    it('fails when the entry viewport differs from the run-start viewport', () => {
      const failures = expectFailures(buildLeaderboard([
        { entry: entryFixture({ eventLog: LOG_PATH('sample-run-one'), viewport: { width: 1920, height: 1080 } }), log: closedLog() },
      ], null));
      expect(failures[0]?.message).toBe('entry viewport 1920 x 1080 does not match the run-start viewport 1280 x 800');
      expect(rebuild).not.toHaveBeenCalled();
    });

    it('flags a run id that appears in two entries, even when the logs differ', () => {
      const other = new LogBuilder().enter('gauge', 0).attempt('gauge', 1, false).leave('gauge', 500)
        .add({ type: 'run-end', isTrusted: null, level: null }).build();
      const failures = expectFailures(buildLeaderboard([input('run-aaa'), input('run-bbb', other)], null));
      expect(failures).toEqual([{ entryId: 'run-bbb', message: expect.stringContaining('already appears in entry run-aaa') as string }]);
    });

    it('flags a log that repeats another entry, whichever order they arrive in', () => {
      const same = (id: string) => ({ ...input(id), entry: { ...entryFixture({ id, eventLog: LOG_PATH(id) }) } });
      const flagged = (inputs: ReturnType<typeof same>[]) => expectFailures(buildLeaderboard(inputs, null)).map(failure => failure.entryId);
      expect(flagged([same('run-aaa'), same('run-bbb')])).toEqual(['run-bbb']);
      expect(flagged([same('run-bbb'), same('run-aaa')])).toEqual(['run-bbb']);
    });

    it('flags two entries that name the same log file', () => {
      const shared = (id: string) => ({ entry: entryFixture({ id, eventLog: LOG_PATH('shared-log') }), log: closedLog() });
      expect(expectFailures(buildLeaderboard([shared('run-aaa'), shared('run-bbb')], null)).map(failure => failure.entryId)).toEqual(['run-bbb']);
    });

    it('does not flag entries without a log, or two different runs', () => {
      const lonely = (id: string) => ({ entry: entryFixture({ id }), log: null });
      const distinctLog = new LogBuilder().enter('gauge', 0).attempt('gauge', 1, true).leave('gauge', 900)
        .add({ type: 'run-end', isTrusted: null, level: null }).raw();
      const other = { ...distinctLog, events: distinctLog.events.map(event => (event.type === 'run-start' ? { ...event, runId: '9f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f' } : event)) };
      expect(buildLeaderboard([lonely('run-aaa'), lonely('run-bbb')], null).ok).toBe(true);
      expect(buildLeaderboard([input('run-aaa'), input('run-bbb', other)], null).ok).toBe(true);
    });
  });

  it('fails when the rebuilt summary differs', () => {
    rebuild.mockReturnValue(summaryFixture({ actions: 25 }));
    const input = { entry: entryFixture({ eventLog: 'logs/sample-run-one.events.json' }), log: closedLog() };
    expect(expectFailures(buildLeaderboard([input], null))).toEqual([
      { entryId: 'sample-run-one', message: expect.stringContaining('event log does not rebuild') as string },
    ]);
  });

  it('fails when the entry date differs from the report date, naming both dates', () => {
    const entry = entryFixture({ date: '2026-12-03', report: encodeReport(summaryFixture({ date: '2026-12-04' })) });
    const failures = expectFailures(buildLeaderboard([{ entry, log: null }], null));
    expect(failures).toEqual([
      { entryId: 'sample-run-one', message: 'entry date 2026-12-03 does not match the report date 2026-12-04' },
    ]);
    expect(score).not.toHaveBeenCalled();
  });

  it('accepts an entry whose date equals the report date', () => {
    const entry = entryFixture({ date: '2026-12-04', report: encodeReport(summaryFixture({ date: '2026-12-04' })) });
    expect(buildLeaderboard([{ entry, log: null }], null).ok).toBe(true);
  });

  it('fails when an entry names a log that was not provided', () => {
    const input = { entry: entryFixture({ eventLog: 'logs/sample-run-one.events.json' }), log: null };
    expect(expectFailures(buildLeaderboard([input], null))[0]?.message).toContain('none was provided');
  });

  it('fails on a report that does not decode', () => {
    const entry = entryFixture({ report: '#/r/9.abc' });
    expect(expectFailures(buildLeaderboard([{ entry, log: null }], null))[0]?.message).toContain('unknown-codec');
  });

  it('fails on a checksum mismatch', () => {
    const hash = encodeReport(summaryFixture());
    const payload = hash.slice(hash.indexOf('.') + 1);
    const json = new TextDecoder().decode(Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)));
    const edited = btoa(json.replace(',24,', ',25,')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
    const entry = entryFixture({ report: `#/r/1.${edited}` });
    expect(expectFailures(buildLeaderboard([{ entry, log: null }], null))[0]?.message).toContain('checksum');
  });

  it('reports every failing entry, and duplicate ids', () => {
    const bad = (id: string) => ({ entry: entryFixture({ id, report: '#/r/1.' }), log: null }) as const;
    const failures = expectFailures(buildLeaderboard([bad('aaa'), bad('bbb'), bad('aaa')], null));
    expect(failures.map(failure => failure.entryId)).toEqual(['aaa', 'bbb', 'aaa']);
    expect(failures[2]?.message).toContain('duplicate');
  });

  it('turns a throwing builder or scorer into a failure, not a crash', () => {
    score.mockImplementation(() => {
      throw new Error('boom');
    });
    const failures = expectFailures(buildLeaderboard([{ entry: entryFixture(), log: null }], null));
    expect(failures[0]?.message).toContain('boom');
  });

  it('returns identical data for identical input', () => {
    const inputs = [{ entry: entryFixture(), log: null }] as const;
    expect(buildLeaderboard(inputs, SHA)).toEqual(buildLeaderboard(inputs, SHA));
  });
});
