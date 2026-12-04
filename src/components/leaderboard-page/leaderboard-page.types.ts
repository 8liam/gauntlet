import type { SkillId } from '../../lib/course/course.types';
import type { LeaderboardData, LeaderboardRow } from '../../lib/leaderboard/leaderboard.types';

export interface LeaderboardPageProps {
  /** Defaults to the data module the build writes. Tests pass fixtures. */
  readonly data?: LeaderboardData;
}

export type SortKey = 'date' | SkillId;
export type SortDirection = 'ascending' | 'descending';

export interface SortState {
  readonly key: SortKey;
  readonly direction: SortDirection;
}

export type SortRows = (rows: readonly LeaderboardRow[], sort: SortState) => readonly LeaderboardRow[];
