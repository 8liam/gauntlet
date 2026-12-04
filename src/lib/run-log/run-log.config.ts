export const RUN_LOG_SCHEMA_ID = 'gauntlet.run-log';
export const RUN_LOG_SCHEMA_VERSION = 1;
export const RUN_LOG_MAX_EVENTS = 20_000;
export const TARGET_MAX_CHARS = 64;
export const INPUT_TYPE_MAX_CHARS = 32;
export const USER_AGENT_MAX_CHARS = 256;
export const POINTERMOVE_THROTTLE_MS = 16;

/** Keys are logged by class, never by character, so typed answers never enter the log. */
export const KEY_CLASSES = [
  'character', 'Enter', 'Space', 'Tab', 'Escape', 'Backspace', 'Delete',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Shift', 'Control', 'Meta', 'Alt', 'Home', 'End', 'PageUp', 'PageDown', 'other',
] as const;

export const ROUTE_NAMES = ['start', 'level', 'report', 'shared-report', 'scoring', 'leaderboard', 'unknown'] as const;
export const NAVIGATION_EVENTS = ['pageshow', 'pagehide', 'hashchange', 'popstate'] as const;
export const VISIBILITY_STATES = ['visible', 'hidden'] as const;
export const POINTER_EVENT_TYPES = ['pointerdown', 'pointerup', 'pointermove', 'click'] as const;
export const KEY_EVENT_TYPES = ['keydown', 'keyup'] as const;
export const FORM_EVENT_TYPES = ['input', 'change', 'submit'] as const;

/** Counted by the scripted-action flag: the spike set plus keyup. */
export const ACTION_EVENT_TYPES = [...POINTER_EVENT_TYPES, ...KEY_EVENT_TYPES, 'beforeinput', ...FORM_EVENT_TYPES] as const;
