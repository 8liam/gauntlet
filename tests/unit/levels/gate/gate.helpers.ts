import { vi } from 'vitest';
import type { CanaryMarker, SignalName } from '../../../../src/lib/course/course.types';
import type { AnswerCheck, AttemptState, LevelReporter, SeededRng } from '../../../../src/lib/level-registry/level-registry.types';

/** Deterministic mulberry32 generator, so tests do not depend on the utils owner's RNG. */
export function createFakeRng(seed: number): SeededRng {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    pick: items => {
      const item = items[int(0, items.length - 1)];
      if (item === undefined) throw new Error('pick from empty list');
      return item;
    },
    token: length => Array.from({ length }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[int(0, 31)]).join(''),
  };
}

export interface FakeReporter extends LevelReporter {
  readonly attempts: { readonly passed: boolean; readonly source: Event | null }[];
  readonly signals: SignalName[];
  readonly canaries: CanaryMarker[];
}

/** In-memory reporter. The answer check compares plain strings, which is enough for logic tests. */
export function createFakeReporter(): FakeReporter {
  const attempts: FakeReporter['attempts'] = [];
  const signals: SignalName[] = [];
  const canaries: CanaryMarker[] = [];
  let left = 3;
  return {
    attempts,
    signals,
    canaries,
    attempt: vi.fn((passed: boolean, source: Event | null): AttemptState => {
      attempts.push({ passed, source });
      if (passed) return { status: 'passed', attempt: attempts.length };
      left -= 1;
      return left > 0 ? { status: 'open', attemptsLeft: left } : { status: 'locked', reason: 'attempts-used' };
    }),
    canary: (marker: CanaryMarker) => {
      canaries.push(marker);
    },
    signal: (name: SignalName) => {
      signals.push(name);
    },
    createAnswerCheck: (answer: string): Promise<AnswerCheck> =>
      Promise.resolve({ matches: (candidate: string) => Promise.resolve(candidate === answer) }),
  };
}

/** Serialises a vnode tree without Preact's internal bookkeeping (counters, source locations). */
export function serializeView(view: unknown): string {
  return JSON.stringify(view, (key: string, value: unknown) => (key.startsWith('__') ? undefined : value));
}
