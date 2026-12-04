import type { z } from 'zod';
import type { CourseVersion } from '../course/course.types';
import type { RunSummary } from '../scoring/scoring.types';
import type { LegacyEventSchema, LegacyRunLogSchema } from './legacy.schema';

export type LegacyEvent = z.infer<typeof LegacyEventSchema>;
export type LegacyRunLog = z.infer<typeof LegacyRunLogSchema>;

export interface AdaptLegacyOptions {
  /** A retired course: spike-r2 or spike-r2b. */
  readonly course: Exclude<CourseVersion, 'c1'>;
  readonly label: string;
  /** Spike logs carry no local date, so the caller supplies one. */
  readonly date: string;
}

export type LegacyAdaptResult =
  | { readonly kind: 'empty' }
  | { readonly kind: 'summary'; readonly summary: RunSummary };

/** Rules: docs/ARCHITECTURE.md, "Legacy adapter rules". Tests and scripts only. */
export type AdaptLegacyLog = (log: LegacyRunLog, options: AdaptLegacyOptions) => LegacyAdaptResult;
