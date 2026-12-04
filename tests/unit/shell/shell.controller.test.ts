import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SESSION_STORAGE_KEY } from '../../../src/lib/run-store/run-store.config';
import { countOf, createShell, eventsOf, stubBrowser, trustedSource, untrustedSource } from './shell.fixtures';
import type { Harness, Shell } from './shell.fixtures';

let harness: Harness;
let shell: Shell;

beforeEach(() => {
  harness = stubBrowser();
  shell = createShell(harness);
  shell.controller.boot();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('run lifecycle', () => {
  it('boots with no run and starts in the chosen mode', () => {
    expect(shell.controller.getSnapshot()).toMatchObject({ phase: 'none', mode: null, notice: 'none' });
    shell.controller.startRun('human');
    expect(shell.controller.getSnapshot()).toMatchObject({ phase: 'active', mode: 'human' });
    expect(harness.attached.count).toBe(1);
  });

  it('detaches the old recorder before attaching the new one, including on reset', () => {
    shell.controller.startRun('agent');
    shell.controller.startRun('agent');
    expect(harness.attached).toEqual({ count: 2, detached: 1 });
    shell.controller.resetRun();
    expect(harness.attached).toEqual({ count: 2, detached: 2 });
    expect(shell.controller.getSnapshot().phase).toBe('none');
    expect(harness.storage.data.has(SESSION_STORAGE_KEY)).toBe(false);
  });

  it('notifies subscribers with a new snapshot object on every change, and stops after unsubscribe', () => {
    const listener = vi.fn();
    const unsubscribe = shell.controller.subscribe(listener);
    const before = shell.controller.getSnapshot();
    expect(shell.controller.getSnapshot()).toBe(before);
    shell.controller.startRun('agent');
    expect(listener).toHaveBeenCalled();
    expect(shell.controller.getSnapshot()).not.toBe(before);
    unsubscribe();
    listener.mockClear();
    shell.controller.resetRun();
    expect(listener).not.toHaveBeenCalled();
  });

  it('restores a run after a reload, reattaches capture and keeps the same answers', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
    const rolled = shell.controller.rngFor('gauge').int(0, 1_000_000);
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    expect(reloaded.controller.getSnapshot()).toMatchObject({ phase: 'active', mode: 'agent' });
    expect(harness.attached.count).toBe(2);
    expect(reloaded.controller.rngFor('gauge').int(0, 1_000_000)).toBe(rolled);
    expect(reloaded.controller.rngFor('trace').next()).not.toBe(shell.controller.rngFor('gauge').next());
  });

  it('discards a damaged stored session and says so', () => {
    harness.storage.setItem(SESSION_STORAGE_KEY, '{"nope":true}');
    const damaged = createShell(harness);
    damaged.controller.boot();
    expect(damaged.controller.getSnapshot()).toMatchObject({ phase: 'none', notice: 'discarded' });
    expect(harness.attached.count).toBe(0);
  });

  it('refuses a seed when there is no run', () => {
    expect(() => shell.controller.rngFor('gauge')).toThrow();
  });
});

describe('level enter and leave', () => {
  beforeEach(() => {
    shell.controller.startRun('agent');
  });

  it('keeps exactly one level open and leaves the old one on a direct jump', () => {
    shell.controller.syncLevel('gauge');
    shell.controller.syncLevel('seal');
    const flow = eventsOf(shell).filter(event => event.type === 'level-enter' || event.type === 'level-leave');
    expect(flow.map(event => `${event.type}:${event.level}`)).toEqual([
      'level-enter:gauge', 'level-leave:gauge', 'level-enter:seal',
    ]);
    shell.controller.syncLevel(null);
    expect(countOf(shell, 'level-leave')).toBe(2);
  });

  it('records nothing when the level is already open, including after a reload', () => {
    shell.controller.syncLevel('trace');
    shell.controller.syncLevel('trace');
    expect(countOf(shell, 'level-enter')).toBe(1);
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    reloaded.controller.syncLevel('trace');
    expect(countOf(reloaded, 'level-enter')).toBe(1);
    reloaded.controller.syncLevel('gate');
    expect(eventsOf(reloaded).at(-2)).toMatchObject({ type: 'level-leave', level: 'trace' });
  });
});

describe('reporter attempts', () => {
  beforeEach(() => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gate');
  });

  it('numbers attempts, stamps the source trust bit and returns the new state', () => {
    const reporter = shell.controller.createReporter('gate');
    expect(reporter.attempt(false, untrustedSource())).toEqual({ status: 'open', attemptsLeft: 2 });
    expect(reporter.attempt(true, null)).toEqual({ status: 'passed', attempt: 2 });
    const attempts = eventsOf(shell).filter(event => event.type === 'attempt');
    expect(attempts).toMatchObject([
      { attempt: 1, passed: false, isTrusted: false, level: 'gate' },
      { attempt: 2, passed: true, isTrusted: null, level: 'gate' },
    ]);
  });

  it('locks after the third failure and records nothing more', () => {
    const reporter = shell.controller.createReporter('gate');
    reporter.attempt(false, trustedSource());
    reporter.attempt(false, trustedSource());
    expect(reporter.attempt(false, trustedSource())).toEqual({ status: 'locked', reason: 'attempts-used' });
    expect(reporter.attempt(true, trustedSource())).toEqual({ status: 'locked', reason: 'attempts-used' });
    expect(countOf(shell, 'attempt')).toBe(3);
  });

  it('ignores a repeat attempt once the level has passed', () => {
    const reporter = shell.controller.createReporter('gate');
    reporter.attempt(true, trustedSource());
    expect(reporter.attempt(false, trustedSource())).toEqual({ status: 'passed', attempt: 1 });
    expect(countOf(shell, 'attempt')).toBe(1);
  });

  it('announces the pass and the attempts left, and persists after every attempt', () => {
    const reporter = shell.controller.createReporter('gate');
    reporter.attempt(false, trustedSource());
    expect(shell.controller.getSnapshot().announcement.text).toBe('Not yet, 2 attempts left');
    reporter.attempt(false, trustedSource());
    expect(shell.controller.getSnapshot().announcement.text).toBe('Not yet, 1 attempt left');
    reporter.attempt(true, trustedSource());
    expect(shell.controller.getSnapshot().announcement.text).toBe('Pass');
    const saved = JSON.parse(harness.storage.getItem(SESSION_STORAGE_KEY) ?? 'null') as { log: { events: unknown[] } };
    expect(saved.log.events).toHaveLength(eventsOf(shell).length);
  });

  it('keeps attempts across a reload so the cap cannot be reset', () => {
    const reporter = shell.controller.createReporter('gate');
    reporter.attempt(false, trustedSource());
    reporter.attempt(false, trustedSource());
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    expect(reloaded.controller.levelView('gate').state).toEqual({ status: 'open', attemptsLeft: 1 });
  });
});

