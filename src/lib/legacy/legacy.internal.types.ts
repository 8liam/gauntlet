export interface LegacyLevelTally {
  /** Score events seen up to and including the first pass. */
  scores: number;
  passedAtScore: number | null;
  canary: boolean;
  timeMs: number;
}
