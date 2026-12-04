import type { z } from 'zod';
import type { RunLog } from '../run-log/run-log.types';
import type {
  ConsistencySchema, LeaderboardDataSchema, LeaderboardEntrySchema, LeaderboardRowSchema,
} from './leaderboard.schema';

export type LeaderboardEntry = z.infer<typeof LeaderboardEntrySchema>;
export type LeaderboardRow = z.infer<typeof LeaderboardRowSchema>;
export type LeaderboardData = z.infer<typeof LeaderboardDataSchema>;
export type Consistency = z.infer<typeof ConsistencySchema>;

export interface LeaderboardInput {
  readonly entry: LeaderboardEntry;
  /** The parsed event log, when the entry names one. */
  readonly log: RunLog | null;
}

export type LeaderboardFailure = { readonly entryId: string; readonly message: string };

export type LeaderboardBuildResult =
  | { readonly ok: true; readonly data: LeaderboardData }
  | { readonly ok: false; readonly failures: readonly LeaderboardFailure[] };

/**
 * Decodes each report, checks the checksum, rebuilds and compares the log summary, scores each run.
 * Pure: file reading and writing belong to scripts/build-leaderboard.
 */
export type BuildLeaderboard = (
  inputs: readonly LeaderboardInput[],
  generatedFrom: string | null,
) => LeaderboardBuildResult;
