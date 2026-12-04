import { z } from 'zod';
import {
  C1_CANARY_MARKERS, C1_LEVEL_IDS, COURSE_VERSIONS, MAX_ATTEMPTS, MAX_LEVELS_PER_COURSE,
  MODALITIES, MODES, OUTCOMES, PATTERN, SIGNAL_NAMES, SKILL_IDS,
} from './course.config';

export const SkillIdSchema = z.enum(SKILL_IDS);
export const LevelIdSchema = z.enum(C1_LEVEL_IDS);
export const CourseVersionSchema = z.enum(COURSE_VERSIONS);
export const ModeSchema = z.enum(MODES);
export const ModalitySchema = z.enum(MODALITIES);
export const OutcomeSchema = z.enum(OUTCOMES);
export const CanaryMarkerSchema = z.enum(C1_CANARY_MARKERS);
export const SignalNameSchema = z.enum(SIGNAL_NAMES);

/** One level of any course version, current or retired. */
export const CourseLevelSchema = z.strictObject({
  id: z.string().regex(PATTERN.levelId),
  skill: SkillIdSchema,
  canaryMarkers: z.array(z.string().regex(PATTERN.marker)),
});

export const CourseDefinitionSchema = z.strictObject({
  version: CourseVersionSchema,
  retired: z.boolean(),
  maxAttempts: z.literal(MAX_ATTEMPTS),
  levels: z.array(CourseLevelSchema).min(1).max(MAX_LEVELS_PER_COURSE),
});
