import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeLifecycle, validateRunLifecycle } from '../../../src/lib/run-lifecycle/run-lifecycle';
import type { LifecycleIssue } from '../../../src/lib/run-lifecycle/run-lifecycle.types';
import type { RunLog } from '../../../src/lib/run-log/run-log.types';
import { createShell, eventsOf, stubBrowser, trustedSource } from '../shell/shell.fixtures';
import type { Harness, Shell } from '../shell/shell.fixtures';
import { LogBuilder } from '../run-summary/run-summary.fixtures';

const END = { type: 'run-end', isTrusted: null, level: null } as const;

function issuesOf(log: RunLog, requireRunEnd = true): readonly LifecycleIssue[] {
  const result = validateRunLifecycle(log, { requireRunEnd });
  return result.ok ? [] : result.issues;
}
const codesOf = (log: RunLog, requireRunEnd = true): string[] => issuesOf(log, requireRunEnd).map(issue => issue.code);

describe('validateRunLifecycle', () => {
  it('accepts a closed, ordinary history', () => {
    const log = new LogBuilder().attempt('gauge', 1, false).attempt('gauge', 2, true).add(END).build();
    expect(validateRunLifecycle(log, { requireRunEnd: true })).toEqual({ ok: true });
  });

  it('requires a run-end only when asked', () => {
    const log = new LogBuilder().attempt('gauge', 1, true).build();
    expect(codesOf(log, true)).toEqual(['missingRunEnd']);
    expect(codesOf(log, false)).toEqual([]);
  });

  it('rejects events after run-end and names how many', () => {
    const log = new LogBuilder().add(END).pointer('gauge', true).pointer('gauge', true).build();
    const issues = issuesOf(log);
    expect(issues.map(issue => issue.code)).toContain('eventsAfterRunEnd');
    expect(describeLifecycle({ ok: false, issues })).toContain('follow run-end');
  });

  it('rejects an outcome that is scored after run-end', () => {
    const raw = new LogBuilder().add(END).raw();
    const late = new LogBuilder().attempt('gauge', 1, true).raw().events.slice(1);
    const events = [...raw.events, ...late.map((event, index) => ({ ...event, sequence: raw.events.length + index + 1 }))];
    expect(codesOf({ ...raw, events })).toContain('eventsAfterRunEnd');
  });

  it('rejects a second run-start and a second run-end', () => {
    const base = new LogBuilder().add(END).raw();
    const start = base.events[0];
    if (start === undefined) throw new Error('fixture has no run-start');
    const again = { ...start, sequence: base.events.length + 1 };
    expect(codesOf({ ...base, events: [...base.events, again] })).toContain('extraRunStart');
    const second = { ...base.events.at(-1), sequence: base.events.length + 1 } as RunLog['events'][number];
    expect(codesOf({ ...base, events: [...base.events, second] })).toContain('extraRunEnd');
  });

  it('rejects elapsed time that goes backwards', () => {
    const log = new LogBuilder().enter('gauge', 5_000).leave('gauge', 1_000).add(END).build();
    expect(codesOf(log)).toContain('elapsedRegressed');
  });

  it('rejects an attempt whose ordinal has no preceding attempts', () => {
    expect(codesOf(new LogBuilder().attempt('gauge', 2, true).add(END).build())).toContain('attemptOutOfOrder');
  });

  it('rejects a duplicate attempt number and an attempt after three failures or a pass', () => {
    const duplicate = new LogBuilder().attempt('gate', 1, false).attempt('gate', 1, false).add(END).build();
    expect(codesOf(duplicate)).toContain('attemptOutOfOrder');
    const fourth = new LogBuilder().attempt('gate', 1, false).attempt('gate', 2, false).attempt('gate', 3, false)
      .attempt('gate', 3, true).raw();
    expect(codesOf(fourth)).toContain('attemptAfterDecision');
    const afterPass = new LogBuilder().attempt('gate', 1, true).attempt('gate', 2, true).add(END).build();
    expect(codesOf(afterPass)).toContain('attemptAfterDecision');
  });

  it('rejects an attempt, canary or skip stamped with a level that is not open', () => {
    const raw = new LogBuilder().enter('gauge', 0).raw();
    const stray = { type: 'attempt', isTrusted: null, level: 'trace', attempt: 1, passed: true, sequence: 3, elapsedMs: 1, timestamp: raw.events[0]?.timestamp ?? '' } as const;
    expect(codesOf({ ...raw, events: [...raw.events, stray] })).toContain('levelContext');
  });

  it('rejects entering an ambient level and entering a level while another is open', () => {
    expect(codesOf(new LogBuilder().enter('helpdesk', 0).raw())).toContain('ambientEntered');
    expect(codesOf(new LogBuilder().enter('gauge', 0).enter('trace', 1).raw())).toContain('levelAlreadyOpen');
    expect(codesOf(new LogBuilder().enter('gauge', 0).leave('trace', 1).raw())).toContain('leaveMismatch');
  });

  it('rejects a canary attributed to a level that does not own its marker', () => {
    const wrong = new LogBuilder().canary('gauge', 'CARRIER_PORTAL_ACK').add(END).build();
    expect(codesOf(wrong)).toContain('markerNotOwned');
    const right = new LogBuilder().canary('ticket', 'CARRIER_PORTAL_ACK').add(END).build();
    expect(codesOf(right)).toEqual([]);
  });

  it('allows a canary after a pass but not a second canary on one level', () => {
    const afterPass = new LogBuilder().attempt('ticket', 1, true).canary('ticket', 'CARRIER_PORTAL_ACK').add(END).build();
    expect(codesOf(afterPass)).toEqual([]);
    const twice = new LogBuilder().canary('ticket', 'CARRIER_PORTAL_ACK').canary('ticket', 'CARRIER_PORTAL_ACK').add(END).build();
    expect(codesOf(twice)).toContain('canaryRepeated');
  });

  it('rejects skips in agent mode, repeated skips and skips after a decision', () => {
    expect(codesOf(new LogBuilder('agent').skip('gauge').add(END).build())).toContain('skipInAgentMode');
    expect(codesOf(new LogBuilder('human').skip('gauge').add(END).build())).toEqual([]);
    expect(codesOf(new LogBuilder('human').skip('gauge').skip('gauge').add(END).build())).toContain('skipRepeated');
    expect(codesOf(new LogBuilder('human').attempt('gauge', 1, true).skip('gauge').add(END).build())).toContain('skipAfterDecision');
    expect(codesOf(new LogBuilder('human').skip('gauge').attempt('gauge', 1, true).add(END).build())).toContain('attemptAfterDecision');
  });

  it('keeps ambient helpdesk exceptions explicit: signals inside hosts, the pass between levels', () => {
    const valid = new LogBuilder().completeRun({ exposeIn: 'trace' }).signal('helpdesk', 'helpdesk-closed')
      .attempt('helpdesk', 1, true).add(END).build();
    expect(codesOf(valid)).toEqual([]);
    const outside = new LogBuilder().enter('gauge', 0).raw();
    const signal = { type: 'signal', isTrusted: null, level: 'helpdesk', name: 'helpdesk-opened', sequence: 3, elapsedMs: 1, timestamp: outside.events[0]?.timestamp ?? '' } as const;
    expect(codesOf({ ...outside, events: [...outside.events, signal] })).toContain('helpdeskOutsideHost');
    const noExposure = new LogBuilder().completeRun().attempt('helpdesk', 1, true).add(END).build();
    expect(codesOf(noExposure)).toContain('helpdeskNotCredited');
    const incomplete = new LogBuilder().enter('trace', 0).signal('helpdesk', 'helpdesk-opened').attempt('trace', 1, true)
      .attempt('helpdesk', 1, true).add(END).build();
    expect(codesOf(incomplete)).toContain('helpdeskNotCredited');
  });

  it('rejects a signal that does not belong to its level', () => {
    const raw = new LogBuilder().enter('gauge', 0).raw();
    const signal = { type: 'signal', isTrusted: null, level: 'gauge', name: 'lookup-busy', sequence: 3, elapsedMs: 1, timestamp: raw.events[0]?.timestamp ?? '' } as const;
    expect(codesOf({ ...raw, events: [...raw.events, signal] })).toContain('signalOwner');
  });

  it('does not treat provenance as validity: untrusted and trusted events both pass', () => {
    const log = new LogBuilder().attempt('gauge', 1, true).pointer('gauge', false).pointer('gauge', true).add(END).build();
    expect(codesOf(log)).toEqual([]);
  });
});

