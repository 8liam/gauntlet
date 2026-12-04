export interface LevelTally {
  /** First attempt event per attempt number, in log order. */
  readonly attempts: Map<number, boolean>;
  /** Attempt number of the first passing attempt in log order. */
  firstPassAttempt: number | null;
  canary: boolean;
  skipped: boolean;
  pointer: boolean;
  keyboard: boolean;
  timeMs: number;
}
