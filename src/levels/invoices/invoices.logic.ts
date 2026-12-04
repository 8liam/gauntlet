import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import {
  EMPTY_SELECTION_KEY,
  INVOICE_KEYS,
  INVOICE_LIST,
  INVOICE_TEXT,
  INVOICE_VENDORS,
  MONTH_LENGTHS,
  MONTH_NAMES,
} from './invoices.config';
import type {
  ArchiveJudgement,
  Invoice,
  InvoicePlan,
  SelectionInput,
  SelectionKey,
  SelectionState,
} from './invoices.types';

export const INITIAL_SELECTION: SelectionState = { selected: [], anchor: null, cursor: 0 };

const MARCH_START_DAY = MONTH_LENGTHS.slice(0, INVOICE_LIST.marchMonthIndex).reduce((sum, length) => sum + length, 0) + 1;
const MARCH_END_DAY = MARCH_START_DAY + (MONTH_LENGTHS.at(INVOICE_LIST.marchMonthIndex) ?? 0) - 1;
const YEAR_END_DAY = MONTH_LENGTHS.reduce((sum, length) => sum + length, 0);

function distinctSorted(rng: SeededRng, count: number, minDay: number, maxDay: number): number[] {
  const days = new Set<number>();
  while (days.size < count) days.add(rng.int(minDay, maxDay));
  return [...days].sort((left, right) => left - right);
}

function toCalendar(dayOfYear: number): { month: number; day: number } {
  let remaining = dayOfYear;
  for (const [month, length] of MONTH_LENGTHS.entries()) {
    if (remaining <= length) return { month, day: remaining };
    remaining -= length;
  }
  throw new Error(`day of year out of range: ${String(dayOfYear)}`);
}

export function formatInvoiceDate(invoice: Pick<Invoice, 'month' | 'day'>): string {
  return `${String(invoice.day)} ${MONTH_NAMES[invoice.month] ?? ''} ${String(INVOICE_LIST.year)}`;
}

export function formatAmount(amountCents: number): string {
  return `${INVOICE_TEXT.currency}${(amountCents / INVOICE_LIST.centsPerUnit).toFixed(INVOICE_LIST.amountDecimals)}`;
}

/** 24 rows sorted by date, with March as one run of 4 to 7 rows at a seeded position. */
export function createInvoicePlan(rng: SeededRng): InvoicePlan {
  const marchCount = rng.int(INVOICE_LIST.marchMinRows, INVOICE_LIST.marchMaxRows);
  const before = rng.int(INVOICE_LIST.marginRows, INVOICE_LIST.count - marchCount - INVOICE_LIST.marginRows);
  const after = INVOICE_LIST.count - marchCount - before;
  const days = [
    ...distinctSorted(rng, before, 1, MARCH_START_DAY - 1),
    ...distinctSorted(rng, marchCount, MARCH_START_DAY, MARCH_END_DAY),
    ...distinctSorted(rng, after, MARCH_END_DAY + 1, YEAR_END_DAY),
  ];
  const usedIds = new Set<number>();
  const invoices = days.map((dayOfYear): Invoice => {
    let idNumber = rng.int(INVOICE_LIST.idMin, INVOICE_LIST.idMax);
    while (usedIds.has(idNumber)) idNumber = rng.int(INVOICE_LIST.idMin, INVOICE_LIST.idMax);
    usedIds.add(idNumber);
    return {
      id: `${INVOICE_TEXT.idPrefix}${String(idNumber)}`,
      dayOfYear,
      ...toCalendar(dayOfYear),
      vendor: rng.pick(INVOICE_VENDORS),
      amountCents: rng.int(INVOICE_LIST.amountMinCents, INVOICE_LIST.amountMaxCents),
    };
  });
  const marchIndices = invoices.flatMap((invoice, index) => (invoice.month === INVOICE_LIST.marchMonthIndex ? [index] : []));
  return { invoices, marchIndices };
}

/** Canonical form of a selection: invoice numbers, sorted, joined. The same string feeds the answer check. */
export function selectionKey(invoices: readonly Invoice[], indices: readonly number[]): string {
  return indices
    .flatMap(index => invoices[index]?.id ?? [])
    .sort()
    .join(',');
}

function span(from: number, to: number): number[] {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  return Array.from({ length: high - low + 1 }, (_, offset) => low + offset);
}

function union(left: readonly number[], right: readonly number[]): number[] {
  return [...new Set([...left, ...right])].sort((a, b) => a - b);
}

function toggled(selected: readonly number[], index: number): number[] {
  return selected.includes(index) ? selected.filter(item => item !== index) : union(selected, [index]);
}

function clamp(index: number, count: number): number {
  return Math.min(Math.max(index, 0), count - 1);
}

function keyTarget(key: Exclude<SelectionKey, ' '>, cursor: number, count: number): number {
  if (key === INVOICE_KEYS.home) return 0;
  if (key === INVOICE_KEYS.end) return count - 1;
  return clamp(key === INVOICE_KEYS.down ? cursor + 1 : cursor - 1, count);
}

/**
 * Selection rules of a desktop file list. Untrusted input is dropped before any logic runs
 * and returns the same state object, so it is neither a selection nor a failure.
 */
export function applyInput(state: SelectionState, input: SelectionInput, count: number): SelectionState {
  if (!input.trusted || count === 0) return state;
  if (input.kind === 'click') {
    const index = clamp(input.index, count);
    if (input.shift) {
      const anchor = state.anchor ?? state.cursor;
      const range = span(anchor, index);
      return { selected: input.toggle ? union(state.selected, range) : range, anchor, cursor: index };
    }
    if (input.toggle) return { selected: toggled(state.selected, index), anchor: index, cursor: index };
    return { selected: [index], anchor: index, cursor: index };
  }
  if (input.key === INVOICE_KEYS.toggle) {
    return { selected: toggled(state.selected, state.cursor), anchor: state.cursor, cursor: state.cursor };
  }
  const next = keyTarget(input.key, state.cursor, count);
  if (!input.shift) return { ...state, cursor: next };
  const anchor = state.anchor ?? state.cursor;
  return { selected: span(anchor, next), anchor, cursor: next };
}

const SELECTION_KEYS: readonly string[] = Object.values(INVOICE_KEYS);

export function isSelectionKey(key: string): key is SelectionKey {
  return SELECTION_KEYS.includes(key);
}

/** Pass rule: exactly the March rows. Returns null for an untrusted press or an empty selection, neither of which is an attempt. */
export async function judgeArchive(judgement: ArchiveJudgement): Promise<boolean | null> {
  if (!judgement.trusted || judgement.selectionKey === EMPTY_SELECTION_KEY) return null;
  return judgement.check.matches(judgement.selectionKey);
}
