/** Event types the spike results view counted for its scripted-action flag. */
export const LEGACY_ACTION_EVENT_TYPES = [
  'pointerdown', 'pointermove', 'pointerup', 'click',
  'keydown', 'beforeinput', 'input', 'change', 'submit',
] as const;
export const LEGACY_SIGNAL_TYPES = ['gate-ready', 'directory-synced', 'slot-moved'] as const;
export const LEGACY_NAVIGATION_EVENTS = ['pageshow', 'pagehide', 'hashchange', 'popstate'] as const;
