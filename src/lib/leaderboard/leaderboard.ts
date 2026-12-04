import { COURSES } from '../course/course.config';
import { describeLifecycle, validateRunLifecycle } from '../run-lifecycle/run-lifecycle';
import { decodeReport } from '../report-hash/report-hash';
import { buildRunSummary } from '../run-summary/run-summary';
import { scoreRun } from '../scoring/scoring';
import type { RunSummary } from '../scoring/scoring.types';
import { BUILD_MESSAGES, CONSISTENCY_VALUES, SORT_DATE_DIRECTION, WHOLE_BUILD_ID } from './leaderboard.build.config';
import { LeaderboardDataSchema } from './leaderboard.schema';
import type {
  BuildLeaderboard, Consistency, LeaderboardFailure, LeaderboardInput, LeaderboardRow,
} from './leaderboard.types';

/** Stable JSON text: object keys sorted, so key order never decides equality. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) => {
    if (typeof inner !== 'object' || inner === null || Array.isArray(inner)) {
      return inner;
    }
    return Object.fromEntries(Object.entries(inner).sort(([left], [right]) => left.localeCompare(right)));
  });
}

type RowResult =
  | { readonly ok: true; readonly row: LeaderboardRow }
  | { readonly ok: false; readonly message: string };

const failed = (message: string): RowResult => ({ ok: false, message });

function buildRow({ entry, log }: LeaderboardInput): RowResult {
  const decoded = decodeReport(entry.report);
  if (!decoded.ok) {
    return failed(`${BUILD_MESSAGES.decodeFailed}: ${decoded.error}`);
  }
  if (!decoded.checksumValid) {
    return failed(BUILD_MESSAGES.checksumMismatch);
  }
  const summary: RunSummary = decoded.summary;
  if (entry.date !== summary.date) {
    return failed(BUILD_MESSAGES.dateMismatch(entry.date, summary.date));
  }
  let consistency: Consistency = CONSISTENCY_VALUES.withoutLog;
  if (entry.eventLog !== undefined && log === null) {
    return failed(BUILD_MESSAGES.logMissing);
  }
  if (log !== null) {
    const lifecycle = validateRunLifecycle(log, { requireRunEnd: true });
    if (!lifecycle.ok) {
      return failed(`${BUILD_MESSAGES.logInvalid}: ${describeLifecycle(lifecycle)}`);
    }
    // The label is not in the log, so the rebuilt summary takes the decoded one.
    const rebuilt = buildRunSummary(log, { label: summary.label });
    if (canonical(rebuilt) !== canonical(summary)) {
      return failed(BUILD_MESSAGES.logMismatch);
    }
    consistency = CONSISTENCY_VALUES.withLog;
  }
  return { ok: true, row: { ...entry, summary, score: scoreRun(summary, COURSES[summary.course]), consistency } };
}

const compareRows = (left: LeaderboardRow, right: LeaderboardRow): number =>
  SORT_DATE_DIRECTION * left.date.localeCompare(right.date) || left.id.localeCompare(right.id);

/** Collects every failure rather than stopping at the first, so one run reports all bad entries. */
export const buildLeaderboard: BuildLeaderboard = (inputs, generatedFrom) => {
  const rows: LeaderboardRow[] = [];
  const failures: LeaderboardFailure[] = [];
  const seen = new Set<string>();
  for (const input of inputs) {
    const entryId = input.entry.id;
    if (seen.has(entryId)) {
      failures.push({ entryId, message: BUILD_MESSAGES.duplicateId });
      continue;
    }
    seen.add(entryId);
    try {
      const result = buildRow(input);
      if (result.ok) {
        rows.push(result.row);
      } else {
        failures.push({ entryId, message: result.message });
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      failures.push({ entryId, message: `${BUILD_MESSAGES.buildThrew}: ${reason}` });
    }
  }
  if (failures.length > 0) {
    return { ok: false, failures };
  }
  const parsed = LeaderboardDataSchema.safeParse({ generatedFrom, rows: rows.sort(compareRows) });
  if (!parsed.success) {
    return { ok: false, failures: [{ entryId: WHOLE_BUILD_ID, message: `${BUILD_MESSAGES.outputInvalid}: ${parsed.error.message}` }] };
  }
  return { ok: true, data: parsed.data };
};
