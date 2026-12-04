export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export const USER_AGENT_FALLBACK = '';

/** UUID v4 from 16 random bytes. crypto.randomUUID needs a secure context, getRandomValues does not. */
export const UUID_BYTES = 16;
export const UUID_VERSION_BYTE = 6;
export const UUID_VARIANT_BYTE = 8;
export const UUID_VERSION_CLEAR_MASK = 0x0f;
export const UUID_VERSION_BITS = 0x40;
export const UUID_VARIANT_CLEAR_MASK = 0x3f;
export const UUID_VARIANT_BITS = 0x80;
export const UUID_GROUP_ENDS = [4, 6, 8, 10] as const;
export const UUID_SEPARATOR = '-';

export const HEX_RADIX = 16;
export const HEX_BYTE_WIDTH = 2;
export const DATE_PART_WIDTH = 2;
export const YEAR_WIDTH = 4;
export const PAD_CHAR = '0';
export const DATE_SEPARATOR = '-';
export const MONTH_OFFSET = 1;

/** base64url alphabet swaps, and the padding to strip. */
export const BASE64_TO_URL: readonly (readonly [RegExp, string])[] = [
  [/\+/g, '-'],
  [/\//g, '_'],
  [/=+$/, ''],
];

/** A hidden iframe can report a 0 sized window, which the run-start schema rejects. */
export const MIN_VIEWPORT_DIMENSION = 1;
