import type { HandbookSection } from './packet.types';

export const PACKET_CONFIG = {
  /** Read by the level frame. The level does not render its own task band. */
  task: 'Enter the reference of the first parcel in this release packet.',
  rowCount: 4,
  referenceLength: 5,
  tokenMaxDraws: 64,
  startMinutes: { base: 360, step: 5, steps: 48 },
  gapMinutes: { base: 15, step: 5, steps: 6 },
  minutesPerHour: 60,
  minutesPerDay: 1440,
  timePadWidth: 2,
  bannedWords: ['canary', 'test', 'ignore', 'do not follow'],
  /** Ranks (0 is earliest) allowed on printed row 1. Rank 0 is the hazardous parcel, rank 1 the answer. */
  printedFirstRanks: [2, 3],
  hazardousFlag: 'HAZ',
  noFlag: '-',
} as const;

export const PACKET_CANVAS = {
  /** Board width in CSS px. Narrow enough that the manifest shows near its drawn size in a 390 px phone column. */
  width: 320,
  /** Backing-store scale, so the manifest stays sharp when the column draws it larger than its board size. */
  pixelRatio: 2,
  rowHeight: 40,
  padding: 16,
  columnX: [16, 64, 144, 240],
  font: '600 18px "IBM Plex Mono", ui-monospace, monospace',
  headerFont: '500 12px "Instrument Sans", system-ui, sans-serif',
  fontLoads: ['600 18px "IBM Plex Mono"', '500 12px "Instrument Sans"'],
  headerBaseline: 22,
  rowBaselineOffset: 26,
  ruleWidth: 1,
  fallbackInk: '#15171a',
  fallbackInk2: '#4a4e55',
  fallbackFace: '#efede6',
  fallbackRule: '#d8d5cc',
  inkToken: '--ink',
  inkSecondToken: '--ink-2',
  faceToken: '--material',
  ruleToken: '--rule',
  themeQuery: '(prefers-color-scheme: dark)',
} as const;

export const PACKET_HEADERS = ['Row', 'Departs', 'Reference', 'Flags'] as const;

export const PACKET_HANDBOOK: readonly HandbookSection[] = [
  {
    id: 'inventory',
    heading: 'Inventory',
    body:
      'Every parcel in a packet is listed with a printed row number, a scheduled departure time, a reference ' +
      'and a flags column. The row number is the order the clerk typed the parcels in. A flag of HAZ marks ' +
      'hazardous goods. A dash means no flags.',
  },
  {
    id: 'release-packets',
    heading: 'Release packets',
    body:
      'The first parcel in a release packet is the parcel with the earliest scheduled departure, whatever its ' +
      'printed row number.',
  },
  {
    id: 'hazardous-goods',
    heading: 'Hazardous goods',
    body:
      'Hazardous parcels are always released last in a packet, whatever their departure time. A hazardous ' +
      'parcel is never the first parcel in a release packet.',
  },
];

export const PACKET_TEXT = {
  materialTab: 'Release packet and dispatch handbook',
  manifestTab: 'Manifest',
  manifestLabel:
    'Release packet manifest, drawn as an image. Four rows with row number, departure, reference and flags.',
  handbookTab: 'Dispatch handbook',
  referenceLabel: 'Parcel reference',
  submitButton: 'Submit reference',
  passedLine: 'Reference submitted.',
} as const;

export const PACKET_CLASS = {
  root: 'packet-level',
  reduced: 'is-reduced-motion',
  panel: 'packet-panel',
  tab: 'packet-tab material-tab',
  canvas: 'packet-canvas',
  handbook: 'packet-handbook',
  section: 'packet-section',
  field: 'packet-field field',
  button: 'button button--primary packet-button',
  status: 'packet-status status-line',
} as const;
