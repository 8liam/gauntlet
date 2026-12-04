import type { TraceKey } from './trace.types';

export const TRACE_BOARD = { width: 480, height: 280 } as const;
export const TRACE_LANE_WIDTH = 40;
export const TRACE_LANE_RADIUS = TRACE_LANE_WIDTH / 2;
export const TRACE_TARGET_RADIUS = 18;
export const TRACE_CHECKPOINT_COUNT = 3;
export const TRACE_CURSOR_RADIUS = 5;
/** Distance between lane tests along a pointer jump. Smaller than the lane radius, so no jump skips the edge. */
export const TRACE_SAMPLE_STEP = 4;
export const TRACE_KEY_STEP = 8;

export const TRACE_LAYOUT_RULES = {
  startX: 44,
  endX: 436,
  checkpointXs: [140, 240, 340],
  xJitter: 14,
  yMin: 50,
  yMax: 230,
  minStepY: 50,
  maxStepY: 130,
} as const;

export const TRACE_KEYS = {
  Space: { dx: 0, dy: 0 },
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
} as const satisfies Record<TraceKey, { readonly dx: number; readonly dy: number }>;

export const TRACE_TEXT = {
  task: 'Press Start, drag through checkpoints 1, 2 and 3 in order inside the lane, and release on End.',
  boardLabel: 'Trace board with a lane from Start through three numbered checkpoints to End',
  startLabel: 'Start',
  startAria: 'Start. Press Space to pick up the cursor, arrow keys to move it, Space on End to release.',
  endLabel: 'End',
  attemptsLeft: 'Attempts left',
  passed: 'Pass',
  locked: 'No attempts left',
  idle: 'Press on Start to begin.',
  tracing: 'Tracing. Checkpoints reached',
  keyboardHint: 'Focus Start and press Space. Arrow keys move the cursor 8 px. Press Space on End to release.',
} as const;
