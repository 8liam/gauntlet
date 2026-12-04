import type { z } from 'zod';
import type { LevelResultSchema, RunSummarySchema, ScoreReportSchema, SkillScoresSchema } from './scoring.schema';
import type { CourseDefinition } from '../course/course.types';

export type LevelResult = z.infer<typeof LevelResultSchema>;
export type RunSummary = z.infer<typeof RunSummarySchema>;
export type SkillScores = z.infer<typeof SkillScoresSchema>;
export type ScoreReport = z.infer<typeof ScoreReportSchema>;

/** The scoring engine is a pure function of a summary and its course definition. */
export type ScoreRun = (summary: RunSummary, course: CourseDefinition) => ScoreReport;
