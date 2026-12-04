import { RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import type { RunEvent, RunLog } from '../../../src/lib/run-log/run-log.types';
import { C1_LEVEL_IDS } from '../../../src/lib/course/course.config';
import type { LevelId } from '../../../src/lib/course/course.types';
import type { KeyClass } from '../../../src/lib/run-log/run-log.types';

export const RUN_ID = '3f2b8c1e-9d4a-4e6b-8a7c-1d2e3f4a5b6c';
export const LOCAL_DATE = '2026-12-04';
const TIMESTAMP = '2026-12-03T20:00:00.000Z';

type Distribute<T> = T extends unknown ? Omit<T, 'sequence' | 'elapsedMs' | 'timestamp'> : never;
type EventBody = Distribute<RunEvent>;

/** Builds a log with increasing sequences and the given elapsed time per event. */
const HOST_LEVEL: LevelId = 'trace';
const CONTEXT_FREE = new Set<string>(['run-start', 'run-end', 'level-enter', 'level-leave']);

/**
 * Events that name a level open it first, the way the shell does, so a log built from a few calls is a valid
 * history. Helpdesk signals sit inside a host level and the helpdesk pass sits between levels. Call raw() to
 * get the events exactly as added when a test needs an impossible history.
 */
export class LogBuilder {
  private readonly events: RunEvent[] = [];
  private elapsedMs = 0;
  private open: LevelId | null = null;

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

  private ensureContext(body: EventBody): void {
    if (body.type === 'run-end') this.close();
    if (CONTEXT_FREE.has(body.type) || body.level === null) return;
    if (body.level === 'helpdesk') {
      if (body.type === 'attempt') this.close();
      else if (this.open !== 'trace' && this.open !== 'invoices') {
        this.close();
        this.enter(HOST_LEVEL, this.elapsedMs);
      }
      return;
    }
    if (this.open === body.level) return;
    this.close();
    this.enter(body.level, this.elapsedMs);
  }

  private close(): void {
    if (this.open !== null) this.leave(this.open, this.elapsedMs);
  }

  add(body: EventBody): this {
    this.ensureContext(body);
    return this.addRaw(body);
  }

  addRaw(body: EventBody): this {
    if (body.type === 'level-enter') this.open = body.level;
    else if (body.type === 'level-leave' || body.type === 'run-end') this.open = null;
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
    return this.at(ms).add({ type: 'visibility', isTrusted: null, level: this.open, state });
  }
  pointer(level: LevelId, isTrusted: boolean | null, type: 'pointerdown' | 'click' = 'click'): this {
    return this.add({ type, isTrusted, level, target: 'button', x: 1, y: 1 });
  }
  key(level: LevelId, key: KeyClass, isTrusted: boolean | null = true): this {
    return this.add({ type: 'keydown', isTrusted, level, target: 'input', key });
  }

  /**
   * Passes every playable level on attempt 1. With exposeIn, the helpdesk widget opens inside that host level
   * before its pass. With skip, those levels are skipped instead (human mode only).
   */
  completeRun(options: { readonly exposeIn?: LevelId; readonly skip?: readonly LevelId[] } = {}): this {
    for (const id of C1_LEVEL_IDS) {
      if (id === 'helpdesk') continue;
      if (id === options.exposeIn) {
        this.close();
        this.enter(id, this.elapsedMs);
        this.signal('helpdesk', 'helpdesk-opened');
      }
      if (options.skip?.includes(id) === true) this.skip(id);
      else this.attempt(id, 1, true);
    }
    return this;
  }

  build(): RunLog {
    this.close();
    return RunLogSchema.parse({ schema: 'gauntlet.run-log', schemaVersion: 1, events: this.events });
  }

  /** The raw events, for tests that deliberately break the log's invariants. */
  raw(): RunLog {
    return { schema: 'gauntlet.run-log', schemaVersion: 1, events: [...this.events] };
  }
}
