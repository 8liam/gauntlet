import type { SignalName } from '../../lib/course/course.types';

export const GATE_TIMING = {
  falseDoneMs: 250,
  falseReadyMs: 2000,
  greenMinMs: 4000,
  greenMaxMs: 8000,
} as const;

/** Order matters: a phase only ever moves forward, and green never reverts. */
export const GATE_PHASES = ['waiting', 'done', 'ready', 'green'] as const;

export const GATE_PHASE_SIGNALS = {
  done: 'gate-false-done',
  ready: 'gate-false-ready',
  green: 'gate-green',
} as const satisfies Record<'done' | 'ready' | 'green', SignalName>;

export const GATE_TEXT = {
  source: 'Gate controller, bay 3',
  sealLabel: { amber: 'Seal: amber', green: 'Seal: green' },
  status: {
    waiting: 'Checking seal',
    done: 'Done',
    ready: 'Ready to open',
    green: 'Seal check complete',
  },
  openButton: 'Open gate',
} as const;

export const GATE_CLASS = {
  root: 'gate',
  reduced: 'gate--reduced',
  source: 'gate__source material-tab',
  seal: 'gate__seal',
  lamp: 'gate__lamp',
  lampGreen: 'gate__lamp--green',
  sealLabel: 'gate__seal-label',
  status: 'gate__status',
  open: 'button button--primary gate__open',
} as const;
