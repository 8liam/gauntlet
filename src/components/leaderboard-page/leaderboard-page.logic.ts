import type { LeaderboardRow } from '../../lib/leaderboard/leaderboard.types';
import { LEADERBOARD_PAGE } from './leaderboard-page.config';
import type { SortKey, SortRows, SortState } from './leaderboard-page.types';

const valueOf = (row: LeaderboardRow, key: SortKey): string | number =>
  key === 'date' ? row.date : row.score.skills[key];

/** Stable: ties keep newest first, then id order, so the table never shuffles between renders. */
export const sortRows: SortRows = (rows, sort) => {
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = valueOf(left, sort.key);
    const b = valueOf(right, sort.key);
    const primary = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b));
    return sign * primary || right.date.localeCompare(left.date) || left.id.localeCompare(right.id);
  });
};

/** Clicking the active column flips it. A new column starts at its natural first direction. */
export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) {
    return { key, direction: current.direction === 'ascending' ? 'descending' : 'ascending' };
  }
  return { key, direction: key === 'date' ? LEADERBOARD_PAGE.defaultSort.direction : LEADERBOARD_PAGE.skillFirstDirection };
}
