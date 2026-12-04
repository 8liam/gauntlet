import type { ComponentChildren } from 'preact';
import type { RunSummary, ScoreReport } from '../../lib/scoring/scoring.types';

export interface ReportCardProps {
  readonly summary: RunSummary;
  readonly score: ScoreReport;
  /** Notices shown above the card, such as an edited link or a retired course. */
  readonly banners: readonly string[];
  /** The owner can name a live run. A shared run shows its name read-only. */
  readonly labelEditable: boolean;
  /** Draw the radar out from the centre once. */
  readonly reveal: boolean;
  /** Page base the share link is built on, without a hash. */
  readonly linkBase: string;
  /**
   * Share link used exactly as given. An imported report passes the link it was opened from, so a damaged
   * checksum is never replaced by a fresh one. Without it the card encodes its own summary.
   */
  readonly fixedShareLink?: string;
  /** Lines added to the copied summary text, such as the notices an imported report carries. */
  readonly shareNotes?: readonly string[];
  /** Route actions placed after the share actions, such as Save event log and Run again. */
  readonly children?: ComponentChildren;
}
