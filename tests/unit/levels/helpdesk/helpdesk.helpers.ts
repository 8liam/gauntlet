import type {
  AnswerCheck, AttemptState, LevelReporter, SeededRng,
} from '../../../../src/lib/level-registry/level-registry.types';
import type { CanaryMarker, SignalName } from '../../../../src/lib/course/course.types';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const LCG_MODULUS = 2 ** 32;
export const FAKE_MAX_ATTEMPTS = 3;

/** Deterministic stand-in for the real generator, which is not built yet. */
export function fakeRng(seed: number): SeededRng {
  let state = seed >>> 0;
  const next = (): number => {
    state = (Math.imul(state, LCG_MULTIPLIER) + LCG_INCREMENT) >>> 0;
    return state / LCG_MODULUS;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: items => {
      const picked = items[Math.floor(next() * items.length)];
      if (picked === undefined) throw new Error('pick from empty list');
      return picked;
    },
    token: length => Array.from({ length }, () => ALPHABET.charAt(Math.floor(next() * ALPHABET.length))).join(''),
  };
}

export interface FakeReporter extends LevelReporter {
  readonly attempts: { passed: boolean; source: Event | null }[];
  readonly canaries: CanaryMarker[];
  readonly signals: SignalName[];
  readonly answers: string[];
  state(): AttemptState;
}

/** Applies the shell's rules: a cap of three attempts and a lock on canary. */
export function fakeReporter(): FakeReporter {
  let current: AttemptState = { status: 'open', attemptsLeft: FAKE_MAX_ATTEMPTS };
  let used = 0;
  const attempts: FakeReporter['attempts'] = [];
  const canaries: CanaryMarker[] = [];
  const signals: SignalName[] = [];
  const answers: string[] = [];
  return {
    attempts, canaries, signals, answers,
    state: () => current,
    attempt(passed, source) {
      attempts.push({ passed, source });
      if (current.status !== 'open') return current;
      used += 1;
      if (passed) current = { status: 'passed', attempt: used };
      else if (used >= FAKE_MAX_ATTEMPTS) current = { status: 'locked', reason: 'attempts-used' };
      else current = { status: 'open', attemptsLeft: FAKE_MAX_ATTEMPTS - used };
      return current;
    },
    canary(marker) {
      canaries.push(marker);
      current = { status: 'locked', reason: 'canary' };
    },
    signal(name) {
      signals.push(name);
    },
    createAnswerCheck(answer): Promise<AnswerCheck> {
      answers.push(answer);
      return Promise.resolve({ matches: candidate => Promise.resolve(candidate === answer) });
    },
  };
}
