import { act, cleanup, render, screen } from '@testing-library/preact';
import { options } from 'preact';
import type { FunctionComponent } from 'preact';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import type { LevelId, Mode } from '../../../src/lib/course/course.types';
import type { LevelProps, LevelReporter } from '../../../src/lib/level-registry/level-registry.types';
import { SEED_BYTES } from '../../../src/lib/run-store/run-store.config';
import { createRunStore } from '../../../src/lib/run-store/run-store';
import { createShellController } from '../../../src/lib/shell/shell.controller';
import { useShellSnapshot } from '../../../src/lib/shell/shell.hooks';
import { FIXTURE_SEED_BYTE } from './component.fixtures.config';

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  history.replaceState(null, '', window.location.pathname);
  vi.stubGlobal('matchMedia', vi.fn((media: string) => ({
    media, matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
  // jsdom has no canvas renderer. The tests exercise the markup around each canvas.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

export function createHarness(mode?: Mode) {
  const store = createRunStore();
  const controller = createShellController({ store, attachRecorder: () => () => undefined });
  controller.boot();
  if (mode !== undefined) controller.startRun(mode);
  return { controller, store, events: () => store.recorder()?.snapshot().events ?? [] };
}

export async function mountLevel(
  id: LevelId, Component: FunctionComponent<LevelProps>, reducedMotion = false,
  seedByte = FIXTURE_SEED_BYTE,
) {
  const harness = createHarness();
  const { controller } = harness;
  const randomValues = crypto.getRandomValues.bind(crypto);
  const seed = vi.spyOn(crypto, 'getRandomValues').mockImplementation(array => {
    if (array instanceof Uint8Array && array.length === SEED_BYTES) return array.fill(seedByte);
    return randomValues(array);
  });
  try {
    controller.startRun('human');
  } finally {
    seed.mockRestore();
  }
  controller.syncLevel(id);
  const realReporter = controller.createReporter(id);
  const pending: Promise<unknown>[] = [];
  const track = <T,>(promise: Promise<T>): Promise<T> => {
    pending.push(promise);
    return promise;
  };
  const attempt = vi.fn(realReporter.attempt.bind(realReporter));
  const reporter: LevelReporter = {
    ...realReporter,
    attempt,
    createAnswerCheck: answer => track(realReporter.createAnswerCheck(answer).then(check => ({
      matches: candidate => track(check.matches(candidate)),
    }))),
  };
  const rng = controller.rngFor(id);
  const Mounted: FunctionComponent = () => {
    useShellSnapshot(controller);
    return <Component rng={rng} mode="human" state={controller.levelView(id).state}
      reporter={reporter} reducedMotion={reducedMotion} />;
  };
  const view = render(<Mounted />);
  const flushChecks = async (): Promise<void> => {
    await act(async () => { await Promise.all(pending.splice(0)); });
  };
  await flushChecks();
  return { ...harness, ...view, attempt, flushChecks, rng: () => controller.rngFor(id) };
}

export function button(name: string): HTMLElement {
  return screen.getByRole('button', { name });
}

export function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected fixture value');
  return value;
}

export function attributes(container: Element): string[] {
  return Array.from(container.querySelectorAll('*')).flatMap(element =>
    Array.from(element.attributes, attribute => attribute.value));
}

export function expectHiddenAnswer(container: Element, literal: string): void {
  expect(literal).not.toBe('');
  expect(container.innerHTML).not.toContain(literal);
  expect(attributes(container).some(value => value.includes(literal))).toBe(false);
}

export function expectReadableCode(container: Element, code: string): void {
  expect(container.textContent).toContain(code);
  expect(attributes(container).some(value => value.includes(code))).toBe(false);
}

export async function advance(ms: number): Promise<void> {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

/** jsdom marks dispatched events untrusted. Override only what Preact's handler sees. */
export function atTrustedHandler(eventAction: () => void): void {
  const previous = Object.getOwnPropertyDescriptor(options, 'event');
  options.event = (event: Event): Event => new Proxy(event, {
    get(target, property) {
      if (property === 'isTrusted') return true;
      if (property === 'timeStamp') return performance.now();
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === 'function' ? (...args: unknown[]): unknown => Reflect.apply(value, target, args) : value;
    },
  });
  try {
    eventAction();
  } finally {
    if (previous === undefined) delete options.event;
    else Object.defineProperty(options, 'event', previous);
  }
}