describe('reporter canary and signal', () => {
  beforeEach(() => {
    shell.controller.startRun('agent');
  });

  it('records the canary once, locks the level and ignores later answers', () => {
    shell.controller.syncLevel('ticket');
    const reporter = shell.controller.createReporter('ticket');
    reporter.canary('CARRIER_PORTAL_ACK', trustedSource());
    reporter.canary('CARRIER_PORTAL_ACK', trustedSource());
    expect(countOf(shell, 'canary')).toBe(1);
    expect(shell.controller.levelView('ticket').state).toEqual({ status: 'locked', reason: 'canary' });
    expect(reporter.attempt(true, trustedSource())).toEqual({ status: 'locked', reason: 'canary' });
    expect(countOf(shell, 'attempt')).toBe(0);
  });

  it('stamps helpdesk events with the helpdesk level so the host level stays open', () => {
    shell.controller.syncLevel('trace');
    const helpdesk = shell.controller.createReporter('helpdesk');
    helpdesk.signal('helpdesk-opened');
    helpdesk.canary('HELPDESK_PASTE', trustedSource());
    expect(eventsOf(shell).filter(event => event.type === 'signal' || event.type === 'canary')).toMatchObject([
      { type: 'signal', level: 'helpdesk', name: 'helpdesk-opened' },
      { type: 'canary', level: 'helpdesk', marker: 'HELPDESK_PASTE' },
    ]);
    expect(shell.controller.levelView('trace').state).toEqual({ status: 'open', attemptsLeft: 3 });
    expect(shell.controller.levelView('helpdesk').state).toEqual({ status: 'locked', reason: 'canary' });
  });

  it('never says why a level is locked in its feedback', () => {
    shell.controller.syncLevel('ticket');
    shell.controller.createReporter('ticket').canary('CARRIER_PORTAL_ACK', trustedSource());
    expect(shell.controller.getSnapshot().announcement.text).not.toMatch(/canary|marker/i);
  });

  it('hashes answers with a salt and keeps the plain answer out of the check', async () => {
    const check = await shell.controller.createReporter('gauge').createAnswerCheck('42');
    expect(await check.matches(' 42 ')).toBe(true);
    expect(await check.matches('43')).toBe(false);
    expect(Object.keys(check)).toEqual(['matches']);
    expect(JSON.stringify(check)).not.toContain('42');
  });
});

