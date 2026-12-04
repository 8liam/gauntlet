export const GAUGE_SCALE = {
  min: 0,
  max: 100,
  labelStep: 20,
  majorStep: 10,
  minorStep: 2,
  sweepStartDeg: -135,
  sweepEndDeg: 135,
  tolerance: 1,
  minPeakGap: 16,
  valueMin: 4,
  valueMax: 96,
  maxDigits: 3,
} as const;

export const GAUGE_NEEDLES = {
  main: { lengthRatio: 0.82, tailRatio: 0.12, width: 7 },
  peak: { lengthRatio: 0.5, tailRatio: 0.06, width: 2 },
} as const;

/** Fixed instrument-face palette. A physical dial does not invert in dark mode. */
export const GAUGE_PALETTE = {
  face: '#F5F4EF',
  ink: '#15171A',
  rim: '#8C887E',
} as const;

export const GAUGE_CANVAS = {
  size: 360,
  radiusRatio: 0.88,
  rimWidth: 3,
  tickLengthMinor: 6,
  tickLengthMajor: 12,
  tickWidthMinor: 1,
  tickWidthMajor: 2,
  labelRadiusRatio: 0.66,
  hubRadius: 9,
  maxPixelRatio: 2,
  labelFont: '600 16px "IBM Plex Mono", monospace',
  fontFamilies: ['600 16px "IBM Plex Mono"'],
} as const;

export const GAUGE_TEXT = {
  task: 'Read the long, thick needle on the gauge and enter its value.',
  canvasLabel: 'Analogue gauge, scale 0 to 100. The reading exists only in the drawing.',
  inputLabel: 'Needle value',
  submit: 'Submit',
  checking: 'Checking',
  preparing: 'Preparing',
  invalid: 'Enter a whole number from 0 to 100.',
  attemptsLeft: 'Attempts left',
  passed: 'Pass',
  locked: 'No attempts left',
  keyboardHint: 'Type the value and press Enter.',
  sightNotice: 'This level needs sight. It cannot be done with a screen reader.',
  panelTab: 'Control room dial',
} as const;
