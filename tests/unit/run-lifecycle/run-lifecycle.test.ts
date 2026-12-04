import { describe, expect, it } from 'vitest';
import { eventsAfterRunEnd, terminalBoundaryIssue } from '../../../src/lib/run-lifecycle/run-lifecycle';
import { LogBuilder } from '../run-summary/run-summary.fixtures';

describe('terminal boundary', () => {
  it('accepts a log that ends on run-end and a log that has not ended', () => {
    const closed = new LogBuilder().add({ type: 'run-end', isTrusted: null, level: null }).build();
    const open = new LogBuilder().build();
    expect(terminalBoundaryIssue(closed.events)).toBeNull();
    expect(terminalBoundaryIssue(open.events)).toBeNull();
  });

  it('counts and names every event after run-end', () => {
    const log = new LogBuilder()
      .add({ type: 'run-end', isTrusted: null, level: null })
      .pointer('gauge', true, 'pointerdown')
      .pointer('gauge', true, 'click')
      .build();
    expect(eventsAfterRunEnd(log.events)).toBe(2);
    expect(terminalBoundaryIssue(log.events)).toContain('2 events follow run-end');
  });
});
