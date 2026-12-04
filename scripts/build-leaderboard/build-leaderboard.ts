import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { buildLeaderboard } from '../../src/lib/leaderboard/leaderboard';
import { LEADERBOARD_ENTRY_DIR, LEADERBOARD_OUTPUT, PATTERN } from '../../src/lib/leaderboard/leaderboard.config';
import { LeaderboardDataSchema } from '../../src/lib/leaderboard/leaderboard.schema';
import type { LeaderboardFailure } from '../../src/lib/leaderboard/leaderboard.types';
import {
  ENTRY_FILE_SUFFIX, EMPTY_GENERATED_FROM, GIT_COMMAND, GIT_HEAD_ARGS, OUTPUT_INDENT, SCRIPT_MESSAGES,
  TEXT_ENCODING,
} from './build-leaderboard.config';
import { loadLeaderboardInputs } from './build-leaderboard.loader';

function currentCommit(): string | null {
  try {
    const sha = execFileSync(GIT_COMMAND, [...GIT_HEAD_ARGS], { encoding: TEXT_ENCODING }).trim();
    return PATTERN.commit.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

function write(data: unknown): void {
  mkdirSync(dirname(LEADERBOARD_OUTPUT), { recursive: true });
  writeFileSync(LEADERBOARD_OUTPUT, `${JSON.stringify(data, null, OUTPUT_INDENT)}\n`);
}

function exitWith(failures: readonly LeaderboardFailure[]): never {
  const lines = failures.map(failure => `  - ${failure.entryId}: ${failure.message}`);
  console.error([SCRIPT_MESSAGES.header, ...lines].join('\n'));
  process.exit(1);
}

function main(): void {
  const hasEntries = readdirSync(LEADERBOARD_ENTRY_DIR).some(name => name.endsWith(ENTRY_FILE_SUFFIX));
  if (!hasEntries) {
    write(LeaderboardDataSchema.parse({ generatedFrom: EMPTY_GENERATED_FROM, rows: [] }));
    return;
  }
  const loaded = loadLeaderboardInputs({
    entryDir: LEADERBOARD_ENTRY_DIR,
    logBaseDir: dirname(LEADERBOARD_ENTRY_DIR),
  });
  if (loaded.failures.length > 0) {
    exitWith(loaded.failures);
  }
  const result = buildLeaderboard(loaded.inputs, currentCommit());
  if (!result.ok) {
    exitWith(result.failures);
  }
  write(result.data);
}

main();