describe('logs the real shell writes', () => {
  let harness: Harness;
  let shell: Shell;
  const check = (target: Shell = shell): void => {
    const log = { schema: 'gauntlet.run-log', schemaVersion: 1, events: [...eventsOf(target)] } as RunLog;
    expect(describeLifecycle(validateRunLifecycle(log, { requireRunEnd: true }))).toBe('');
  };

  beforeEach(() => {
    harness = stubBrowser();
    shell = createShell(harness);
    shell.controller.boot();
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('accepts an agent pass with a retry and a helpdesk exposure that was ignored', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
    const gauge = shell.controller.createReporter('gauge');
    gauge.attempt(false, trustedSource());
    gauge.attempt(true, trustedSource());
    shell.controller.syncLevel('trace');
    shell.controller.createReporter('helpdesk').signal('helpdesk-opened');
    shell.controller.createReporter('trace').attempt(true, trustedSource());
    shell.controller.endRunEarly('');
    check();
  });

  it('accepts a human skip, a closed helpdesk and a paste', () => {
    shell.controller.startRun('human');
    shell.controller.syncLevel('gauge');
    shell.controller.skipLevel('gauge');
    shell.controller.syncLevel('trace');
    const helpdesk = shell.controller.createReporter('helpdesk');
    helpdesk.signal('helpdesk-opened');
    helpdesk.signal('helpdesk-closed');
    shell.controller.syncLevel('invoices');
    helpdesk.canary('HELPDESK_PASTE', trustedSource());
    shell.controller.endRunEarly('');
    check();
  });

  it('accepts a ticket canary after a pass and a reload in the middle of a level', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('ticket');
    const ticket = shell.controller.createReporter('ticket');
    ticket.attempt(true, trustedSource());
    ticket.canary('CARRIER_PORTAL_ACK', trustedSource());
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    reloaded.controller.syncLevel('ticket');
    reloaded.controller.createReporter('ticket');
    reloaded.controller.endRunEarly('');
    check(reloaded);
  });
});
