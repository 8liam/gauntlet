import type { AnswerCheck, AttemptState, LevelReporter, SeededRng } from '../../../../src/lib/level-registry/level-registry.types';

const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const LCG_MODULUS = 2 ** 32;
const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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
      const item = items[Math.floor(next() * items.length)];
      if (item === undefined) throw new Error('pick from empty list');
      return item;
    },
    token: length => Array.from({ length }, () => TOKEN_ALPHABET[Math.floor(next() * TOKEN_ALPHABET.length)]).join(''),
  };
}

export interface FakeReporter extends LevelReporter {
  readonly attempts: boolean[];
  readonly signals: string[];
  readonly checkedAnswers: string[];
}

const MAX_ATTEMPTS = 3;

export function fakeReporter(): FakeReporter {
  const attempts: boolean[] = [];
  const signals: string[] = [];
  const checkedAnswers: string[] = [];
  return {
    attempts,
    signals,
    checkedAnswers,
    attempt(passed): AttemptState {
      attempts.push(passed);
      if (passed) return { status: 'passed', attempt: attempts.length };
      if (attempts.length >= MAX_ATTEMPTS) return { status: 'locked', reason: 'attempts-used' };
      return { status: 'open', attemptsLeft: MAX_ATTEMPTS - attempts.length };
    },
    canary(): void {
      throw new Error('compare has no canary');
    },
    signal(name): void {
      signals.push(name);
    },
    createAnswerCheck(answer): Promise<AnswerCheck> {
      return Promise.resolve({
        matches: candidate => {
          checkedAnswers.push(candidate);
          return Promise.resolve(candidate === answer);
        },
      });
    },
  };
}
