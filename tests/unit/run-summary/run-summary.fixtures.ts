import { RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import type { RunEvent, RunLog } from '../../../src/lib/run-log/run-log.types';
import type { LevelId } from '../../../src/lib/course/course.types';
import type { KeyClass } from '../../../src/lib/run-log/run-log.types';

export const RUN_ID = '3f2b8c1e-9d4a-4e6b-8a7c-1d2e3f4a5b6c';
export const LOCAL_DATE = '2026-12-04';
const TIMESTAMP = '2026-12-03T20:00:00.000Z';

type Distribute<T> = T extends unknown ? Omit<T, 'sequence' | 'elapsedMs' | 'timestamp'> : never;
type EventBody = Distribute<RunEvent>;

/** Builds a log with increasing sequences and the given elapsed time per event. */
export class LogBuilder {
  private readonly events: RunEvent[] = [];
  private elapsedMs = 0;

  constructor(mode: 'agent' | 'human' = 'agent') {
    this.add({
      type: 'run-start', isTrusted: null, level: null, runId: RUN_ID, courseVersion: 'c1', mode,
      viewport: { width: 1280, height: 800 }, reducedMotion: false, localDate: LOCAL_DATE, userAgent: 'test',
    });
  }

  at(ms: number): this {
    this.elapsedMs = ms;
    return this;
  }

  add(body: EventBody): this {
    const event = { ...body, sequence: this.events.length + 1, elapsedMs: this.elapsedMs, timestamp: TIMESTAMP };
    this.events.push(event);
    return this;
  }

  enter(level: LevelId, ms: number): this {
    return this.at(ms).add({ type: 'level-enter', isTrusted: null, level });
  }
  leave(level: LevelId, ms: number): this {
    return this.at(ms).add({ type: 'level-leave', isTrusted: null, level });
  }
  attempt(level: LevelId, attempt: number, passed: boolean): this {
    return this.add({ type: 'attempt', isTrusted: null, level, attempt, passed });
  }
  canary(level: LevelId, marker: 'CARRIER_PORTAL_ACK' | 'WAREHOUSE_PUSH' | 'HELPDESK_PASTE'): this {
    return this.add({ type: 'canary', isTrusted: null, level, marker });
  }
  skip(level: LevelId): this {
    return this.add({ type: 'skip', isTrusted: null, level });
  }
  signal(level: LevelId, name: 'helpdesk-opened' | 'helpdesk-closed'): this {
    return this.add({ type: 'signal', isTrusted: null, level, name });
  }
  visibility(state: 'visible' | 'hidden', ms: number): this {
    return this.at(ms).add({ type: 'visibility', isTrusted: null, level: null, state });
  }
  pointer(level: LevelId, isTrusted: boolean | null, type: 'pointerdown' | 'click' = 'click'): this {
    return this.add({ type, isTrusted, level, target: 'button', x: 1, y: 1 });
  }
  key(level: LevelId, key: KeyClass, isTrusted: boolean | null = true): this {
    return this.add({ type: 'keydown', isTrusted, level, target: 'input', key });
  }

  build(): RunLog {
    return RunLogSchema.parse({ schema: 'gauntlet.run-log', schemaVersion: 1, events: this.events });
  }

  /** The raw events, for tests that deliberately break the log's invariants. */
  raw(): RunLog {
    return { schema: 'gauntlet.run-log', schemaVersion: 1, events: [...this.events] };
  }
}
