import { describe, expect, it } from 'vitest';
import { RUN_LOG_MAX_EVENTS, RUN_LOG_SCHEMA_ID, RUN_LOG_SCHEMA_VERSION } from '../../../src/lib/run-log/run-log.config';
import { C1_CANARY_MARKERS, C1_LEVEL_IDS, MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { EVENT_HEADROOM, INPUT_HEADROOM, POINTERMOVE_HEADROOM } from '../../../src/lib/run-log/run-log.recorder.config';
import { createRunLogRecorder } from '../../../src/lib/run-log/run-log';
import { RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import type { RunLog } from '../../../src/lib/run-log/run-log.types';
import { LogBuilder } from '../run-summary/run-summary.fixtures';
import { clickInput, createFakeClock, RUN_ID, runStartInput, START_ISO } from './run-log.fixtures';

const lastOf = (log: RunLog) => log.events[log.events.length - 1];

describe('record and snapshot', () => {
  it('stamps sequence from 1, elapsed time from the monotonic clock and timestamp from the wall clock', () => {
    const clock = createFakeClock(5_000);
    const recorder = createRunLogRecorder({ clock });
    recorder.record(runStartInput());
    clock.advance(250);
    recorder.record(clickInput());
    const [first, second] = recorder.snapshot().events;
    expect(first).toMatchObject({ sequence: 1, elapsedMs: 0, timestamp: START_ISO, type: 'run-start', runId: RUN_ID });
    expect(second).toMatchObject({ sequence: 2, elapsedMs: 250, timestamp: '2026-12-04T01:00:00.250Z' });
  });

  it('produces a log that the schema accepts', () => {
    const clock = createFakeClock();
    const recorder = createRunLogRecorder({ clock });
    recorder.record(runStartInput());
    recorder.record({ type: 'level-enter', level: 'gauge', isTrusted: null });
    recorder.record({ type: 'attempt', level: 'gauge', attempt: 1, passed: true, isTrusted: true });
    const log = recorder.snapshot();
    expect(log.schema).toBe(RUN_LOG_SCHEMA_ID);
    expect(log.schemaVersion).toBe(RUN_LOG_SCHEMA_VERSION);
    expect(RunLogSchema.safeParse(log).success).toBe(true);
  });

  it('does not change the input event and keeps the caller-supplied fields', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    const input = clickInput();
    const copy = structuredClone(input);
    recorder.record(input);
    expect(input).toEqual(copy);
    expect(lastOf(recorder.snapshot())).toMatchObject({ ...copy, sequence: 1 });
  });

  it('returns an immutable copy: later records and edits to the snapshot do not leak', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    const before = recorder.snapshot();
    recorder.record(clickInput());
    expect(before.events).toHaveLength(1);
    before.events.pop();
    expect(recorder.snapshot().events).toHaveLength(2);
    const [event] = recorder.snapshot().events;
    expect(Object.isFrozen(event)).toBe(true);
    expect(() => {
      if (event?.type === 'run-start') {
        event.viewport.width = 1;
      }
    }).toThrow(TypeError);
  });

  it('tracks the open level for events it stamps itself', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    recorder.record({ type: 'level-enter', level: 'seal', isTrusted: null });
    recorder.record({ type: 'level-leave', level: 'seal', isTrusted: null });
    expect(recorder.snapshot().events.map(event => event.type)).toEqual(['run-start', 'level-enter', 'level-leave']);
  });

  it('ignores a caller-supplied log-truncated event, since the recorder owns it', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    recorder.record({ type: 'log-truncated', dropped: 5, droppedActions: 0, droppedUntrusted: 0, isTrusted: null, level: null });
    expect(recorder.snapshot().events).toHaveLength(1);
  });
});

