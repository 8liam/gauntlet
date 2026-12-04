import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { LEADERBOARD_ENTRY_DIR, LEADERBOARD_OUTPUT } from '../../src/lib/leaderboard/leaderboard.config';
import { LeaderboardDataSchema } from '../../src/lib/leaderboard/leaderboard.schema';
import { notImplemented } from '../../src/utils/not-implemented/not-implemented';
import { ENTRY_FILE_SUFFIX, EMPTY_GENERATED_FROM, OUTPUT_INDENT } from './build-leaderboard.config';

/**
 * Contract-first skeleton. With no entries it writes an empty, valid data module so the site builds.
 * The leaderboard owner fills in the per-entry read, schema parse, decode, log rebuild and write
 * (docs/ARCHITECTURE.md, "Leaderboard build") and calls buildLeaderboard from src/lib/leaderboard.
 */
function main(): void {
  const entryFiles = readdirSync(LEADERBOARD_ENTRY_DIR).filter(name => name.endsWith(ENTRY_FILE_SUFFIX));
  if (entryFiles.length > 0) {
    notImplemented('build-leaderboard entry processing');
  }
  const data = LeaderboardDataSchema.parse({ generatedFrom: EMPTY_GENERATED_FROM, rows: [] });
  mkdirSync(dirname(LEADERBOARD_OUTPUT), { recursive: true });
  writeFileSync(LEADERBOARD_OUTPUT, `${JSON.stringify(data, null, OUTPUT_INDENT)}\n`);
}

main();
