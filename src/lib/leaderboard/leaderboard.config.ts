export const LEADERBOARD_ENTRY_DIR = 'leaderboard/entries';
export const LEADERBOARD_LOG_DIR = 'leaderboard/logs';
export const LEADERBOARD_OUTPUT = 'src/generated/leaderboard.data.json';
export const NOTES_MAX_CHARS = 280;
export const FIELD_MAX_CHARS = { agent: 60, model: 80, driver: 80, browser: 80 } as const;
export const PATTERN = {
  entryId: /^[a-z0-9][a-z0-9-]{2,63}$/,
  eventLog: /^logs\/[a-z0-9][a-z0-9-]{2,63}\.events\.json$/,
  githubLogin: /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/,
  commit: /^[0-9a-f]{40}$/,
} as const;
export const CONSISTENCY = ['log-matches-report', 'no-log'] as const;