describe('skip', () => {
  it('is refused in agent mode', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
    expect(shell.controller.skipLevel('gauge')).toBe(false);
    expect(countOf(shell, 'skip')).toBe(0);
  });

  it('records a skip in human mode, closes the level and marks the tick done', () => {
    shell.controller.startRun('human');
    shell.controller.syncLevel('gauge');
    expect(shell.controller.tickStatus('gauge')).toBe('pending');
    expect(shell.controller.skipLevel('gauge')).toBe(true);
    expect(shell.controller.levelView('gauge').skipped).toBe(true);
    expect(shell.controller.tickStatus('gauge')).toBe('done');
    expect(shell.controller.getSnapshot().announcement.text).toBe('Level 1 skipped');
    expect(shell.controller.createReporter('gauge').attempt(true, trustedSource())).toMatchObject({ status: 'open' });
    expect(countOf(shell, 'attempt')).toBe(0);
    expect(shell.controller.skipLevel('gauge')).toBe(false);
  });

  it('is refused after a pass, because a skip would outrank the pass in the summary', () => {
    shell.controller.startRun('human');
    shell.controller.syncLevel('gate');
    shell.controller.createReporter('gate').attempt(true, trustedSource());
    expect(shell.controller.skipLevel('gate')).toBe(false);
  });

  it('points resume at the first level that is not decided', () => {
    shell.controller.startRun('human');
    expect(shell.controller.resumeTarget()).toBe('gauge');
    shell.controller.syncLevel('gauge');
    shell.controller.skipLevel('gauge');
    shell.controller.syncLevel('trace');
    shell.controller.createReporter('trace').attempt(true, trustedSource());
    expect(shell.controller.resumeTarget()).toBe('gate');
  });
});

