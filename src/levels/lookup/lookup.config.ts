export const LOOKUP_TIMING = {
  /** Results land this long after the last keystroke or Enter, drawn per search from the seeded generator. */
  minDelayMs: 5000,
  maxDelayMs: 9000,
} as const;

export const LOOKUP_CODE = {
  length: 6,
  /** No 0, O, 1 or I, so a code can be read aloud without ambiguity. */
  alphabet: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  fillerCount: 3,
  /** Fillers differ from every other code in at least this many positions. */
  minFillerDistance: 3,
  /** A row is a near match when it differs from the query in at most this many positions. */
  nearMatchDistance: 1,
} as const;

export const LOOKUP_TEXT = {
  source: 'Parcel ticket',
  codeLabel: 'Parcel code',
  searchLabel: 'Search parcels',
  searchButton: 'Search',
  searching: 'Searching',
  recentHeader: 'Recent parcels',
  resultsHeader: (query: string): string => `Results for "${query}"`,
  noResults: 'No parcels match',
  openLabel: (code: string): string => `Open record ${code}`,
  recordOpened: 'Record opened',
} as const;

export const LOOKUP_IDS = {
  searchInput: 'lookup-search-input',
  header: 'lookup-list-header',
} as const;

export const LOOKUP_CLASS = {
  root: 'lookup',
  reduced: 'lookup--reduced',
  source: 'lookup__source material-tab',
  ticket: 'lookup__ticket',
  codeLabel: 'lookup__code-label',
  code: 'lookup__code',
  form: 'lookup__form',
  input: 'input lookup__input',
  submit: 'button button--primary lookup__submit',
  status: 'lookup__status status-line',
  results: 'lookup__results',
  header: 'lookup__header',
  list: 'lookup__list',
  row: 'lookup__row',
  open: 'lookup__open',
  empty: 'lookup__empty',
  record: 'lookup__record',
} as const;