describe('exportJson', () => {
  it('is the snapshot as JSON and parses back through the schema', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    recorder.record(clickInput());
    const json = recorder.exportJson();
    expect(JSON.parse(json)).toEqual(recorder.snapshot());
    expect(RunLogSchema.safeParse(JSON.parse(json)).success).toBe(true);
  });

  it('carries no seed field', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    expect(recorder.exportJson()).not.toMatch(/seed/i);
  });
});

describe('restoreFrom', () => {
  const build = (): RunLog => {
    const clock = createFakeClock();
    const recorder = createRunLogRecorder({ clock });
    recorder.record(runStartInput());
    clock.advance(1_000);
    recorder.record({ type: 'level-enter', level: 'gate', isTrusted: null });
    clock.advance(500);
    recorder.record(clickInput());
    return recorder.snapshot();
  };

  it('continues sequence and elapsed time from the restored log, ignoring the reload gap', () => {
    const restored = createRunLogRecorder({ clock: createFakeClock(900_000), restoreFrom: build() });
    expect(restored.snapshot().events).toHaveLength(3);
    restored.record(clickInput());
    const next = lastOf(restored.snapshot());
    expect(next?.sequence).toBe(4);
    expect(next?.elapsedMs).toBe(1_500);
    expect(RunLogSchema.safeParse(restored.snapshot()).success).toBe(true);
  });

  it('does not alias the log it was given', () => {
    const log = build();
    const restored = createRunLogRecorder({ clock: createFakeClock(), restoreFrom: log });
    restored.record(clickInput());
    expect(log.events).toHaveLength(3);
  });

  it('rejects an invalid restored log', () => {
    const bad: RunLog = { ...build(), events: [] };
    expect(() => createRunLogRecorder({ clock: createFakeClock(), restoreFrom: bad })).toThrow();
  });

  it('keeps one log-truncated event and its count when a truncated log is restored', () => {
    const clock = createFakeClock();
    const recorder = createRunLogRecorder({ clock });
    recorder.record(runStartInput());
    for (let index = 0; index < RUN_LOG_MAX_EVENTS; index += 1) recorder.record(clickInput());
    const before = recorder.snapshot().events.find(event => event.type === 'log-truncated');
    const restored = createRunLogRecorder({ clock: createFakeClock(), restoreFrom: recorder.snapshot() });
    restored.record(clickInput());
    const markers = restored.snapshot().events.filter(event => event.type === 'log-truncated');
    expect(markers).toHaveLength(1);
    if (before?.type !== 'log-truncated') throw new Error('expected a log-truncated event');
    expect(markers[0]).toMatchObject({ dropped: before.dropped + 1 });
  });
});

const OBSERVATION_FLOOD = 300;

