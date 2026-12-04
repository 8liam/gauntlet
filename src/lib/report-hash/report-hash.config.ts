export const REPORT_CODEC_VERSION = 1;
export const REPORT_ROUTE_PREFIX = '#/r/';
export const REPORT_VERSION_SEPARATOR = '.';
export const REPORT_HASH_MAX_CHARS = 1024;
export const REPORT_JSON_MAX_BYTES = 768;
export const LEVEL_TIME_MAX_DECISECONDS = 36_000;
export const CHECKSUM_PATTERN = /^[0-9a-f]{8}$/;

/** Wire codes. The index in each array is the code. Append only, never reorder. */
export const OUTCOME_CODES = ['not-attempted', 'pass', 'fail', 'canary', 'skipped'] as const;
export const MODE_CODES = ['agent', 'human'] as const;
export const MODALITY_CODES = ['none', 'pointer', 'keyboard', 'mixed'] as const;

export const DECODE_ERRORS = [
  'not-a-report', 'too-long', 'bad-encoding', 'bad-json', 'unknown-codec', 'invalid-payload',
] as const;