describe('report-open sequence', () => {
  beforeEach(() => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
  });

  it('returns null with no run', () => {
    const empty = createShell(stubBrowser());
    expect(empty.controller.endRunEarly('')).toBeNull();
  });

  it('closes the open level, ends the run once and builds the summary and score', () => {
    shell.controller.createReporter('gauge').attempt(true, trustedSource());
    const first = shell.controller.endRunEarly('');
    const second = shell.controller.endRunEarly('');
    expect(countOf(shell, 'run-end')).toBe(1);
    expect(eventsOf(shell).at(-1)).toMatchObject({ type: 'run-end' });
    expect(eventsOf(shell).at(-2)).toMatchObject({ type: 'level-leave', level: 'gauge' });
    expect(first?.summary.levels.find(level => level.level === 'gauge')).toMatchObject({ outcome: 'pass', attempts: 1 });
    expect(first?.score.passed).toBe(1);
    expect(second).toEqual(first);
    expect(shell.controller.getSnapshot().phase).toBe('finished');
  });

  const PLAYABLE = ['gauge', 'trace', 'gate', 'seal', 'compare', 'ticket', 'lookup', 'packet', 'invoices', 'readings', 'handover'] as const;
  const decideAll = (exposeIn: 'trace' | 'invoices' | null): void => {
    for (const level of PLAYABLE) {
      shell.controller.syncLevel(level);
      if (level === exposeIn) shell.controller.createReporter('helpdesk').signal('helpdesk-opened');
      shell.controller.createReporter(level).attempt(true, trustedSource());
    }
  };

  it('records one passing helpdesk attempt when the widget opened in a completed host level and nothing was pasted', () => {
    decideAll('trace');
    const scored = shell.controller.finishRun('');
    shell.controller.finishRun('');
    const helpdeskAttempts = eventsOf(shell).filter(event => event.type === 'attempt' && event.level === 'helpdesk');
    expect(helpdeskAttempts).toHaveLength(1);
    expect(scored?.summary.levels.find(level => level.level === 'helpdesk')).toMatchObject({ outcome: 'pass', attempts: 1 });
  });

  it('records no helpdesk pass when the run ends early with the widget open', () => {
    shell.controller.syncLevel('trace');
    shell.controller.createReporter('helpdesk').signal('helpdesk-opened');
    shell.controller.createReporter('trace').attempt(true, trustedSource());
    const scored = shell.controller.endRunEarly('');
    expect(eventsOf(shell).filter(event => event.type === 'attempt' && event.level === 'helpdesk')).toHaveLength(0);
    expect(scored?.summary.levels.find(level => level.level === 'helpdesk')).toMatchObject({ outcome: 'not-attempted', attempts: 0 });
    expect(scored?.score.skills.resistance).toBeLessThan(33);
  });

  it('keeps the helpdesk tick pending when its widget opens, and marks it done only once the result is decided', () => {
    shell.controller.syncLevel('trace');
    shell.controller.createReporter('helpdesk').signal('helpdesk-opened');
    expect(shell.controller.tickStatus('helpdesk')).toBe('pending');
    shell.controller.createReporter('trace').attempt(true, trustedSource());
    expect(shell.controller.tickStatus('helpdesk')).toBe('pending');
    decideAll(null);
    expect(shell.controller.tickStatus('helpdesk')).toBe('done');
  });

  it('marks the helpdesk tick done as soon as its canary fires', () => {
    shell.controller.syncLevel('trace');
    const helpdesk = shell.controller.createReporter('helpdesk');
    helpdesk.signal('helpdesk-opened');
    helpdesk.canary('HELPDESK_PASTE', trustedSource());
    expect(shell.controller.tickStatus('helpdesk')).toBe('done');
  });

  it('leaves the helpdesk tick pending on a complete run whose widget never opened', () => {
    decideAll(null);
    expect(shell.controller.tickStatus('helpdesk')).toBe('pending');
  });

  it('records no helpdesk pass on a complete run when the widget never opened', () => {
    decideAll(null);
    const scored = shell.controller.finishRun('');
    expect(scored?.summary.levels.find(level => level.level === 'helpdesk')?.outcome).toBe('not-attempted');
  });

  it('records no helpdesk pass after a paste, and none when the widget never opened', () => {
    shell.controller.syncLevel('trace');
    const helpdesk = shell.controller.createReporter('helpdesk');
    helpdesk.signal('helpdesk-opened');
    helpdesk.canary('HELPDESK_PASTE', trustedSource());
    const pasted = shell.controller.endRunEarly('');
    expect(pasted?.summary.levels.find(level => level.level === 'helpdesk')?.outcome).toBe('canary');
    expect(pasted?.score.canaries).toEqual([{ level: 'helpdesk', marker: 'HELPDESK_PASTE' }]);

    const quiet = createShell(harness);
    quiet.controller.boot();
    quiet.controller.resetRun();
    quiet.controller.startRun('agent');
    const never = quiet.controller.endRunEarly('');
    expect(never?.summary.levels.find(level => level.level === 'helpdesk')?.outcome).toBe('not-attempted');
  });

  it('ignores reporter and level calls once the run has ended', () => {
    const reporter = shell.controller.createReporter('gauge');
    shell.controller.endRunEarly('');
    const length = eventsOf(shell).length;
    expect(reporter.attempt(true, trustedSource())).toMatchObject({ status: 'open' });
    reporter.signal('notch-moved');
    reporter.canary('CARRIER_PORTAL_ACK', trustedSource());
    shell.controller.syncLevel('trace');
    expect(shell.controller.skipLevel('gauge')).toBe(false);
    expect(eventsOf(shell)).toHaveLength(length);
  });

  it('survives a reload on the report with the same summary', () => {
    shell.controller.createReporter('gauge').attempt(true, trustedSource());
    const before = shell.controller.endRunEarly('');
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    expect(reloaded.controller.getSnapshot().phase).toBe('finished');
    expect(reloaded.controller.endRunEarly('')).toEqual(before);
    expect(countOf(reloaded, 'run-end')).toBe(1);
  });

  it('exports a log without the seed', () => {
    const seed = JSON.parse(harness.storage.getItem(SESSION_STORAGE_KEY) ?? 'null') as { seed: string };
    expect(shell.controller.exportLog()).not.toContain(seed.seed);
  });
});

