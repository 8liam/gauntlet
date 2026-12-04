import type { RunEvent, RunLog } from '../../../src/lib/run-log/run-log.types';
import type { RunSummary } from '../../../src/lib/scoring/scoring.types';

export const RUN_ID = '7f3c9a52-1d4e-4b8a-9c3f-2e6d5a1b0c47';
export const SEED = 'A'.repeat(43);
const STAMP = '2026-12-04T01:00:00.000Z';

export function runStartEvent(overrides: Partial<Extract<RunEvent, { type: 'run-start' }>> = {}): RunEvent {
  return {
    type: 'run-start',
    sequence: 1,
    elapsedMs: 0,
    timestamp: STAMP,
    isTrusted: null,
    level: null,
    runId: RUN_ID,
    courseVersion: 'c1',
    mode: 'agent',
    viewport: { width: 1280, height: 800 },
    reducedMotion: false,
    localDate: '2026-12-04',
    userAgent: 'test',
    ...overrides,
  };
}

export function clickEvent(sequence: number): RunEvent {
  return {
    type: 'click', sequence, elapsedMs: sequence * 10, timestamp: STAMP,
    isTrusted: true, level: 'gauge', target: 'button.submit', x: 10, y: 20,
  };
}

export function validLog(): RunLog {
  return { schema: 'gauntlet.run-log', schemaVersion: 1, events: [runStartEvent(), clickEvent(2)] };
}

export function validSummary(overrides: Partial<RunSummary> = {}): RunSummary {
  return {
    course: 'c1',
    mode: 'agent',
    label: '',
    date: '2026-12-04',
    levels: [{ level: 'gauge', outcome: 'pass', attempts: 1, timeMs: 1200, modality: 'pointer' }],
    untrusted: 0,
    actions: 3,
    ...overrides,
  };
}
