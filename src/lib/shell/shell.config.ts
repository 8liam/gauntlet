import type { LevelId } from '../course/course.types';

export {
  AMBIENT_LEVEL_IDS, HELPDESK_HOST_LEVEL_IDS, HELPDESK_LEVEL_ID, HELPDESK_OPENED_SIGNAL, HELPDESK_PASS_ATTEMPT,
} from '../course/course.rules.config';

export const ANSWER_SALT_BYTES = 16;
/** Unicode form applied to an answer and a candidate before hashing, so both sides compare alike. */
export const ANSWER_NORMAL_FORM = 'NFKC' as const;
export const ANSWER_WHITESPACE = /\s+/g;
export const ANSWER_WHITESPACE_REPLACEMENT = ' ';

export const FIRST_ATTEMPT = 1;
export const LEVEL_NUMBER_OFFSET = 1;
export const EMPTY_ANNOUNCEMENT_ID = 0;
export const NEXT_ID_STEP = 1;
export const MODE_FALLBACK = 'agent' as const;

/** The level the start screen opens first. */
export const FIRST_LEVEL_ID = 'gauge' as const satisfies LevelId;
