import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import { LOOKUP_CODE, LOOKUP_TIMING } from './lookup.config';
import type {
  LookupPlan,
  LookupTimers,
  OpenJudgement,
  SearchScheduler,
  SearchSchedulerOptions,
  TimerHandle,
} from './lookup.types';

export const browserLookupTimers: LookupTimers = {
  setTimer: (callback, delayMs): TimerHandle => setTimeout(callback, delayMs),
  clearTimer: handle => {
    clearTimeout(handle);
  },
};

const ALPHABET_CHARS: readonly string[] = LOOKUP_CODE.alphabet.split('');

/** Remove all whitespace and upper-case, so "k7rm2q " finds K7RM2Q. */
export function normalizeQuery(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

/** Positions that differ. Codes of different lengths are infinitely far apart. */
export function codeDistance(left: string, right: string): number {
  if (left.length !== right.length) return Number.POSITIVE_INFINITY;
  let differing = 0;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) differing += 1;
  }
  return differing;
}

function randomCode(rng: SeededRng): string {
  return Array.from({ length: LOOKUP_CODE.length }, () => rng.pick(ALPHABET_CHARS)).join('');
}

function shuffle<T>(rng: SeededRng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = rng.int(0, index);
    const held = copy[index];
    const other = copy[swap];
    if (held === undefined || other === undefined) continue;
    copy[index] = other;
    copy[swap] = held;
  }
  return copy;
}

function makeDecoy(rng: SeededRng, target: string): string {
  const position = rng.int(0, target.length - 1);
  const original = target.charAt(position);
  const replacement = rng.pick(ALPHABET_CHARS.filter(char => char !== original));
  return `${target.slice(0, position)}${replacement}${target.slice(position + 1)}`;
}

/** One draw sequence per level open. Every code, order and delay seed comes from the run's generator. */
export function createLookupPlan(rng: SeededRng): LookupPlan {
  const target = randomCode(rng);
  const decoy = makeDecoy(rng, target);
  const fillers: string[] = [];
  while (fillers.length < LOOKUP_CODE.fillerCount) {
    const candidate = randomCode(rng);
    const apart = [target, decoy, ...fillers].every(
      code => codeDistance(code, candidate) >= LOOKUP_CODE.minFillerDistance,
    );
    if (apart) fillers.push(candidate);
  }
  return {
    target,
    decoy,
    recent: shuffle(rng, [decoy, ...fillers]),
    catalog: shuffle(rng, [target, decoy, ...fillers]),
  };
}

/** Rows a search returns: near matches of the query, in catalog order. */
export function searchCatalog(plan: LookupPlan, rawQuery: string): readonly string[] {
  const query = normalizeQuery(rawQuery);
  if (query === '') return [];
  return plan.catalog.filter(code => codeDistance(code, query) <= LOOKUP_CODE.nearMatchDistance);
}

export function drawDelayMs(rng: SeededRng): number {
  return rng.int(LOOKUP_TIMING.minDelayMs, LOOKUP_TIMING.maxDelayMs);
}

/**
 * Pass rule. Waiting longer never fails: only opening a row while busy, opening a row
 * that is not the target, or opening the target from results for some other query does.
 */
export function judgeOpen(judgement: OpenJudgement): boolean {
  return (
    !judgement.busy &&
    judgement.list.kind === 'results' &&
    judgement.codeIsTarget &&
    judgement.queryIsTarget
  );
}

/**
 * Debounced search. Busy starts on the first keystroke of a burst, every touch restarts the wait,
 * and an empty query cancels it. Stale rows stay on screen until the results land.
 */
export function createSearchScheduler(options: SearchSchedulerOptions): SearchScheduler {
  const { nextDelayMs, timers, onBusy, onResults, onSignal } = options;
  let busy = false;
  let handle: TimerHandle | null = null;

  const cancel = (): void => {
    if (handle !== null) timers.clearTimer(handle);
    handle = null;
  };

  return {
    touch(rawQuery) {
      const query = normalizeQuery(rawQuery);
      cancel();
      if (query === '') {
        if (busy) {
          busy = false;
          onBusy(false);
        }
        return;
      }
      if (!busy) {
        busy = true;
        onBusy(true);
        onSignal('lookup-busy');
      }
      handle = timers.setTimer(() => {
        handle = null;
        busy = false;
        onBusy(false);
        onResults(query);
        onSignal('lookup-results');
      }, nextDelayMs());
    },
    isBusy: () => busy,
    dispose: cancel,
  };
}
