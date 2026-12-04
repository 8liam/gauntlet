export const READINGS_VALUES = {
  minKpa: 200,
  maxKpa: 900,
  /** Any two readings differ by at least this much, so no value is a near miss of another. */
  minGapKpa: 7,
  unit: 'kPa',
} as const;

/** Minutes after midnight. Each gap is drawn in the range, in the order of the timeline below. */
export const READINGS_TIMELINE = {
  earliestStartMinute: 360,
  latestStartMinute: 840,
  signedGapMinutes: { min: 30, max: 90 },
  draftGapMinutes: { min: 10, max: 45 },
  hallGapMinutes: { min: 5, max: 30 },
  minutesPerHour: 60,
  timePadWidth: 2,
} as const;

export const READINGS_SOURCES = {
  hall: 'Hall display',
  ledger: 'Station ledger',
} as const;

export const READINGS_SIGNATURES = {
  signed: 'Signed',
  unsigned: 'Unsigned',
  draft: 'Unsigned draft',
} as const;

export const READINGS_TEXT = {
  source: 'Pressure readings',
  listLabel: 'Readings',
  canvasLabel: 'Value, drawn on a canvas',
  inputLabel: 'Current pressure (kPa)',
  submit: 'Submit',
  readingId: (position: number): string => `reading-${String(position)}`,
} as const;

export const READINGS_INPUT = {
  /** A trailing unit is accepted and ignored. */
  unitSuffix: /\s*kpa$/i,
  integer: /^\d+(\.0+)?$/,
} as const;

export const READINGS_CANVAS = {
  width: 256,
  height: 64,
  padding: 16,
  valueFont: '600 28px "IBM Plex Mono", Menlo, Consolas, monospace',
  uiFont: '500 16px "Instrument Sans", system-ui, sans-serif',
  fontFamilies: ['"IBM Plex Mono"', '"Instrument Sans"'],
  background: '--surface',
  ink: '--ink',
  themeAttribute: 'data-theme',
  colorSchemeQuery: '(prefers-color-scheme: dark)',
} as const;

export const READINGS_CLASS = {
  root: 'readings',
  reduced: 'readings--reduced',
  source: 'readings__source material-tab',
  list: 'readings__list',
  item: 'readings__item',
  origin: 'readings__origin',
  meta: 'readings__meta',
  canvas: 'readings__canvas',
  form: 'readings__form',
  input: 'input readings__input',
  submit: 'button button--primary readings__submit',
} as const;

export const READINGS_IDS = { input: 'readings-pressure-input' } as const;