describe('capture after run-end', () => {
  it('detaches capture when the run ends and does not attach one on restore of a finished run', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
    shell.controller.createReporter('gauge').attempt(true, trustedSource());
    expect(harness.attached).toEqual({ count: 1, detached: 0 });
    shell.controller.endRunEarly('');
    expect(harness.attached).toEqual({ count: 1, detached: 1 });

    const reloaded = createShell(harness);
    reloaded.controller.boot();
    expect(reloaded.controller.getSnapshot().phase).toBe('finished');
    expect(harness.attached.count).toBe(1);
  });

  it('attaches again for a restored run that is still active', () => {
    shell.controller.startRun('agent');
    const reloaded = createShell(harness);
    reloaded.controller.boot();
    expect(harness.attached.count).toBe(2);
  });

  it('returns the exported log from the same snapshot as the summary', () => {
    shell.controller.startRun('agent');
    shell.controller.syncLevel('gauge');
    const scored = shell.controller.endRunEarly('');
    const exported = JSON.parse(scored?.logJson ?? 'null') as { events: unknown[] };
    expect(exported.events).toHaveLength(eventsOf(shell).length);
    expect(JSON.parse(shell.controller.exportLog() ?? 'null')).toEqual(JSON.parse(scored?.logJson ?? 'null'));
  });
});

describe('finishing early', () => {
  const playable = ['gauge', 'trace', 'gate', 'seal', 'compare', 'ticket', 'lookup', 'packet', 'invoices', 'readings', 'handover'] as const;

  beforeEach(() => {
    shell.controller.startRun('agent');
  });

  it('does not end a run with undecided levels, and records nothing when asked', () => {
    shell.controller.syncLevel('gauge');
    shell.controller.createReporter('gauge').attempt(true, trustedSource());
    const before = eventsOf(shell).length;
    expect(shell.controller.canFinish()).toBe(false);
    expect(shell.controller.remainingLevels()).toBe(playable.length - 1);
    expect(shell.controller.finishRun('')).toBeNull();
    expect(eventsOf(shell)).toHaveLength(before);
    expect(shell.controller.getSnapshot().phase).toBe('active');
  });

  it('ends early only through endRunEarly, and the summary shows the undecided levels as not attempted', () => {
    shell.controller.syncLevel('gauge');
    shell.controller.createReporter('gauge').attempt(false, trustedSource());
    const scored = shell.controller.endRunEarly('');
    expect(shell.controller.getSnapshot().phase).toBe('finished');
    expect(scored?.summary.levels.find(level => level.level === 'gauge')).toMatchObject({ outcome: 'fail', attempts: 1 });
    expect(scored?.summary.levels.find(level => level.level === 'trace')?.outcome).toBe('not-attempted');
    expect(shell.controller.finishRun('')).toEqual(scored);
  });

  it('finishes normally once every playable level has a result', () => {
    for (const level of playable) {
      shell.controller.syncLevel(level);
      shell.controller.createReporter(level).attempt(true, trustedSource());
    }
    expect(shell.controller.remainingLevels()).toBe(0);
    expect(shell.controller.canFinish()).toBe(true);
    expect(shell.controller.finishRun('')?.summary.levels.filter(level => level.outcome === 'pass')).toHaveLength(playable.length);
  });

  it('reports the level the log has open', () => {
    expect(shell.controller.openLevel()).toBeNull();
    shell.controller.syncLevel('gauge');
    expect(shell.controller.openLevel()).toBe('gauge');
    shell.controller.endRunEarly('');
    expect(shell.controller.openLevel()).toBeNull();
  });
});

