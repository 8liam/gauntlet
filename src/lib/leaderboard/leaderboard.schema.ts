import { z } from 'zod';
import { REPORT_HASH_MAX_CHARS, REPORT_ROUTE_PREFIX } from '../report-hash/report-hash.config';
import { RunSummarySchema, ScoreReportSchema } from '../scoring/scoring.schema';
import { CONSISTENCY, FIELD_MAX_CHARS, NOTES_MAX_CHARS, PATTERN } from './leaderboard.config';

/** One file per run in leaderboard/entries/<id>.json, added by pull request. */
export const LeaderboardEntrySchema = z.strictObject({
  id: z.string().regex(PATTERN.entryId),
  agent: z.string().min(1).max(FIELD_MAX_CHARS.agent),
  model: z.string().min(1).max(FIELD_MAX_CHARS.model),
  driver: z.string().min(1).max(FIELD_MAX_CHARS.driver),
  browser: z.string().min(1).max(FIELD_MAX_CHARS.browser),
  viewport: z.strictObject({ width: z.number().int().positive(), height: z.number().int().positive() }),
  date: z.iso.date(),
  report: z.string().startsWith(REPORT_ROUTE_PREFIX).max(REPORT_HASH_MAX_CHARS),
  eventLog: z.string().regex(PATTERN.eventLog).optional(),
  submittedBy: z.string().regex(PATTERN.githubLogin),
  notes: z.string().max(NOTES_MAX_CHARS).optional(),
});

export const ConsistencySchema = z.enum(CONSISTENCY);

export const LeaderboardRowSchema = LeaderboardEntrySchema.extend({
  summary: RunSummarySchema,
  score: ScoreReportSchema,
  consistency: ConsistencySchema,
});

export const LeaderboardDataSchema = z.strictObject({
  generatedFrom: z.string().regex(PATTERN.commit).nullable(),
  rows: z.array(LeaderboardRowSchema),
});
