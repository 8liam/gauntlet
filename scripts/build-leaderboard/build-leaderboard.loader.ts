import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'zod';
import { LeaderboardEntrySchema } from '../../src/lib/leaderboard/leaderboard.schema';
import type { LeaderboardFailure, LeaderboardInput } from '../../src/lib/leaderboard/leaderboard.types';
import { describeLifecycle, validateRunLifecycle } from '../../src/lib/run-lifecycle/run-lifecycle';
import { RunLogSchema } from '../../src/lib/run-log/run-log.schema';
import { ENTRY_FILE_SUFFIX, SCRIPT_MESSAGES, TEXT_ENCODING } from './build-leaderboard.config';

export interface LoadedInputs {
  readonly inputs: readonly LeaderboardInput[];
  readonly failures: readonly LeaderboardFailure[];
}

export interface LoaderPaths {
  /** Directory holding <id>.json entries. */
  readonly entryDir: string;
  /** Directory that an entry's eventLog path is relative to. */
  readonly logBaseDir: string;
}

const describeIssues = (error: z.ZodError): string =>
  error.issues.map(issue => `${issue.path.join('.') || '(root)'}: ${issue.message}`).join('; ');

type Parsed = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly message: string };

function readJson(path: string): Parsed {
  let text: string;
  try {
    text = readFileSync(path, TEXT_ENCODING);
  } catch {
    return { ok: false, message: SCRIPT_MESSAGES.unreadable };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, message: SCRIPT_MESSAGES.notJson };
  }
}

/** Reads and schema-checks every entry and its log. Collects all problems instead of stopping at the first. */
export function loadLeaderboardInputs(paths: LoaderPaths): LoadedInputs {
  const inputs: LeaderboardInput[] = [];
  const failures: LeaderboardFailure[] = [];
  const names = readdirSync(paths.entryDir)
    .filter(name => name.endsWith(ENTRY_FILE_SUFFIX))
    .sort((left, right) => left.localeCompare(right));
  for (const name of names) {
    const fileId = name.slice(0, -ENTRY_FILE_SUFFIX.length);
    const raw = readJson(join(paths.entryDir, name));
    if (!raw.ok) {
      failures.push({ entryId: fileId, message: `${name}: ${raw.message}` });
      continue;
    }
    const parsed = LeaderboardEntrySchema.safeParse(raw.value);
    if (!parsed.success) {
      failures.push({ entryId: fileId, message: `${name}: ${SCRIPT_MESSAGES.entryInvalid}: ${describeIssues(parsed.error)}` });
      continue;
    }
    const entry = parsed.data;
    if (entry.id !== fileId) {
      failures.push({ entryId: fileId, message: `${name}: ${SCRIPT_MESSAGES.fileNameMismatch} (id is "${entry.id}")` });
      continue;
    }
    if (entry.eventLog === undefined) {
      inputs.push({ entry, log: null });
      continue;
    }
    const rawLog = readJson(join(paths.logBaseDir, entry.eventLog));
    if (!rawLog.ok) {
      failures.push({ entryId: entry.id, message: `${entry.eventLog}: ${SCRIPT_MESSAGES.logUnreadable} (${rawLog.message})` });
      continue;
    }
    const log = RunLogSchema.safeParse(rawLog.value);
    if (!log.success) {
      failures.push({ entryId: entry.id, message: `${entry.eventLog}: ${SCRIPT_MESSAGES.logInvalid}: ${describeIssues(log.error)}` });
      continue;
    }
    const lifecycle = validateRunLifecycle(log.data, { requireRunEnd: true });
    if (!lifecycle.ok) {
      failures.push({ entryId: entry.id, message: `${entry.eventLog}: ${SCRIPT_MESSAGES.logInvalid}: ${describeLifecycle(lifecycle)}` });
      continue;
    }
    inputs.push({ entry, log: log.data });
  }
  return { inputs, failures };
}