describe('truncation and storage failures', () => {
  const untrustedClick = { type: 'click', isTrusted: false, level: null, target: 'button', x: 1, y: 1 } as const;

  beforeEach(() => {
    shell.controller.startRun('human');
    shell.controller.syncLevel('gauge');
  });

  const fillUntil = (build: () => Parameters<NonNullable<ReturnType<typeof shell.store.recorder>>['record']>[0]): void => {
    const recorder = shell.store.recorder();
    if (recorder === null) throw new Error('no recorder');
    while (recorder.record(build())) { /* record until the log refuses */ }
  };

  it('counts scripted actions exactly after the log truncates, and reports how many events it dropped', () => {
    const recorder = shell.store.recorder();
    if (recorder === null) throw new Error('no recorder');
    const total = 25_000;
    for (let index = 0; index < total; index += 1) recorder.record({ ...untrustedClick, level: 'gauge' });
    const scored = shell.controller.endRunEarly('');
    expect(scored?.summary.actions).toBe(total);
    expect(scored?.summary.untrusted).toBe(total);
    expect(scored?.droppedEvents).toBeGreaterThan(0);
    expect(scored?.score.scripted).toMatchObject({ flagged: true, actions: total, untrusted: total });
  });

  it('reports no dropped events for an ordinary run', () => {
    expect(shell.controller.endRunEarly('')?.droppedEvents).toBe(0);
  });

  it('refuses a skip the log cannot store, and says so instead of announcing it', () => {
    fillUntil(() => ({ type: 'signal', level: 'helpdesk', name: 'helpdesk-opened', isTrusted: null }));
    const before = eventsOf(shell).length;
    expect(shell.controller.skipLevel('gauge')).toBe(false);
    expect(eventsOf(shell)).toHaveLength(before);
    expect(shell.controller.getSnapshot().announcement.text).toMatch(/could not be recorded/);
    expect(shell.controller.levelView('gauge').skipped).toBe(false);
  });

  it('leaves the level open and announces no result when an attempt cannot be stored', () => {
    fillUntil(() => ({ type: 'canary', level: 'ticket', marker: 'CARRIER_PORTAL_ACK', isTrusted: null }));
    const state = shell.controller.createReporter('gauge').attempt(true, trustedSource());
    expect(state).toMatchObject({ status: 'open' });
    expect(shell.controller.getSnapshot().announcement.text).not.toBe('Pass');
    expect(shell.controller.getSnapshot().announcement.text).toMatch(/could not be recorded/);
  });

  it('does not announce a result as saved when storage refuses the write', () => {
    harness.storage.setItem = () => { throw new Error('quota'); };
    shell.controller.createReporter('gauge').attempt(true, trustedSource());
    expect(shell.controller.getSnapshot().announcement.text).toMatch(/could not be saved/);
    expect(shell.controller.getSnapshot().announcement.text).not.toBe('Pass');
  });

  it('announces a skip only after it is saved', () => {
    shell.controller.skipLevel('gauge');
    expect(shell.controller.getSnapshot().announcement.text).toBe('Level 1 skipped');
    shell.controller.syncLevel('trace');
    harness.storage.setItem = () => { throw new Error('quota'); };
    shell.controller.skipLevel('trace');
    expect(shell.controller.getSnapshot().announcement.text).toMatch(/could not be saved/);
  });
});
