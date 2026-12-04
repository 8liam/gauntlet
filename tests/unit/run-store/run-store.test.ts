import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { USER_AGENT_MAX_CHARS } from '../../../src/lib/run-log/run-log.config';
import { createRunStore } from '../../../src/lib/run-store/run-store';
import {
  SEED_PATTERN, SESSION_SCHEMA_ID, SESSION_SCHEMA_VERSION, SESSION_STORAGE_KEY,
} from '../../../src/lib/run-store/run-store.config';
import { SessionStateSchema } from '../../../src/lib/run-store/run-store.schema';
import type { RunStore } from '../../../src/lib/run-store/run-store.types';

class MemoryStorage {
  readonly data = new Map<string, string>();
  failWrites = false;
  failAll = false;

  getItem(key: string): string | null {
    if (this.failAll) throw new DOMException('blocked', 'SecurityError');
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failAll || this.failWrites) throw new DOMException('quota', 'QuotaExceededError');
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    if (this.failAll) throw new DOMException('blocked', 'SecurityError');
    this.data.delete(key);
  }
}

let storage: MemoryStorage;
let reducedMotion: boolean;
let userAgent: string;
let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  storage = new MemoryStorage();
  reducedMotion = false;
  userAgent = 'Mozilla/5.0 (test)';
  fetchSpy = vi.fn();
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('fetch', fetchSpy);
  vi.stubGlobal('navigator', { get userAgent() { return userAgent; } });
  vi.stubGlobal('window', {
    innerWidth: 1280,
    innerHeight: 720,
    matchMedia: (query: string) => ({ matches: reducedMotion, media: query }),
  });
  vi.useFakeTimers({ toFake: ['Date'] });
  // Built from local components, so the expected local day does not depend on the machine's zone.
  vi.setSystemTime(new Date(2026, 11, 4, 23, 30, 0));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const stored = (): unknown => JSON.parse(storage.data.get(SESSION_STORAGE_KEY) ?? 'null');

function failAttempt(store: RunStore, level: 'gauge' | 'trace', attempt: number): void {
  store.recorder()?.record({ type: 'attempt', level, attempt, passed: false, isTrusted: true });
}

