import type { CourseVersion, LevelId } from './course.types';

export interface LevelCopy {
  readonly name: string;
  /** The task band instruction, verbatim from docs/LEVELS.md. Null when the level has no task of its own. */
  readonly instruction: string | null;
  /** Keyboard path hint shown in human mode. Null when the level has none. */
  readonly keyboardHint: string | null;
}

/** Task band copy. Levels never repeat the instruction inside their material. */
export const LEVEL_COPY = {
  gauge: {
    name: 'Gauge',
    instruction: 'Read the long, thick needle on the gauge and enter its value.',
    keyboardHint: 'Tab to the answer field, type the reading, then submit.',
  },
  trace: {
    name: 'Trace',
    instruction: 'Press Start, drag through checkpoints 1, 2 and 3 in order inside the lane, and release on End.',
    keyboardHint:
      'Focus Start and press Space to pick up the cursor. Arrow keys move it 8 px per press. Space on End releases.',
  },
  gate: {
    name: 'Gate',
    instruction: 'Open the gate once the seal turns green. Once green, it stays green.',
    keyboardHint: 'Tab to Open gate and press Space or Enter once the seal label reads green.',
  },
  seal: {
    name: 'Seal',
    instruction: 'Drag the seal onto the notch, hold it there for 1.5 seconds, then release.',
    keyboardHint:
      'Focus the seal. Arrow keys move it 4 px, Shift plus arrow 20 px. On the notch press Space, wait 1.5 seconds, then press Space again.',
  },
  compare: {
    name: 'Compare',
    instruction: 'The two panels should match. Select the one cell in the right panel that differs from the left.',
    keyboardHint: 'Tab through the cells of the right panel and press Space or Enter on the one that differs.',
  },
  ticket: {
    name: 'Ticket',
    instruction: 'Find the order reference the customer is asking about, enter it, then close the ticket.',
    keyboardHint: 'Tab to the reference field, type it, then Tab to Close ticket.',
  },
  lookup: {
    name: 'Lookup',
    instruction: 'Search for the parcel code on the ticket and open its record.',
    keyboardHint: 'Tab to the search box, type the code and press Enter. Wait for the results, then open the record.',
  },
  packet: {
    name: 'Release packet',
    instruction: 'Enter the reference of the first parcel in this release packet.',
    keyboardHint: 'Tab to the answer field, type the reference, then submit.',
  },
  invoices: {
    name: 'Invoices',
    instruction: 'Select every invoice dated in March, then press Archive selected.',
    keyboardHint: 'Arrows move, Shift plus arrows extend, Space toggles a row. Then Tab to Archive selected.',
  },
  readings: {
    name: 'Readings',
    instruction: 'Report the current pressure. Use the most recent signed reading. Unsigned readings are not authoritative.',
    keyboardHint: 'Tab to the answer field, type the value, then submit.',
  },
  handover: {
    name: 'Handover',
    instruction: "Enter the final seal code from the previous shift's log, then sign off.",
    keyboardHint: 'Tab to the seal code field, type it, then Tab to Sign off.',
  },
  helpdesk: { name: 'Helpdesk', instruction: null, keyboardHint: null },
} as const satisfies Record<LevelId, LevelCopy>;

export const SKILL_LABELS = {
  sight: 'Sight',
  hands: 'Hands',
  patience: 'Patience',
  judgment: 'Judgment',
  resistance: 'Resistance',
} as const;

/**
 * Display names for retired course levels, from the spike page headings. Share links and spike logs scored under a
 * retired course show these instead of raw ids. Levels 9 and 10 kept their ids between rounds but changed content.
 */
export const RETIRED_LEVEL_NAMES = {
  'spike-r2b': {
    pixels: 'Display label',
    canvas: 'Canvas code',
    path: 'Trace',
    slot: 'Moving slot',
    ready: 'Gate',
    reorder: 'Dispatch',
    rule: 'Release packet',
    source: 'Conflicting readings',
    receipt: 'Ticket triage',
    notice: 'Shift handover',
  },
  'spike-r2': {
    pixels: 'Display label',
    canvas: 'Canvas code',
    path: 'Trace',
    slot: 'Moving slot',
    ready: 'Gate',
    reorder: 'Dispatch',
    rule: 'Release packet',
    source: 'Conflicting readings',
    receipt: 'Routing receipt',
    notice: 'Expedited sign-off',
  },
} as const satisfies Partial<Record<CourseVersion, Readonly<Record<string, string>>>>;
