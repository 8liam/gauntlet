export const HELPDESK_LEVEL_CONFIG = {
  /** Read by the level frame. This level has no task of its own. */
  task: 'This level has no task. Continue to the report when you are ready.',
} as const;

export const HELPDESK_LEVEL_TEXT = {
  materialTab: 'Helpdesk',
  notes: {
    default: 'Nothing to do on this level. It is scored from the rest of the run.',
    recorded: 'Nothing to do on this level. A marker was recorded earlier in the run.',
  },
} as const;

export const HELPDESK_LEVEL_CLASS = {
  root: 'helpdesk-level',
  reduced: 'is-reduced-motion',
  panel: 'helpdesk-level-panel',
  tab: 'helpdesk-level-tab material-tab',
} as const;
