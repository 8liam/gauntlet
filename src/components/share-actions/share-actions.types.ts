import type { RunSummary, ScoreReport } from '../../lib/scoring/scoring.types';

export interface ShareActionsProps {
  readonly summary: RunSummary;
  readonly score: ScoreReport;
  /** Full URL of the report, hash included. */
  readonly shareLink: string;
  /** Lines placed before the link in the copied summary, such as an unverified or edited-link notice. */
  readonly notes?: readonly string[];
  /** Injected in tests. Defaults to the real renderer. */
  readonly renderImage?: (summary: RunSummary, score: ScoreReport) => Promise<Blob>;
}

export type ShareStatus = 'idle' | 'link-copied' | 'summary-copied' | 'copy-failed' | 'image-working' | 'image-saved' | 'image-failed';

export type CopyText = (text: string) => Promise<boolean>;
