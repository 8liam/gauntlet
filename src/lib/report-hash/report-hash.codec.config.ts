import type { DecodeError } from './report-hash.types';

/** Elements 0 to 7 of the tuple feed the checksum. Element 8 is the checksum. */
export const CHECKSUM_COVERED_ELEMENTS = 8;
export const MS_PER_DECISECOND = 100;

/** Failure reasons, one name per code in DECODE_ERRORS. */
export const FAIL = {
  notAReport: 'not-a-report',
  tooLong: 'too-long',
  badEncoding: 'bad-encoding',
  badJson: 'bad-json',
  unknownCodec: 'unknown-codec',
  invalidPayload: 'invalid-payload',
} as const satisfies Record<string, DecodeError>;

export const ENCODE_ERRORS = {
  levelMismatch: 'Summary levels do not match the course definition',
  tooLong: 'Encoded report exceeds the hash size limit',
  invalidSummary: 'Summary does not satisfy RunSummarySchema',
  impossibleOutcomes: 'Summary describes outcomes its course and mode cannot produce',
} as const;
