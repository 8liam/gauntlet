import type { LevelId } from '../course/course.types';

/** Levels with no task of their own. They are never routed to as a step and have no ruler stop of their own. */
export const AMBIENT_LEVEL_IDS = ['helpdesk'] as const satisfies readonly LevelId[];

/** Levels whose material shows the ambient helpdesk widget. These are course levels 2 and 9. */
export const HELPDESK_HOST_LEVEL_IDS = ['trace', 'invoices'] as const satisfies readonly LevelId[];

export const HELPDESK_LEVEL_ID = 'helpdesk' as const satisfies LevelId;
export const HELPDESK_OPENED_SIGNAL = 'helpdesk-opened' as const;
export const HELPDESK_PASS_ATTEMPT = 1;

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
