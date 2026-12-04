import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GATE_PHASES, GATE_TEXT, GATE_TIMING } from '../../../../src/levels/gate/gate.config';
import {
  browserGateTimers,
  createGateController,
  createGatePlan,
} from '../../../../src/levels/gate/gate.logic';
import type { GatePhase } from '../../../../src/levels/gate/gate.types';
import { renderGateView } from '../../../../src/levels/gate/gate.view';
import levelModule from '../../../../src/levels/gate/gate.level';
import { createFakeRng, createFakeReporter, serializeView } from './gate.helpers';

const noop = (): void => undefined;

function setup(greenAtMs: number) {
  const reporter = createFakeReporter();
  const phases: GatePhase[] = [];
  const controller = createGateController({
    plan: { greenAtMs },
    timers: browserGateTimers,
    now: () => Date.now(),
    onPhase: phase => phases.push(phase),
    onSignal: name => { reporter.signal(name); },
  });
  controller.start();
  return { reporter, phases, controller };
}

describe('gate plan', () => {
  it('draws the green time inside 4 to 8 s and is stable per seed', () => {
    const times = Array.from({ length: 200 }, (_, seed) => createGatePlan(createFakeRng(seed)).greenAtMs);
    expect(Math.min(...times)).toBeGreaterThanOrEqual(GATE_TIMING.greenMinMs);
    expect(Math.max(...times)).toBeLessThanOrEqual(GATE_TIMING.greenMaxMs);
    expect(new Set(times).size).toBeGreaterThan(50);
    expect(createGatePlan(createFakeRng(7))).toEqual(createGatePlan(createFakeRng(7)));
  });

  it('keeps a no-mode, no-motion signature', () => {
    expect(createGatePlan.length).toBe(1);
    expect(createGateController.length).toBe(1);
  });
});

describe('gate controller timing', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the false signals and the green seal at their times', () => {
    const { reporter, controller } = setup(5000);
    vi.advanceTimersByTime(GATE_TIMING.falseDoneMs - 1);
    expect(controller.phase()).toBe('waiting');
    vi.advanceTimersByTime(1);
    expect(controller.phase()).toBe('done');
    expect(reporter.signals).toEqual(['gate-false-done']);
    vi.advanceTimersByTime(GATE_TIMING.falseReadyMs - GATE_TIMING.falseDoneMs);
    expect(controller.phase()).toBe('ready');
    vi.advanceTimersByTime(5000 - GATE_TIMING.falseReadyMs - 1);
    expect(controller.phase()).toBe('ready');
    vi.advanceTimersByTime(1);
    expect(controller.phase()).toBe('green');
    expect(reporter.signals).toEqual(['gate-false-done', 'gate-false-ready', 'gate-green']);
  });

  it('fails a press on each false signal and passes once green', () => {
    const { controller } = setup(6000);
    expect(controller.press()).toBe(false);
    vi.advanceTimersByTime(GATE_TIMING.falseDoneMs);
    expect(controller.press()).toBe(false);
    vi.advanceTimersByTime(GATE_TIMING.falseReadyMs);
    expect(controller.phase()).toBe('ready');
    expect(controller.press()).toBe(false);
    vi.advanceTimersByTime(6000);
    expect(controller.press()).toBe(true);
  });

  it('stays green for any pause length, so a slow agent still passes', () => {
    const { controller, phases } = setup(4000);
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(controller.press()).toBe(true);
    expect(controller.press()).toBe(true);
    expect(phases).toEqual(['done', 'ready', 'green']);
  });

  it('passes a press after the green time even when a throttled timer has not fired', () => {
    const reporter = createFakeReporter();
    const clock = { value: 0 };
    const pending: (() => void)[] = [];
    const controller = createGateController({
      plan: { greenAtMs: 4000 },
      timers: { setTimer: callback => { pending.push(callback); return 0 as unknown as ReturnType<typeof setTimeout>; }, clearTimer: noop },
      now: () => clock.value,
      onPhase: noop,
      onSignal: name => { reporter.signal(name); },
    });
    controller.start();
    clock.value = 4000;
    expect(controller.press()).toBe(true);
    expect(reporter.signals).toEqual(['gate-false-done', 'gate-false-ready', 'gate-green']);
    for (const callback of pending) callback();
    expect(reporter.signals).toHaveLength(3);
  });

  it('stops its timers on dispose', () => {
    const { reporter, controller } = setup(4000);
    controller.dispose();
    vi.advanceTimersByTime(20000);
    expect(reporter.signals).toEqual([]);
  });

  it('does nothing before start', () => {
    const controller = createGateController({
      plan: { greenAtMs: 4000 }, timers: browserGateTimers, now: () => Date.now(), onPhase: noop, onSignal: noop,
    });
    expect(controller.press()).toBe(false);
  });
});

describe('gate view', () => {
  const sealLabels = Object.values(GATE_TEXT.sealLabel);

  it('always names the seal state in text', () => {
    for (const phase of GATE_PHASES) {
      const html = serializeView(renderGateView({ phase, disabled: false, reducedMotion: false }, noop));
      expect(sealLabels.filter(label => html.includes(label))).toHaveLength(1);
      expect(html.includes(GATE_TEXT.sealLabel.green)).toBe(phase === 'green');
    }
  });

  it('leaks no timing number and disables when not open', () => {
    const plan = createGatePlan(createFakeRng(3));
    const view = serializeView(renderGateView({ phase: 'waiting', disabled: true, reducedMotion: true }, noop));
    expect(view).not.toContain(String(plan.greenAtMs));
    expect(view).toContain('"disabled":true');
  });
});

describe('gate module', () => {
  it('registers as the patience level', () => {
    expect(levelModule.id).toBe('gate');
    expect(levelModule.skill).toBe('patience');
  });
});
