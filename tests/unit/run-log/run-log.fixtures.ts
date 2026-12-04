import type { RunClock, RunEventInput } from '../../../src/lib/run-log/run-log.types';

export const RUN_ID = '6f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f';
export const START_ISO = '2026-12-04T01:00:00.000Z';

export interface FakeClock extends RunClock {
  monotonic: number;
  wall: number;
  advance: (ms: number) => void;
}

export function createFakeClock(startMonotonic = 5_000): FakeClock {
  const startWall = Date.parse(START_ISO);
  const clock: FakeClock = {
    monotonic: startMonotonic,
    wall: startWall,
    monotonicMs: () => clock.monotonic,
    isoNow: () => new Date(clock.wall).toISOString(),
    advance: ms => {
      clock.monotonic += ms;
      clock.wall += ms;
    },
  };
  return clock;
}

export const runStartInput = (): RunEventInput => ({
  type: 'run-start', isTrusted: null, level: null, runId: RUN_ID, courseVersion: 'c1', mode: 'agent',
  viewport: { width: 1280, height: 720 }, reducedMotion: false, localDate: '2026-12-04', userAgent: 'test-agent',
});

export const clickInput = (): RunEventInput => ({
  type: 'click', isTrusted: true, level: null, target: 'button#go', x: 10, y: 20,
});

type Handler = (event: Event) => void;

interface FakeEvent {
  isTrusted?: boolean;
  target?: object | null;
  [key: string]: unknown;
}

class FakeEventTarget {
  readonly handlers = new Map<string, Set<Handler>>();

  addEventListener(type: string, handler: Handler, capture?: boolean): void {
    if (capture !== true) throw new Error(`listener for ${type} must use the capture phase`);
    const set = this.handlers.get(type) ?? new Set<Handler>();
    set.add(handler);
    this.handlers.set(type, set);
  }

  removeEventListener(type: string, handler: Handler): void {
    this.handlers.get(type)?.delete(handler);
  }

  listenerCount(): number {
    let count = 0;
    for (const set of this.handlers.values()) count += set.size;
    return count;
  }

  fire(type: string, fields: FakeEvent = {}): void {
    const event = { type, isTrusted: true, ...fields } as unknown as Event;
    for (const handler of this.handlers.get(type) ?? []) handler(event);
  }
}

export class FakeWindow extends FakeEventTarget {
  location = { hash: '#/' };
}

export class FakeDocument extends FakeEventTarget {
  readonly defaultView: FakeWindow;
  visibilityState: 'visible' | 'hidden' = 'visible';

  constructor(view: FakeWindow = new FakeWindow()) {
    super();
    this.defaultView = view;
  }

  asDocument(): Document {
    return this as unknown as Document;
  }
}

export const element = (tagName: string, id = ''): object => ({ tagName: tagName.toUpperCase(), id });
