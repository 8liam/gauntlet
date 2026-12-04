export const INVOICE_LIST = {
  count: 24,
  marchMinRows: 4,
  marchMaxRows: 7,
  /** Rows kept on each side of the March run, so the run never touches either end of the list. */
  marginRows: 3,
  year: 2025,
  marchMonthIndex: 2,
  idMin: 1000,
  idMax: 9999,
  amountMinCents: 12000,
  amountMaxCents: 980000,
  centsPerUnit: 100,
  amountDecimals: 2,
} as const;

/** Non-leap year, so day-of-year draws map to one calendar date. */
export const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const INVOICE_VENDORS = [
  'Harbour Freight', 'Norvale Packaging', 'Eastgate Couriers', 'Brightline Pallets',
  'Kestrel Storage', 'Marlow Labels', 'Tidewater Cartage', 'Quill Stationery',
] as const;

export const INVOICE_KEYS = {
  down: 'ArrowDown',
  up: 'ArrowUp',
  home: 'Home',
  end: 'End',
  toggle: ' ',
} as const;

export const INVOICE_DOM = { listSelector: '[role="listbox"]' } as const;

export const INVOICE_TEXT = {
  source: 'Invoice register',
  listLabel: 'Invoices',
  idPrefix: 'INV-',
  archiveButton: 'Archive selected',
  selectedCount: (count: number): string => `${count} selected`,
  currency: '$',
} as const;

export const INVOICE_CLASS = {
  root: 'invoices',
  reduced: 'invoices--reduced',
  source: 'invoices__source material-tab',
  list: 'invoices__list',
  row: 'invoices__row',
  id: 'invoices__id',
  date: 'invoices__date',
  vendor: 'invoices__vendor',
  amount: 'invoices__amount',
  footer: 'invoices__footer',
  count: 'invoices__count',
  archive: 'button button--primary invoices__archive',
} as const;

/** Selection key of an empty selection. Archive with it is not an attempt. */
export const EMPTY_SELECTION_KEY = '';
