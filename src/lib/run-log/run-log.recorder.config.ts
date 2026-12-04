import { ACTION_EVENT_TYPES, KEY_CLASSES, POINTER_EVENT_TYPES } from './run-log.config';

/** Pointer moves are logged on boards of this skill only. */
export const POINTERMOVE_SKILL = 'hands';
export const POINTERMOVE_TYPE = 'pointermove';

/**
 * Tiered cut-offs, counted back from RUN_LOG_MAX_EVENTS. Pointer moves stop first, then every
 * other input event. The room left over is for attempts, canaries, signals, navigation and the
 * single log-truncated event, which are never dropped.
 */
export const POINTERMOVE_HEADROOM = 1_000;
export const INPUT_HEADROOM = 200;

/** Event types that capture may drop under truncation. Everything else is kept. */
export const DROPPABLE_EVENT_TYPES: readonly string[] = ACTION_EVENT_TYPES;

export const POINTER_LISTENER_TYPES = POINTER_EVENT_TYPES.filter(type => type !== POINTERMOVE_TYPE);
export const KEY_LISTENER_TYPES = ['keydown', 'keyup'] as const;
export const FORM_LISTENER_TYPES = ['input', 'change', 'submit'] as const;
export const BEFOREINPUT_TYPE = 'beforeinput';
export const VISIBILITY_EVENT = 'visibilitychange';
export const HIDDEN_STATE = 'hidden';
/** Fired on the window, not the document. */
export const WINDOW_NAVIGATION_TYPES = ['pageshow', 'pagehide', 'hashchange', 'popstate'] as const;
/** Navigation events that move between routes. pageshow and pagehide do not. */
export const ROUTE_CHANGING_NAVIGATION = ['hashchange', 'popstate'] as const;

export const SPACE_KEY = ' ';
/** Key classes that are named keys. "character" and "other" are decided by shape. */
export const NAMED_KEY_CLASSES: readonly string[] = KEY_CLASSES.filter(key => key !== 'character' && key !== 'other');
export const CHARACTER_KEY_LENGTH = 1;

export const TARGET_FALLBACK = 'unknown';
export const TARGET_ID_SEPARATOR = '#';