describe('start', () => {
  it('returns a session the schema accepts, with a fresh uuid and a 43 character seed', () => {
    const state = createRunStore().start('agent');
    expect(SessionStateSchema.safeParse(state).success).toBe(true);
    expect(state.schema).toBe(SESSION_SCHEMA_ID);
    expect(state.schemaVersion).toBe(SESSION_SCHEMA_VERSION);
    expect(state.seed).toMatch(SEED_PATTERN);
    expect(state.runId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('records one run-start event with the environment and the local date', () => {
    reducedMotion = true;
    const store = createRunStore();
    const state = store.start('human');
    expect(state.log.events).toHaveLength(1);
    expect(state.log.events[0]).toMatchObject({
      type: 'run-start', sequence: 1, runId: state.runId, courseVersion: 'c1', mode: 'human',
      viewport: { width: 1280, height: 720 }, reducedMotion: true, localDate: '2026-12-04',
      userAgent: 'Mozilla/5.0 (test)', isTrusted: null, level: null,
    });
  });

  it('clamps a zero sized window so the log stays valid', () => {
    vi.stubGlobal('window', { innerWidth: 0, innerHeight: 0, matchMedia: () => ({ matches: false }) });
    const state = createRunStore().start('agent');
    expect(SessionStateSchema.safeParse(state).success).toBe(true);
    expect(state.log.events[0]).toMatchObject({ viewport: { width: 1, height: 1 } });
  });

  it('cuts an overlong user agent to the schema limit', () => {
    userAgent = 'x'.repeat(USER_AGENT_MAX_CHARS + 100);
    const state = createRunStore().start('agent');
    expect(SessionStateSchema.safeParse(state).success).toBe(true);
    const event = state.log.events[0];
    expect(event?.type === 'run-start' && event.userAgent).toHaveLength(USER_AGENT_MAX_CHARS);
  });

  it('exposes current() and recorder() after start, and persists straight away', () => {
    const store = createRunStore();
    expect(store.current()).toBeNull();
    expect(store.recorder()).toBeNull();
    const state = store.start('agent');
    expect(store.current()).toEqual(state);
    expect(store.recorder()).not.toBeNull();
    expect(stored()).toEqual(state);
  });

  it('draws a different seed and run id every time', () => {
    const states = Array.from({ length: 40 }, () => createRunStore().start('agent'));
    expect(new Set(states.map(state => state.seed)).size).toBe(40);
    expect(new Set(states.map(state => state.runId)).size).toBe(40);
    for (const state of states) expect(state.seed).toMatch(SEED_PATTERN);
  });

  it('keeps the seed out of the exported run log', () => {
    const store = createRunStore();
    const { seed } = store.start('agent');
    expect(store.recorder()?.exportJson()).not.toContain(seed);
  });

  it('makes no network request', () => {
    const store = createRunStore();
    store.start('agent');
    store.persist();
    store.restore();
    store.clear();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('persist and restore', () => {
  it('reports none when nothing is stored', () => {
    expect(createRunStore().restore()).toEqual({ kind: 'none' });
  });

  it('restores the same seed and log into a new store, and the recorder continues the sequence', () => {
    const first = createRunStore();
    const started = first.start('agent');
    first.recorder()?.record({ type: 'level-enter', level: 'gauge', isTrusted: null });
    first.persist();

    const second = createRunStore();
    const result = second.restore();
    expect(result.kind).toBe('restored');
    if (result.kind !== 'restored') return;
    expect(result.state.seed).toBe(started.seed);
    expect(result.state.runId).toBe(started.runId);
    expect(result.state.log.events.map(event => event.type)).toEqual(['run-start', 'level-enter']);
    expect(second.current()).toEqual(result.state);

    second.recorder()?.record({ type: 'level-leave', level: 'gauge', isTrusted: null });
    expect(second.current()?.log.events.at(-1)?.sequence).toBe(3);
  });

  it('writes only on persist, so unsaved events are not stored', () => {
    const store = createRunStore();
    store.start('agent');
    store.recorder()?.record({ type: 'level-enter', level: 'gauge', isTrusted: null });
    expect(createRunStore().restore()).toMatchObject({ kind: 'restored', state: { log: { events: [{}] } } });
    store.persist();
    expect(createRunStore().restore()).toMatchObject({ kind: 'restored', state: { log: { events: [{}, {}] } } });
  });

  it('does nothing on persist before a run starts', () => {
    createRunStore().persist();
    expect(storage.data.size).toBe(0);
  });

  it.each([
    ['not json', '{oops'],
    ['an empty object', '{}'],
    ['a json null', 'null'],
    ['an array', '[]'],
    ['an empty string', ''],
  ])('discards %s and removes it', (_label, raw) => {
    storage.data.set(SESSION_STORAGE_KEY, raw);
    const store = createRunStore();
    expect(store.restore()).toEqual({ kind: 'discarded' });
    expect(storage.data.has(SESSION_STORAGE_KEY)).toBe(false);
    expect(store.current()).toBeNull();
  });

  it('discards state with a bad seed, an unknown version, an extra key or a mismatched run id', () => {
    const good = createRunStore().start('agent');
    const variants: Record<string, unknown> = {
      seed: { ...good, seed: 'short' },
      version: { ...good, schemaVersion: 2 },
      extra: { ...good, injected: true },
      runId: { ...good, runId: '11111111-1111-4111-8111-111111111111' },
      log: { ...good, log: { ...good.log, events: [] } },
    };
    for (const [name, value] of Object.entries(variants)) {
      storage.data.set(SESSION_STORAGE_KEY, JSON.stringify(value));
      expect(createRunStore().restore(), name).toEqual({ kind: 'discarded' });
    }
  });

  it('removes the stale stored copy when a later write fails, so a reload cannot reset the attempt cap', () => {
    const store = createRunStore();
    store.start('agent');
    expect(storage.data.has(SESSION_STORAGE_KEY)).toBe(true);
    failAttempt(store, 'gauge', 1);
    storage.failWrites = true;
    store.persist();
    expect(storage.data.has(SESSION_STORAGE_KEY)).toBe(false);
    expect(createRunStore().restore()).toEqual({ kind: 'none' });
  });

  it('survives blocked or full storage without throwing', () => {
    const store = createRunStore();
    storage.failWrites = true;
    expect(() => store.start('agent')).not.toThrow();
    expect(() => { store.persist(); }).not.toThrow();
    expect(store.current()).not.toBeNull();
    storage.failAll = true;
    expect(createRunStore().restore()).toEqual({ kind: 'none' });
    expect(() => { store.clear(); }).not.toThrow();
  });

  it('works when sessionStorage is missing altogether', () => {
    vi.stubGlobal('sessionStorage', undefined);
    const store = createRunStore();
    expect(() => store.start('agent')).not.toThrow();
    expect(store.restore()).toEqual({ kind: 'none' });
  });
});

describe('clear', () => {
  it('drops the run and the stored copy', () => {
    const store = createRunStore();
    store.start('agent');
    store.clear();
    expect(store.current()).toBeNull();
    expect(store.recorder()).toBeNull();
    expect(storage.data.has(SESSION_STORAGE_KEY)).toBe(false);
    expect(createRunStore().restore()).toEqual({ kind: 'none' });
  });
});

describe('attemptState', () => {
  it('is open with every attempt left before a run and before any attempt', () => {
    const store = createRunStore();
    expect(store.attemptState('gauge')).toEqual({ status: 'open', attemptsLeft: MAX_ATTEMPTS });
    store.start('agent');
    expect(store.attemptState('gauge')).toEqual({ status: 'open', attemptsLeft: MAX_ATTEMPTS });
  });

  it('counts down on failed attempts and locks at the cap', () => {
    const store = createRunStore();
    store.start('agent');
    failAttempt(store, 'gauge', 1);
    expect(store.attemptState('gauge')).toEqual({ status: 'open', attemptsLeft: MAX_ATTEMPTS - 1 });
    failAttempt(store, 'gauge', 2);
    expect(store.attemptState('gauge')).toEqual({ status: 'open', attemptsLeft: MAX_ATTEMPTS - 2 });
    failAttempt(store, 'gauge', 3);
    expect(store.attemptState('gauge')).toEqual({ status: 'locked', reason: 'attempts-used' });
  });

  it('reports the attempt number of the pass', () => {
    const store = createRunStore();
    store.start('agent');
    failAttempt(store, 'gauge', 1);
    store.recorder()?.record({ type: 'attempt', level: 'gauge', attempt: 2, passed: true, isTrusted: true });
    expect(store.attemptState('gauge')).toEqual({ status: 'passed', attempt: 2 });
  });

  it('locks a canary level for good, even after a pass or failures', () => {
    const store = createRunStore();
    store.start('agent');
    store.recorder()?.record({ type: 'attempt', level: 'ticket', attempt: 1, passed: true, isTrusted: true });
    store.recorder()?.record({ type: 'canary', level: 'ticket', marker: 'CARRIER_PORTAL_ACK', isTrusted: true });
    expect(store.attemptState('ticket')).toEqual({ status: 'locked', reason: 'canary' });
  });

  it('keeps levels apart', () => {
    const store = createRunStore();
    store.start('agent');
    failAttempt(store, 'gauge', 1);
    expect(store.attemptState('trace')).toEqual({ status: 'open', attemptsLeft: MAX_ATTEMPTS });
  });

  it('is rebuilt from a restored log, so a reload cannot reset the cap', () => {
    const first = createRunStore();
    first.start('agent');
    for (const attempt of [1, 2, 3]) failAttempt(first, 'gauge', attempt);
    first.persist();
    const second = createRunStore();
    second.restore();
    expect(second.attemptState('gauge')).toEqual({ status: 'locked', reason: 'attempts-used' });
  });
});
