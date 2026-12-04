import type { AnswerCheck } from '../../lib/level-registry/level-registry.types';
import type { INVOICE_KEYS } from './invoices.config';

export interface Invoice {
  /** Printed invoice number, for example "INV-4821". Unique within a level. */
  readonly id: string;
  /** Day of year, 1 to 365. Rows are sorted ascending by this. */
  readonly dayOfYear: number;
  readonly month: number;
  readonly day: number;
  readonly vendor: string;
  readonly amountCents: number;
}

export interface InvoicePlan {
  readonly invoices: readonly Invoice[];
  /** Row indices of the March run. Held in memory only, never rendered. */
  readonly marchIndices: readonly number[];
}

export interface SelectionState {
  /** Sorted row indices. */
  readonly selected: readonly number[];
  readonly anchor: number | null;
  readonly cursor: number;
}

export type SelectionKey = (typeof INVOICE_KEYS)[keyof typeof INVOICE_KEYS];

export type SelectionInput =
  | {
      readonly kind: 'click';
      readonly trusted: boolean;
      readonly index: number;
      readonly shift: boolean;
      readonly toggle: boolean;
    }
  | { readonly kind: 'key'; readonly trusted: boolean; readonly key: SelectionKey; readonly shift: boolean };

export interface ArchiveJudgement {
  readonly trusted: boolean;
  readonly selectionKey: string;
  readonly check: AnswerCheck;
}

export interface InvoicesViewModel {
  readonly rows: readonly Invoice[];
  readonly selection: SelectionState;
  readonly disabled: boolean;
  readonly reducedMotion: boolean;
}

export interface InvoicesViewHandlers {
  readonly onRowClick: (index: number, event: MouseEvent) => void;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onArchive: (event: MouseEvent) => void;
  readonly registerRow: (index: number, element: HTMLElement | null) => void;
}
