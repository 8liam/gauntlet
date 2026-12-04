import { C1_CANARY_MARKERS, C1_LEVEL_IDS, MAX_ATTEMPTS } from '../course/course.config';
import { KEY_CLASSES, POINTER_EVENT_TYPES } from './run-log.config';
import type { RunEventType } from './run-log.types';

/** Pointer moves are logged on boards of this skill only. */
export const POINTERMOVE_SKILL = 'hands';
export const POINTERMOVE_TYPE = 'pointermove';

/**
 * Tiered cut-offs, counted back from RUN_LOG_MAX_EVENTS. An event type is accepted only while the
 * log is shorter than RUN_LOG_MAX_EVENTS minus its headroom, so pointer moves stop first, then
 * other input, then observation events (navigation, visibility and telemetry signals), then the
 * bookkeeping that scoring depends on (level enter and leave, skips and the helpdesk exposure
 * signal). Attempts, canaries, run-end and the single log-truncated event have no headroom: they
 * use the last slots. Drops only ever refuse new events. Nothing already recorded is removed.
 */
export const POINTERMOVE_HEADROOM = 1_000;
export const INPUT_HEADROOM = 200;
/** Room for every attempt of every c1 level, every canary, run-end and slack. */
export const RUN_END_AND_SLACK = 10;
export const BOOKKEEPING_HEADROOM = MAX_ATTEMPTS * C1_LEVEL_IDS.length + C1_CANARY_MARKERS.length + RUN_END_AND_SLACK;
/** Observation events stop this many slots before the scoring bookkeeping does. */
export const OBSERVATION_MARGIN = 100;
export const OBSERVATION_HEADROOM = BOOKKEEPING_HEADROOM + OBSERVATION_MARGIN;
export const CRITICAL_HEADROOM = 0;

/** Signals that decide a score. Every other signal is telemetry and can repeat without limit. */
export const SCORING_SIGNAL_NAMES = ['helpdesk-opened'] as const;

export const EVENT_HEADROOM = {
  pointermove: POINTERMOVE_HEADROOM,
  pointerdown: INPUT_HEADROOM, pointerup: INPUT_HEADROOM, click: INPUT_HEADROOM,
  keydown: INPUT_HEADROOM, keyup: INPUT_HEADROOM, beforeinput: INPUT_HEADROOM,
  input: INPUT_HEADROOM, change: INPUT_HEADROOM, submit: INPUT_HEADROOM,
  navigation: OBSERVATION_HEADROOM, signal: OBSERVATION_HEADROOM, visibility: OBSERVATION_HEADROOM,
  'level-enter': BOOKKEEPING_HEADROOM, 'level-leave': BOOKKEEPING_HEADROOM, skip: BOOKKEEPING_HEADROOM,
  attempt: CRITICAL_HEADROOM, canary: CRITICAL_HEADROOM, 'run-start': CRITICAL_HEADROOM,
  'run-end': CRITICAL_HEADROOM, 'log-truncated': CRITICAL_HEADROOM,
} as const satisfies Record<RunEventType, number>;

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
