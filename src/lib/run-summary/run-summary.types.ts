import type { RunLog } from '../run-log/run-log.types';
import type { RunSummary } from '../scoring/scoring.types';

export interface BuildRunSummaryOptions {
  /** Free text shown on the report. Not in the log, so the caller supplies it. */
  readonly label: string;
}

/** Turns a run log into a RunSummary. Rules: docs/ARCHITECTURE.md, "Summary builder rules". */
export type BuildRunSummary = (log: RunLog, options: BuildRunSummaryOptions) => RunSummary;
