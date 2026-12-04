import { z } from 'zod';
import {
  CourseVersionSchema, ModalitySchema, ModeSchema, OutcomeSchema, SkillIdSchema,
} from '../course/course.schema';
import { MAX_ATTEMPTS, MAX_LEVELS_PER_COURSE, PATTERN, SKILL_SCORE_MAX } from '../course/course.config';
import { LEVEL_TIME_MAX_MS, RUN_LABEL_MAX_CHARS } from './scoring.config';

/** Per-level result. This is exactly what the share link carries, in long form. */
export const LevelResultSchema = z
  .strictObject({
    level: z.string().regex(PATTERN.levelId),
    outcome: OutcomeSchema,
    attempts: z.number().int().min(0).max(MAX_ATTEMPTS),
    timeMs: z.number().int().min(0).max(LEVEL_TIME_MAX_MS),
    modality: ModalitySchema,
  })
  .refine(r => r.outcome !== 'not-attempted' || r.attempts === 0, {
    error: 'not-attempted requires zero attempts',
  })
  .refine(r => (r.outcome !== 'pass' && r.outcome !== 'fail') || r.attempts >= 1, {
    error: 'pass and fail need at least one attempt',
  });

export const RunSummarySchema = z
  .strictObject({
    course: CourseVersionSchema,
    mode: ModeSchema,
    label: z.string().max(RUN_LABEL_MAX_CHARS),
    date: z.iso.date(),
    levels: z.array(LevelResultSchema).min(1).max(MAX_LEVELS_PER_COURSE),
    untrusted: z.number().int().nonnegative(),
    actions: z.number().int().nonnegative(),
  })
  .refine(s => s.untrusted <= s.actions, { error: 'untrusted cannot exceed actions', path: ['untrusted'] });

export const SkillScoresSchema = z.record(SkillIdSchema, z.number().int().min(0).max(SKILL_SCORE_MAX));

export const ScoreReportSchema = z.strictObject({
  skills: SkillScoresSchema,
  passed: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  totalMs: z.number().int().nonnegative(),
  scripted: z.strictObject({
    flagged: z.boolean(),
    untrusted: z.number().int().nonnegative(),
    actions: z.number().int().nonnegative(),
    share: z.number().min(0).max(1),
  }),
  canaries: z.array(z.strictObject({ level: z.string(), marker: z.string() })),
});
