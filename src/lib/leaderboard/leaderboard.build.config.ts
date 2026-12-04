import type { Consistency } from './leaderboard.types';

export const BUILD_MESSAGES = {
  decodeFailed: 'report does not decode',
  checksumMismatch: 'report checksum does not match its contents',
  dateMismatch: (entryDate: string, reportDate: string): string =>
    `entry date ${entryDate} does not match the report date ${reportDate}`,
  logMissing: 'entry names an event log but none was provided',
  logInvalid: 'event log is not a valid run history',
  logMismatch: 'event log does not rebuild the same summary as the report',
  viewportMismatch: (entry: string, log: string): string =>
    `entry viewport ${entry} does not match the run-start viewport ${log}`,
  duplicateRunId: (runId: string, firstEntry: string): string =>
    `run id ${runId} already appears in entry ${firstEntry}`,
  duplicateLog: (firstEntry: string): string => `event log is identical to the log of entry ${firstEntry}`,
  duplicateId: 'duplicate entry id',
  buildThrew: 'could not score or rebuild this entry',
  outputInvalid: 'built leaderboard data failed LeaderboardDataSchema',
} as const;

/** Key order for sorting: newest run first, then id for a stable tie break. */
export const SORT_DATE_DIRECTION = -1;

export const CONSISTENCY_VALUES = {
  withLog: 'log-matches-report',
  withoutLog: 'no-log',
} as const satisfies Record<string, Consistency>;

/** Failure id for problems that belong to the whole build, not one entry. */
export const WHOLE_BUILD_ID = '*';
