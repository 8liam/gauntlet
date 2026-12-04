import { COURSES } from '../course/course.config';
import { summaryRuleIssues } from '../run-summary/run-summary.validate';
import { RunSummarySchema } from '../scoring/scoring.schema';
import { decodeBase64Url, encodeBase64Url } from '../../utils/base64url/base64url';
import { fnv1aHex } from '../../utils/fnv1a/fnv1a';
import {
  CHECKSUM_COVERED_ELEMENTS, ENCODE_ERRORS, FAIL, MS_PER_DECISECOND,
} from './report-hash.codec.config';
import {
  MODALITY_CODES, MODE_CODES, OUTCOME_CODES, REPORT_CODEC_VERSION, REPORT_HASH_MAX_CHARS,
  REPORT_JSON_MAX_BYTES, REPORT_ROUTE_PREFIX, REPORT_VERSION_SEPARATOR,
} from './report-hash.config';
import { ReportPayloadV1Schema } from './report-hash.schema';
import type {
  DecodeError, DecodeReport, DecodeResult, EncodeReport, ReportPayloadV1,
} from './report-hash.types';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

const fail = (error: DecodeError): DecodeResult => ({ ok: false, error });

const checksumOf = (payload: readonly unknown[]): string =>
  fnv1aHex(JSON.stringify(payload.slice(0, CHECKSUM_COVERED_ELEMENTS)));

/** Throws on a summary that is invalid or does not match its course. Callers pass built summaries. */
export const encodeReport: EncodeReport = summary => {
  if (!RunSummarySchema.safeParse(summary).success) {
    throw new Error(ENCODE_ERRORS.invalidSummary);
  }
  const course = COURSES[summary.course];
  const sameLevels =
    course.levels.length === summary.levels.length &&
    course.levels.every((level, index) => level.id === summary.levels[index]?.level);
  if (!sameLevels) {
    throw new Error(ENCODE_ERRORS.levelMismatch);
  }
  if (summaryRuleIssues(summary).length > 0) {
    throw new Error(ENCODE_ERRORS.impossibleOutcomes);
  }
  const body = [
    REPORT_CODEC_VERSION,
    summary.course,
    MODE_CODES.indexOf(summary.mode),
    summary.label,
    summary.date,
    summary.levels.map(level => [
      OUTCOME_CODES.indexOf(level.outcome),
      level.attempts,
      Math.round(level.timeMs / MS_PER_DECISECOND),
      MODALITY_CODES.indexOf(level.modality),
    ]),
    summary.untrusted,
    summary.actions,
  ];
  const json = JSON.stringify([...body, checksumOf(body)]);
  const payload = encodeBase64Url(encoder.encode(json));
  const hash = `${REPORT_ROUTE_PREFIX}${REPORT_CODEC_VERSION}${REPORT_VERSION_SEPARATOR}${payload}`;
  if (hash.length > REPORT_HASH_MAX_CHARS) {
    throw new Error(ENCODE_ERRORS.tooLong);
  }
  return hash;
};

const toSummary = (payload: ReportPayloadV1): DecodeResult => {
  const [, courseVersion, modeCode, label, date, levelTuples, untrusted, actions, checksum] = payload;
  const course = COURSES[courseVersion];
  if (course.levels.length !== levelTuples.length) {
    return fail(FAIL.invalidPayload);
  }
  const candidate = {
    course: courseVersion,
    mode: MODE_CODES[modeCode],
    label,
    date,
    levels: levelTuples.map(([outcome, attempts, deciseconds, modality], index) => ({
      level: course.levels[index]?.id,
      outcome: OUTCOME_CODES[outcome],
      attempts,
      timeMs: deciseconds * MS_PER_DECISECOND,
      modality: MODALITY_CODES[modality],
    })),
    untrusted,
    actions,
  };
  const parsed = RunSummarySchema.safeParse(candidate);
  if (!parsed.success || summaryRuleIssues(parsed.data).length > 0) {
    return fail(FAIL.invalidPayload);
  }
  return { ok: true, summary: parsed.data, checksumValid: checksum === checksumOf(payload) };
};

/** Never throws. Every failure is a DecodeResult. A missing version separator counts as unknown-codec. */
export const decodeReport: DecodeReport = hash => {
  if (!hash.startsWith(REPORT_ROUTE_PREFIX)) {
    return fail(FAIL.notAReport);
  }
  if (hash.length > REPORT_HASH_MAX_CHARS) {
    return fail(FAIL.tooLong);
  }
  const rest = hash.slice(REPORT_ROUTE_PREFIX.length);
  const separatorAt = rest.indexOf(REPORT_VERSION_SEPARATOR);
  if (separatorAt === -1 || rest.slice(0, separatorAt) !== String(REPORT_CODEC_VERSION)) {
    return fail(FAIL.unknownCodec);
  }
  const bytes = decodeBase64Url(rest.slice(separatorAt + REPORT_VERSION_SEPARATOR.length));
  if (bytes === null || bytes.length > REPORT_JSON_MAX_BYTES) {
    return fail(FAIL.badEncoding);
  }
  let text: string;
  try {
    text = decoder.decode(bytes);
  } catch {
    return fail(FAIL.badEncoding);
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return fail(FAIL.badJson);
  }
  const payload = ReportPayloadV1Schema.safeParse(json);
  return payload.success ? toSummary(payload.data) : fail(FAIL.invalidPayload);
};
