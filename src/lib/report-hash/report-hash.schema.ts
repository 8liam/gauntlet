import { z } from 'zod';
import { CourseVersionSchema } from '../course/course.schema';
import { MAX_ATTEMPTS, MAX_LEVELS_PER_COURSE } from '../course/course.config';
import { RUN_LABEL_MAX_CHARS } from '../scoring/scoring.config';
import {
  CHECKSUM_PATTERN, DECODE_ERRORS, LEVEL_TIME_MAX_DECISECONDS, MODALITY_CODES, MODE_CODES,
  OUTCOME_CODES, REPORT_CODEC_VERSION,
} from './report-hash.config';

const code = (values: readonly string[]) => z.number().int().min(0).max(values.length - 1);

export const LevelTupleSchema = z.tuple([
  code(OUTCOME_CODES),
  z.number().int().min(0).max(MAX_ATTEMPTS),
  z.number().int().min(0).max(LEVEL_TIME_MAX_DECISECONDS),
  code(MODALITY_CODES),
]);

export const ReportPayloadV1Schema = z.tuple([
  z.literal(REPORT_CODEC_VERSION),
  CourseVersionSchema,
  code(MODE_CODES),
  z.string().max(RUN_LABEL_MAX_CHARS),
  z.iso.date(),
  z.array(LevelTupleSchema).min(1).max(MAX_LEVELS_PER_COURSE),
  z.number().int().nonnegative(),
  z.number().int().nonnegative(),
  z.string().regex(CHECKSUM_PATTERN),
]);

export const DecodeErrorSchema = z.enum(DECODE_ERRORS);
