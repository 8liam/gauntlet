import { LeaderboardDataSchema } from '../../lib/leaderboard/leaderboard.schema';
import type { LeaderboardData } from '../../lib/leaderboard/leaderboard.types';

/**
 * The build script writes this file before vite build, and it is gitignored. A glob, unlike a static import,
 * yields nothing when the file is missing, so typecheck and tests work in a fresh checkout.
 */
const generated = import.meta.glob<unknown>('../../generated/leaderboard.data.json', { eager: true, import: 'default' });

export const EMPTY_LEADERBOARD: LeaderboardData = { generatedFrom: null, rows: [] };

/** Validates the bundled data again at runtime. Anything malformed shows as an empty leaderboard. */
export function loadLeaderboard(): LeaderboardData {
  const parsed = LeaderboardDataSchema.safeParse(Object.values(generated)[0]);
  return parsed.success ? parsed.data : EMPTY_LEADERBOARD;
}
