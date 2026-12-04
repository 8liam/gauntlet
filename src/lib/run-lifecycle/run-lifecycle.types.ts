import type { LifecycleMessageKey } from './run-lifecycle.internal.types';

export interface LifecycleIssue {
  /** Index of the offending event in the log, or null for a whole-log problem. */
  readonly index: number | null;
  readonly code: LifecycleMessageKey;
  readonly message: string;
}

export type LifecycleResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly issues: readonly LifecycleIssue[] };

export interface LifecycleOptions {
  /** Require a run-end. The live builder allows an open log, a leaderboard entry does not. */
  readonly requireRunEnd: boolean;
}
