import type { ComponentChildren } from 'preact';
import type { RunSummary, ScoreReport } from '../../lib/scoring/scoring.types';

/** Functional placeholder. The report card and radar replace it. */
export interface ReportSummaryProps {
  readonly summary: RunSummary;
  readonly score: ScoreReport;
  readonly banners: readonly string[];
  readonly shareLink: string;
  readonly children?: ComponentChildren;
}
