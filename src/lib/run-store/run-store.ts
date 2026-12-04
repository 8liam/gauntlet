import { CURRENT_COURSE, MAX_ATTEMPTS } from '../course/course.config';
import type { LevelId, Mode } from '../course/course.types';
import type { AttemptState } from '../level-registry/level-registry.types';
import { REDUCED_MOTION } from '../human-mode/reduced-motion.config';
import { encodeBase64Url } from '../../utils/base64url/base64url';
import { createRunLogRecorder } from '../run-log/run-log';
import { USER_AGENT_MAX_CHARS } from '../run-log/run-log.config';
import type { RunClock, RunLogRecorder } from '../run-log/run-log.types';
import {
  SEED_BYTES, SESSION_SCHEMA_ID, SESSION_SCHEMA_VERSION, SESSION_STORAGE_KEY,
} from './run-store.config';
import {
  DATE_PART_WIDTH, DATE_SEPARATOR, HEX_BYTE_WIDTH, HEX_RADIX, MIN_VIEWPORT_DIMENSION, MONTH_OFFSET, PAD_CHAR,
  USER_AGENT_FALLBACK, UUID_BYTES, UUID_GROUP_ENDS, UUID_SEPARATOR, UUID_VARIANT_BITS,
  UUID_VARIANT_BYTE, UUID_VARIANT_CLEAR_MASK, UUID_VERSION_BITS, UUID_VERSION_BYTE, UUID_VERSION_CLEAR_MASK,
  YEAR_WIDTH,
} from './run-store.runtime.config';
import { SessionStateSchema } from './run-store.schema';
import type { CreateRunStore, RestoreResult, SessionState } from './run-store.types';

interface ActiveRun {
  readonly runId: string;
  readonly seed: string;
  readonly recorder: RunLogRecorder;
}

const browserClock: RunClock = {
  monotonicMs: () => performance.now(),
  isoNow: () => new Date().toISOString(),
};

const randomBytes = (length: number): Uint8Array => crypto.getRandomValues(new Uint8Array(length));

const toHex = (bytes: Uint8Array): string[] =>
  Array.from(bytes, byte => byte.toString(HEX_RADIX).padStart(HEX_BYTE_WIDTH, PAD_CHAR));

function createRunId(): string {
  const bytes = randomBytes(UUID_BYTES);
  bytes[UUID_VERSION_BYTE] = ((bytes[UUID_VERSION_BYTE] ?? 0) & UUID_VERSION_CLEAR_MASK) | UUID_VERSION_BITS;
  bytes[UUID_VARIANT_BYTE] = ((bytes[UUID_VARIANT_BYTE] ?? 0) & UUID_VARIANT_CLEAR_MASK) | UUID_VARIANT_BITS;
  const hex = toHex(bytes);
  const groups: string[] = [];
  let from = 0;
  for (const end of [...UUID_GROUP_ENDS, UUID_BYTES]) {
    groups.push(hex.slice(from, end).join(''));
    from = end;
  }
  return groups.join(UUID_SEPARATOR);
}

/** 32 random bytes as base64url without padding: the 43 characters SEED_PATTERN expects. */
function createSeed(): string {
  return encodeBase64Url(randomBytes(SEED_BYTES));
}

const pad = (value: number, width: number): string => String(value).padStart(width, PAD_CHAR);

/** The runner's local calendar day, never UTC. */
function localDate(now: Date): string {
  return [
    pad(now.getFullYear(), YEAR_WIDTH),
    pad(now.getMonth() + MONTH_OFFSET, DATE_PART_WIDTH),
    pad(now.getDate(), DATE_PART_WIDTH),
  ].join(DATE_SEPARATOR);
}

/** Session storage can throw on access (blocked storage, sandboxed frames), so every use goes through here. */
function withStorage<T>(action: (storage: Storage) => T, fallback: T): T {
  try {
    return action(globalThis.sessionStorage);
  } catch {
    return fallback;
  }
}

/** Record the same effective preference that the shell uses at run start. */
function prefersReducedMotion(): boolean {
  if (window.matchMedia(REDUCED_MOTION.query).matches) return true;
  try {
    return window.localStorage.getItem(REDUCED_MOTION.storageKey) === REDUCED_MOTION.enabledValue;
  } catch {
    return false;
  }
}

export const createRunStore: CreateRunStore = () => {
  let active: ActiveRun | null = null;

  const toState = (run: ActiveRun): SessionState => ({
    schema: SESSION_SCHEMA_ID,
    schemaVersion: SESSION_SCHEMA_VERSION,
    runId: run.runId,
    seed: run.seed,
    log: run.recorder.snapshot(),
  });

  const current = (): SessionState | null => (active === null ? null : toState(active));

  const persist = (): boolean => {
    const state = current();
    if (state === null) return false;
    try {
      globalThis.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      // A stale copy would restore with fewer attempts than were made, which resets the cap on reload.
      // Losing the run is the safer failure, so drop the old copy.
      withStorage(storage => { storage.removeItem(SESSION_STORAGE_KEY); }, undefined);
      return false;
    }
  };

  const clear = (): void => {
    active = null;
    withStorage(storage => { storage.removeItem(SESSION_STORAGE_KEY); }, undefined);
  };

  const start = (mode: Mode): SessionState => {
    const recorder = createRunLogRecorder({ clock: browserClock });
    const runId = createRunId();
    recorder.record({
      type: 'run-start', isTrusted: null, level: null, runId, courseVersion: CURRENT_COURSE, mode,
      viewport: {
        width: Math.max(MIN_VIEWPORT_DIMENSION, Math.round(window.innerWidth)),
        height: Math.max(MIN_VIEWPORT_DIMENSION, Math.round(window.innerHeight)),
      },
      reducedMotion: prefersReducedMotion(),
      localDate: localDate(new Date()),
      userAgent: (navigator.userAgent || USER_AGENT_FALLBACK).slice(0, USER_AGENT_MAX_CHARS),
    });
    active = { runId, seed: createSeed(), recorder };
    persist();
    return toState(active);
  };

  const restore = (): RestoreResult => {
    const raw = withStorage(storage => storage.getItem(SESSION_STORAGE_KEY), null);
    if (raw === null) return { kind: 'none' };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = undefined;
    }
    const result = SessionStateSchema.safeParse(parsed);
    if (!result.success) {
      clear();
      return { kind: 'discarded' };
    }
    const state = result.data;
    active = {
      runId: state.runId,
      seed: state.seed,
      recorder: createRunLogRecorder({ clock: browserClock, restoreFrom: state.log }),
    };
    return { kind: 'restored', state };
  };

  const attemptState = (level: LevelId): AttemptState => {
    const events = active?.recorder.snapshot().events ?? [];
    let failed = 0;
    let passedOn: number | null = null;
    for (const event of events) {
      if (event.level !== level) continue;
      if (event.type === 'canary') return { status: 'locked', reason: 'canary' };
      if (event.type !== 'attempt') continue;
      if (event.passed) passedOn ??= event.attempt;
      else failed += 1;
    }
    if (passedOn !== null) return { status: 'passed', attempt: passedOn };
    if (failed >= MAX_ATTEMPTS) return { status: 'locked', reason: 'attempts-used' };
    return { status: 'open', attemptsLeft: MAX_ATTEMPTS - failed };
  };

  return { current, recorder: () => active?.recorder ?? null, start, restore, persist, clear, attemptState };
};
