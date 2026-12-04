export const SEAL_TRACK = { width: 480, height: 120, min: 24, max: 456, y: 60 } as const;
export const SEAL_HANDLE_RADIUS = 20;
export const SEAL_RING_RADIUS = 28;
export const SEAL_START_X = 40;
export const SEAL_NOTCH = { halfHeight: 26, halfWidth: 6 } as const;

export const SEAL_HOLD_MS = 1500;
/** The seal counts as on the notch within this distance of the notch centre. */
export const SEAL_HOLD_TOLERANCE = 6;
/** The first time the seal comes this close to the notch, the notch moves. */
export const SEAL_TRIGGER_DISTANCE = 40;

export const SEAL_KEY_STEP = 4;
export const SEAL_KEY_STEP_SHIFT = 20;

export const SEAL_LAYOUT_RULES = {
  firstMin: 200,
  firstMax: 300,
  secondMin: 60,
  secondMax: 440,
  minJump: 110,
} as const;

export const SEAL_COUNTDOWN = { tickMs: 500, steps: ['1.5', '1.0', '0.5'], done: '0.0' } as const;

export const SEAL_TEXT = {
  task: 'Drag the seal onto the notch, hold it there for 1.5 seconds, then release.',
  boardLabel: 'Seal track with a notch',
  handleAria: 'Seal. Press Space on the notch to clamp it, wait 1.5 seconds, press Space again to release. Left and right arrow keys move it.',
  attemptsLeft: 'Attempts left',
  passed: 'Pass',
  locked: 'No attempts left',
  idle: 'Press on the seal and drag it to the notch.',
  holding: 'Holding',
  clamped: 'Clamped',
  countdownLabel: 'Hold time left',
  offNotch: 'Move the seal onto the notch before clamping it.',
  keyboardHint: 'Focus the seal. Arrow keys move it 4 px, Shift plus arrow 20 px. On the notch press Space, wait 1.5 seconds, press Space again. Arrow keys while clamped fail the attempt.',
} as const;
