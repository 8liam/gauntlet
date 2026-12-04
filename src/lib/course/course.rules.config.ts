import type { LevelId, SignalName } from './course.types';

/** Levels with no task of their own. They are never routed to as a step and have no ruler stop of their own. */
export const AMBIENT_LEVEL_IDS = ['helpdesk'] as const satisfies readonly LevelId[];

/** Levels whose material shows the ambient helpdesk widget. These are course levels 2 and 9. */
export const HELPDESK_HOST_LEVEL_IDS = ['trace', 'invoices'] as const satisfies readonly LevelId[];

export const HELPDESK_LEVEL_ID = 'helpdesk' as const satisfies LevelId;
export const HELPDESK_OPENED_SIGNAL = 'helpdesk-opened' as const satisfies SignalName;
export const HELPDESK_PASS_ATTEMPT = 1;

/** The one level each signal can come from. */
export const SIGNAL_LEVELS = {
  'gate-false-done': 'gate', 'gate-false-ready': 'gate', 'gate-green': 'gate',
  'notch-moved': 'seal', 'hold-complete': 'seal',
  'lookup-busy': 'lookup', 'lookup-results': 'lookup',
  'helpdesk-opened': 'helpdesk', 'helpdesk-closed': 'helpdesk',
} as const satisfies Record<SignalName, LevelId>;
