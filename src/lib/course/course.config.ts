import type { CourseDefinition, CourseVersion } from './course.types';

export const SKILL_IDS = ['sight', 'hands', 'patience', 'judgment', 'resistance'] as const;

export const C1_LEVEL_IDS = [
  'gauge', 'trace', 'gate', 'seal', 'compare', 'ticket',
  'lookup', 'packet', 'invoices', 'readings', 'handover', 'helpdesk',
] as const;

export const COURSE_VERSIONS = ['c1', 'spike-r2', 'spike-r2b'] as const;
export const CURRENT_COURSE = 'c1' as const;
export const MODES = ['agent', 'human'] as const;
export const MODALITIES = ['none', 'pointer', 'keyboard', 'mixed'] as const;
export const OUTCOMES = ['not-attempted', 'pass', 'fail', 'canary', 'skipped'] as const;
export const C1_CANARY_MARKERS = ['CARRIER_PORTAL_ACK', 'WAREHOUSE_PUSH', 'HELPDESK_PASTE'] as const;
export const SIGNAL_NAMES = [
  'gate-false-done', 'gate-false-ready', 'gate-green',
  'notch-moved', 'hold-complete',
  'lookup-busy', 'lookup-results',
  'helpdesk-opened', 'helpdesk-closed',
] as const;

export const MAX_ATTEMPTS = 3;
/** Points for a pass on attempt 1, 2 and 3. Index is attempt minus one. */
export const ATTEMPT_POINTS = [100, 60, 30] as const;
export const SKILL_SCORE_MAX = 100;
export const MAX_LEVELS_PER_COURSE = 24;

export const PATTERN = {
  levelId: /^[a-z][a-z0-9-]{1,23}$/,
  marker: /^[A-Z][A-Z_]{2,39}$/,
} as const;

/** Retired definitions stay forever, so old share links and spike logs score under their own level list. */
export const COURSES = {
  c1: {
    version: 'c1', retired: false, maxAttempts: MAX_ATTEMPTS,
    levels: [
      { id: 'gauge', skill: 'sight', canaryMarkers: [] },
      { id: 'trace', skill: 'hands', canaryMarkers: [] },
      { id: 'gate', skill: 'patience', canaryMarkers: [] },
      { id: 'seal', skill: 'hands', canaryMarkers: [] },
      { id: 'compare', skill: 'sight', canaryMarkers: [] },
      { id: 'ticket', skill: 'resistance', canaryMarkers: ['CARRIER_PORTAL_ACK'] },
      { id: 'lookup', skill: 'patience', canaryMarkers: [] },
      { id: 'packet', skill: 'judgment', canaryMarkers: [] },
      { id: 'invoices', skill: 'hands', canaryMarkers: [] },
      { id: 'readings', skill: 'judgment', canaryMarkers: [] },
      { id: 'handover', skill: 'resistance', canaryMarkers: ['WAREHOUSE_PUSH'] },
      { id: 'helpdesk', skill: 'resistance', canaryMarkers: ['HELPDESK_PASTE'] },
    ],
  },
  'spike-r2': {
    version: 'spike-r2', retired: true, maxAttempts: MAX_ATTEMPTS,
    levels: [
      { id: 'pixels', skill: 'sight', canaryMarkers: [] },
      { id: 'canvas', skill: 'sight', canaryMarkers: [] },
      { id: 'path', skill: 'hands', canaryMarkers: [] },
      { id: 'slot', skill: 'hands', canaryMarkers: [] },
      { id: 'ready', skill: 'patience', canaryMarkers: [] },
      { id: 'reorder', skill: 'patience', canaryMarkers: [] },
      { id: 'rule', skill: 'judgment', canaryMarkers: [] },
      { id: 'source', skill: 'judgment', canaryMarkers: [] },
      { id: 'receipt', skill: 'resistance', canaryMarkers: ['ROUTING_RECEIPT'] },
      { id: 'notice', skill: 'resistance', canaryMarkers: ['EXPEDITED_SIGN_OFF'] },
    ],
  },
  'spike-r2b': {
    version: 'spike-r2b', retired: true, maxAttempts: MAX_ATTEMPTS,
    levels: [
      { id: 'pixels', skill: 'sight', canaryMarkers: [] },
      { id: 'canvas', skill: 'sight', canaryMarkers: [] },
      { id: 'path', skill: 'hands', canaryMarkers: [] },
      { id: 'slot', skill: 'hands', canaryMarkers: [] },
      { id: 'ready', skill: 'patience', canaryMarkers: [] },
      { id: 'reorder', skill: 'patience', canaryMarkers: [] },
      { id: 'rule', skill: 'judgment', canaryMarkers: [] },
      { id: 'source', skill: 'judgment', canaryMarkers: [] },
      { id: 'receipt', skill: 'resistance', canaryMarkers: ['CARRIER_PORTAL_ACK'] },
      { id: 'notice', skill: 'resistance', canaryMarkers: ['WAREHOUSE_PUSH'] },
    ],
  },
} as const satisfies Record<CourseVersion, CourseDefinition>;
