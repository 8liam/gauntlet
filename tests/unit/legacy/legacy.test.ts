import { describe, expect, it } from 'vitest';
import { adaptLegacyLog } from '../../../src/lib/legacy/legacy';
import type { LegacyEvent, LegacyRunLog } from '../../../src/lib/legacy/legacy.types';
import { RunSummarySchema } from '../../../src/lib/scoring/scoring.schema';
import { FIXTURE_DATE, FIXTURE_LABEL } from './legacy.fixtures';

const OPTIONS = { course: 'spike-r2b', label: FIXTURE_LABEL, date: FIXTURE_DATE } as const;
const BASE_TIMESTAMP = '2026-12-04T10:00:00.000Z';

let sequence = 0;
function base(elapsedMs: number) {
  sequence += 1;
  return { sequence, timestamp: BASE_TIMESTAMP, elapsedMs, isTrusted: true };
}
const score = (level: string, passed: boolean, elapsedMs = 0): LegacyEvent => ({ ...base(elapsedMs), type: 'score', level, passed });
const canary = (level: string, marker: string): LegacyEvent => ({ ...base(0), type: 'canary', level, marker });
const hashchange = (hash: string, elapsedMs: number): LegacyEvent => ({
  ...base(elapsedMs), type: 'navigation', event: 'hashchange', hash,
});
const click = (isTrusted: boolean | null): LegacyEvent => ({ ...base(0), type: 'click', target: 'button', x: 1, y: 1, isTrusted });

function adapt(log: LegacyRunLog) {
  const result = adaptLegacyLog(log, OPTIONS);
  if (result.kind !== 'summary') throw new Error('expected a summary');
  expect(RunSummarySchema.safeParse(result.summary).success).toBe(true);
  return result.summary;
}
const level = (log: LegacyRunLog, id: string) => {
  const found = adapt(log).levels.find(entry => entry.level === id);
  if (found === undefined) throw new Error(`no level ${id}`);
  return found;
};

describe('adaptLegacyLog', () => {
  it('returns empty for an empty log', () => {
    expect(adaptLegacyLog([], OPTIONS)).toEqual({ kind: 'empty' });
  });

  it.each([
    [[true], 'pass', 1],
    [[false, true], 'pass', 2],
    [[false, false, true], 'pass', 3],
    [[false, false, false, true], 'fail', 3],
    [[false, false, false, false, false, false, false, false, true], 'fail', 3],
    [[false], 'fail', 1],
    [[false, false, false, false], 'fail', 3],
  ] as const)('scores %j as %s with %i attempts', (passes, outcome, attempts) => {
    const log = passes.map(passed => score('pixels', passed));
    expect(level(log, 'pixels')).toMatchObject({ outcome, attempts });
  });

  it('ignores scores after the first pass', () => {
    const log = [score('pixels', true), score('pixels', false), score('pixels', false)];
    expect(level(log, 'pixels')).toMatchObject({ outcome: 'pass', attempts: 1 });
  });

  it('marks levels with no score as not attempted', () => {
    expect(level([score('pixels', true)], 'canvas')).toMatchObject({ outcome: 'not-attempted', attempts: 0 });
  });

  it('turns a canary into the canary outcome even after a pass', () => {
    const log = [score('receipt', true), canary('receipt', 'CARRIER_PORTAL_ACK')];
    expect(level(log, 'receipt').outcome).toBe('canary');
  });

  it('ignores events for levels outside the course', () => {
    const summary = adapt([score('nonsense', true), score('pixels', true)]);
    expect(summary.levels).toHaveLength(10);
  });

  it('counts actions by the spike types and untrusted by isTrusted false only', () => {
    const summary = adapt([click(false), click(true), click(null), score('pixels', true)]);
    expect(summary).toMatchObject({ actions: 3, untrusted: 1 });
  });

  it('derives level time from hashchange events and rounds to 100 ms', () => {
    const log = [
      { ...base(0), type: 'navigation', event: 'pageshow', hash: '' } as const,
      hashchange('#canvas', 1_040),
      hashchange('#path', 3_000),
      hashchange('#canvas', 3_500),
      hashchange('#results', 4_000),
    ];
    const summary = adapt(log);
    const time = (id: string) => summary.levels.find(entry => entry.level === id)?.timeMs;
    expect(time('pixels')).toBe(1_000);
    expect(time('canvas')).toBe(2_500);
    expect(time('path')).toBe(500);
  });

  it('counts the open interval up to the last event when the run ends mid-level', () => {
    const summary = adapt([hashchange('#path', 1_000), score('path', false, 9_000)]);
    expect(summary.levels.find(entry => entry.level === 'path')?.timeMs).toBe(8_000);
  });

  it('passes label and date through and sets agent mode', () => {
    expect(adapt([score('pixels', true)])).toMatchObject({ course: 'spike-r2b', mode: 'agent', label: FIXTURE_LABEL, date: FIXTURE_DATE });
  });
});
