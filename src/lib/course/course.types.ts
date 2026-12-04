import type { z } from 'zod';
import type {
  CanaryMarkerSchema, CourseDefinitionSchema, CourseLevelSchema, CourseVersionSchema, LevelIdSchema,
  ModalitySchema, ModeSchema, OutcomeSchema, SignalNameSchema, SkillIdSchema,
} from './course.schema';

export type SkillId = z.infer<typeof SkillIdSchema>;
export type LevelId = z.infer<typeof LevelIdSchema>;
export type CourseVersion = z.infer<typeof CourseVersionSchema>;
export type Mode = z.infer<typeof ModeSchema>;
export type Modality = z.infer<typeof ModalitySchema>;
export type Outcome = z.infer<typeof OutcomeSchema>;
export type CanaryMarker = z.infer<typeof CanaryMarkerSchema>;
export type SignalName = z.infer<typeof SignalNameSchema>;
export type CourseLevel = z.infer<typeof CourseLevelSchema>;
export type CourseDefinition = z.infer<typeof CourseDefinitionSchema>;
