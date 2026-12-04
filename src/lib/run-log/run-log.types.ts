import type { z } from 'zod';
import type { KeyClassSchema, RouteNameSchema, RunEventSchema, RunLogSchema } from './run-log.schema';

export type KeyClass = z.infer<typeof KeyClassSchema>;
export type RouteName = z.infer<typeof RouteNameSchema>;
export type RunEvent = z.infer<typeof RunEventSchema>;
export type RunEventType = RunEvent['type'];
export type RunLog = z.infer<typeof RunLogSchema>;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** What a caller hands the recorder. The recorder stamps sequence, elapsed time and timestamp. */
export type RunEventInput = DistributiveOmit<RunEvent, 'sequence' | 'elapsedMs' | 'timestamp'>;

/** Time source, injected so the recorder is testable without real clocks. */
export interface RunClock {
  /** Monotonic milliseconds, as from performance.now(). */
  readonly monotonicMs: () => number;
  /** Wall clock as an ISO 8601 instant. */
  readonly isoNow: () => string;
}

export interface RunLogRecorderOptions {
  readonly clock: RunClock;
  /** Events restored from a reloaded session. Sequence and elapsed time continue from them. */
  readonly restoreFrom?: RunLog;
}

export interface RunLogRecorder {
  /** True when the event was stored. False when truncation dropped it, or for a caller-supplied log-truncated. */
  readonly record: (event: RunEventInput) => boolean;
  /** Immutable copy of the log so far, truncation rules applied. */
  readonly snapshot: () => RunLog;
  /** Installs the capture-phase document listeners. Returns the detach function. */
  readonly attach: (target: Document) => () => void;
  /** The exported run log JSON. Never contains typed characters or the seed. */
  readonly exportJson: () => string;
}

export type CreateRunLogRecorder = (options: RunLogRecorderOptions) => RunLogRecorder;
