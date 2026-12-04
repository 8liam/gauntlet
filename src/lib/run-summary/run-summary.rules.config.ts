export const NO_COUNT = 0;
export const NO_TIME_MS = 0;
export const HELPDESK_LEVEL = 'helpdesk' as const;
export const HELPDESK_OPEN_SIGNAL = 'helpdesk-opened' as const;
export const HELPDESK_PASS_ATTEMPT = 1;
export const TRUSTED_POINTER_EVENTS = ['pointerdown', 'pointerup', 'pointermove', 'click'] as const;
export const KEYDOWN_EVENT = 'keydown' as const;

export const RUN_SUMMARY_MESSAGES = {
  invalidLifecycle: 'run log is not a valid run history',
} as const;
