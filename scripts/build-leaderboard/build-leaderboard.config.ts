export const ENTRY_FILE_SUFFIX = '.json';
export const EMPTY_GENERATED_FROM = null;
export const OUTPUT_INDENT = 2;
export const TEXT_ENCODING = 'utf8';
export const GIT_COMMAND = 'git';
export const GIT_HEAD_ARGS = ['rev-parse', 'HEAD'] as const;

export const SCRIPT_MESSAGES = {
  header: 'Leaderboard build failed:',
  fileNameMismatch: 'file name must equal <id>.json',
  unreadable: 'cannot read file',
  notJson: 'not valid JSON',
  logUnreadable: 'cannot read the event log',
  logInvalid: 'event log failed RunLogSchema',
  entryInvalid: 'entry failed LeaderboardEntrySchema',
} as const;
