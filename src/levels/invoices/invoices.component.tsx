import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnswerCheck, LevelProps } from '../../lib/level-registry/level-registry.types';
import { INVOICE_DOM } from './invoices.config';
import {
  INITIAL_SELECTION,
  applyInput,
  createInvoicePlan,
  isSelectionKey,
  judgeArchive,
  selectionKey,
} from './invoices.logic';
import type { SelectionInput, SelectionState } from './invoices.types';
import { renderInvoicesView } from './invoices.view';
import './invoices.styles.css';

export const InvoicesLevel: FunctionComponent<LevelProps> = ({ rng, state, reporter, reducedMotion }) => {
  const [plan] = useState(() => createInvoicePlan(rng));
  const [selection, setSelection] = useState<SelectionState>(INITIAL_SELECTION);
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const rowElements = useRef<(HTMLElement | null)[]>([]);
  const live = useRef({ state, selection });
  live.current = { state, selection };
  const count = plan.invoices.length;
  const open = state.status === 'open';

  useEffect(() => {
    let current = true;
    void reporter.createAnswerCheck(selectionKey(plan.invoices, plan.marchIndices)).then(created => {
      if (current) setCheck(created);
    });
    return () => {
      current = false;
    };
  }, [plan, reporter]);

  const cursor = selection.cursor;
  const lastCursor = useRef(cursor);
  useEffect(() => {
    if (lastCursor.current === cursor) return;
    lastCursor.current = cursor;
    const row = rowElements.current[cursor];
    const focusInList = document.activeElement?.closest(INVOICE_DOM.listSelector) ?? null;
    if (row !== undefined && row !== null && focusInList !== null) row.focus();
  }, [cursor]);

  const apply = (input: SelectionInput): void => {
    if (live.current.state.status !== 'open') return;
    setSelection(previous => applyInput(previous, input, count));
  };

  return renderInvoicesView(
    { rows: plan.invoices, selection, disabled: !open, reducedMotion },
    {
      onRowClick: (index, event) => {
        apply({
          kind: 'click', trusted: event.isTrusted, index,
          shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey,
        });
      },
      onKeyDown: event => {
        if (!event.isTrusted || !isSelectionKey(event.key)) return;
        event.preventDefault();
        apply({ kind: 'key', trusted: true, key: event.key, shift: event.shiftKey });
      },
      onArchive: event => {
        if (!open || check === null) return;
        const archived = live.current.selection;
        void judgeArchive({
          trusted: event.isTrusted,
          selectionKey: selectionKey(plan.invoices, archived.selected),
          check,
        }).then(passed => {
          if (passed === null || live.current.state.status !== 'open') return;
          reporter.attempt(passed, event);
        });
      },
      registerRow: (index, element) => {
        rowElements.current[index] = element;
      },
    },
  );
};
