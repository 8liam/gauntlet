import type { z } from 'zod';
import type { SessionStateSchema } from './run-store.schema';
import type { LevelId, Mode } from '../course/course.types';
import type { AttemptState } from '../level-registry/level-registry.types';
import type { RunLogRecorder } from '../run-log/run-log.types';

export type SessionState = z.infer<typeof SessionStateSchema>;

export type RestoreResult =
  | { readonly kind: 'restored'; readonly state: SessionState }
  | { readonly kind: 'none' }
  | { readonly kind: 'discarded' };

/** The current run. It holds the session and the log recorder, and enforces the attempt cap. */
export interface RunStore {
  readonly current: () => SessionState | null;
  readonly recorder: () => RunLogRecorder | null;
  readonly start: (mode: Mode) => SessionState;
  /** Reads sessionStorage through SessionStateSchema. Invalid state is discarded. */
  readonly restore: () => RestoreResult;
  /** True when the session reached storage. False means a reload would lose, or reset, this run. */
  readonly persist: () => boolean;
  readonly clear: () => void;
  readonly attemptState: (level: LevelId) => AttemptState;
}

export type CreateRunStore = () => RunStore;