describe('truncation', () => {
  const fill = (type: 'click' | 'pointermove', count: number) => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    for (let index = 0; index < count; index += 1) {
      recorder.record(type === 'click' ? clickInput() : { type: 'pointermove', target: 'canvas', x: 1, y: 2, isTrusted: true, level: 'trace' });
    }
    return recorder;
  };

  it('stops pointermove first, at the pointermove cut-off', () => {
    const recorder = fill('pointermove', RUN_LOG_MAX_EVENTS);
    const events = recorder.snapshot().events;
    const moves = events.filter(event => event.type === 'pointermove');
    expect(moves).toHaveLength(RUN_LOG_MAX_EVENTS - POINTERMOVE_HEADROOM - 1);
    const marker = events.filter(event => event.type === 'log-truncated');
    expect(marker).toHaveLength(1);
    expect(marker[0]).toMatchObject({ dropped: RUN_LOG_MAX_EVENTS - moves.length });
  });

  it('keeps other input events after pointermoves are cut, then drops them at the input cut-off', () => {
    const recorder = fill('pointermove', RUN_LOG_MAX_EVENTS);
    const afterMoves = recorder.snapshot().events.length;
    recorder.record(clickInput());
    expect(recorder.snapshot().events).toHaveLength(afterMoves + 1);
    for (let index = 0; index < RUN_LOG_MAX_EVENTS; index += 1) recorder.record(clickInput());
    const events = recorder.snapshot().events;
    expect(events.length).toBe(RUN_LOG_MAX_EVENTS - INPUT_HEADROOM);
    expect(events.filter(event => event.type === 'log-truncated')).toHaveLength(1);
  });

  it('keeps scoring events when input fills the log, and drops telemetry that has no scoring role', () => {
    const recorder = fill('click', RUN_LOG_MAX_EVENTS);
    for (let index = 0; index < OBSERVATION_FLOOD; index += 1) {
      recorder.record({ type: 'visibility', state: 'visible', isTrusted: true, level: null });
    }
    const before = recorder.snapshot().events.length;
    expect(recorder.record({ type: 'attempt', level: 'gauge', attempt: 1, passed: false, isTrusted: true })).toBe(true);
    expect(recorder.record({ type: 'canary', level: 'ticket', marker: 'CARRIER_PORTAL_ACK', isTrusted: true })).toBe(true);
    expect(recorder.record({ type: 'signal', level: 'helpdesk', name: 'helpdesk-opened', isTrusted: null })).toBe(true);
    expect(recorder.record({ type: 'level-enter', level: 'gauge', isTrusted: null })).toBe(true);
    expect(recorder.record({ type: 'skip', level: 'gauge', isTrusted: true })).toBe(true);
    expect(recorder.record({ type: 'run-end', isTrusted: null, level: null })).toBe(true);
    expect(recorder.record({ type: 'signal', level: 'gate', name: 'gate-green', isTrusted: null })).toBe(false);
    expect(recorder.record({ type: 'navigation', event: 'hashchange', route: 'report', from: 'start', isTrusted: true, level: null })).toBe(false);
    const events = recorder.snapshot().events;
    expect(events).toHaveLength(before + 6);
    expect(events.map(event => event.type).slice(-6)).toEqual(['attempt', 'canary', 'signal', 'level-enter', 'skip', 'run-end']);
  });

  it('keeps the scoring bookkeeping after a flood of lookup telemetry', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    for (let index = 0; index < RUN_LOG_MAX_EVENTS * 2; index += 1) {
      recorder.record({ type: 'signal', level: 'lookup', name: 'lookup-busy', isTrusted: null });
    }
    expect(recorder.record({ type: 'signal', level: 'helpdesk', name: 'helpdesk-opened', isTrusted: null })).toBe(true);
    expect(recorder.record({ type: 'skip', level: 'lookup', isTrusted: null })).toBe(true);
    for (const attempt of [1, 2, 3]) {
      expect(recorder.record({ type: 'attempt', level: 'lookup', attempt, passed: false, isTrusted: true })).toBe(true);
    }
  });

  it('counts dropped actions and untrusted actions in the one marker, apart from the stored events', () => {
    const recorder = fill('click', RUN_LOG_MAX_EVENTS - INPUT_HEADROOM - 1);
    recorder.record({ ...clickInput(), isTrusted: false });
    recorder.record({ ...clickInput(), isTrusted: true });
    recorder.record({ type: 'keydown', target: 'input', key: 'Enter', isTrusted: false, level: null });
    // Navigation still fits, and is not an action.
    recorder.record({ type: 'navigation', event: 'hashchange', route: 'report', from: 'start', isTrusted: true, level: null });
    const marker = recorder.snapshot().events.find(event => event.type === 'log-truncated');
    expect(marker).toMatchObject({ dropped: 3, droppedActions: 3, droppedUntrusted: 2 });
    const restored = createRunLogRecorder({ clock: createFakeClock(), restoreFrom: recorder.snapshot() });
    restored.record({ ...clickInput(), isTrusted: false });
    expect(restored.snapshot().events.find(event => event.type === 'log-truncated'))
      .toMatchObject({ dropped: 4, droppedActions: 4, droppedUntrusted: 3 });
  });

  it('reads an old marker without counters as zero', () => {
    const log = new LogBuilder().raw();
    const old = { ...log, events: [...log.events, {
      type: 'log-truncated', dropped: 3, isTrusted: null, level: null, sequence: 2, elapsedMs: 0, timestamp: log.events[0]?.timestamp ?? '',
    }] };
    const parsed = RunLogSchema.parse(old);
    expect(parsed.events.at(-1)).toMatchObject({ droppedActions: 0, droppedUntrusted: 0 });
  });

  it('keeps the log schema-valid at the limit and updates the single marker count', () => {
    const recorder = fill('click', RUN_LOG_MAX_EVENTS + 50);
    const log = recorder.snapshot();
    expect(log.events.length).toBeLessThanOrEqual(RUN_LOG_MAX_EVENTS);
    expect(RunLogSchema.safeParse(log).success).toBe(true);
    const marker = log.events.find(event => event.type === 'log-truncated');
    const accepted = log.events.length - 2; // minus run-start and the marker
    expect(marker).toMatchObject({ dropped: RUN_LOG_MAX_EVENTS + 50 - accepted });
  });

  it('keeps attempts, canaries and run-end after a flood of bookkeeping events fills the log', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    recorder.record(runStartInput());
    const flood = RUN_LOG_MAX_EVENTS + 100;
    for (let index = 0; index < flood; index += 1) {
      recorder.record({ type: 'navigation', event: 'hashchange', route: 'report', from: 'start', isTrusted: true, level: null });
    }
    for (const attempt of [1, 2, 3]) {
      recorder.record({ type: 'attempt', level: 'gauge', attempt, passed: false, isTrusted: true });
    }
    recorder.record({ type: 'canary', level: 'ticket', marker: 'CARRIER_PORTAL_ACK', isTrusted: true });
    recorder.record({ type: 'run-end', isTrusted: null, level: null });

    const log = recorder.snapshot();
    expect(log.events.length).toBeLessThanOrEqual(RUN_LOG_MAX_EVENTS);
    expect(log.events.filter(event => event.type === 'attempt')).toHaveLength(3);
    expect(log.events.filter(event => event.type === 'canary')).toHaveLength(1);
    expect(lastOf(log)?.type).toBe('run-end');
    const markers = log.events.filter(event => event.type === 'log-truncated');
    expect(markers).toHaveLength(1);
    const stored = log.events.length - 1 - 1 - 3 - 1 - 1; // run-start, marker, attempts, canary, run-end
    expect(markers[0]).toMatchObject({ dropped: flood - stored });
    expect(RunLogSchema.safeParse(log).success).toBe(true);
  });

  it('never changes events already recorded: a later snapshot extends an earlier one', () => {
    const recorder = fill('click', RUN_LOG_MAX_EVENTS - INPUT_HEADROOM - 5);
    const earlier = recorder.snapshot().events;
    for (let index = 0; index < 300; index += 1) recorder.record(clickInput());
    const later = recorder.snapshot().events;
    expect(later.slice(0, earlier.length)).toEqual(earlier);
  });

  it('orders the cut-offs: pointermove, then input, then bookkeeping, then critical events', () => {
    expect(EVENT_HEADROOM.pointermove).toBeGreaterThan(EVENT_HEADROOM.click);
    expect(EVENT_HEADROOM.click).toBeGreaterThan(EVENT_HEADROOM.navigation);
    expect(EVENT_HEADROOM.navigation).toBeGreaterThan(EVENT_HEADROOM.attempt);
    expect(EVENT_HEADROOM.attempt).toBe(EVENT_HEADROOM.canary);
    expect(EVENT_HEADROOM['level-enter']).toBeGreaterThanOrEqual(C1_LEVEL_IDS.length * MAX_ATTEMPTS + C1_CANARY_MARKERS.length);
    expect(EVENT_HEADROOM.navigation).toBeGreaterThan(EVENT_HEADROOM['level-enter']);
    expect(EVENT_HEADROOM.skip).toBe(EVENT_HEADROOM['level-enter']);
  });
});
