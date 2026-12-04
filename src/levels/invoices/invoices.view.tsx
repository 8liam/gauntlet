import { INVOICE_CLASS, INVOICE_TEXT } from './invoices.config';
import { formatAmount, formatInvoiceDate } from './invoices.logic';
import type { InvoicesViewHandlers, InvoicesViewModel } from './invoices.types';

/** Pure view: host elements only. Rows carry aria-selected and nothing else that depends on the answer. */
export function renderInvoicesView(model: InvoicesViewModel, handlers: InvoicesViewHandlers) {
  const rootClass = model.reducedMotion ? `${INVOICE_CLASS.root} ${INVOICE_CLASS.reduced}` : INVOICE_CLASS.root;
  return (
    <div class={rootClass}>
      <p class={INVOICE_CLASS.source}>{INVOICE_TEXT.source}</p>
      <ul
        class={INVOICE_CLASS.list}
        role="listbox"
        aria-multiselectable="true"
        aria-label={INVOICE_TEXT.listLabel}
        onKeyDown={handlers.onKeyDown}
      >
        {model.rows.map((invoice, index) => (
          <li
            key={invoice.id}
            class={INVOICE_CLASS.row}
            role="option"
            aria-selected={model.selection.selected.includes(index)}
            tabIndex={index === model.selection.cursor ? 0 : -1}
            ref={element => {
              handlers.registerRow(index, element);
            }}
            onClick={event => {
              handlers.onRowClick(index, event);
            }}
          >
            <span class={INVOICE_CLASS.id}>{invoice.id}</span>
            <span class={INVOICE_CLASS.date}>{formatInvoiceDate(invoice)}</span>
            <span class={INVOICE_CLASS.vendor}>{invoice.vendor}</span>
            <span class={INVOICE_CLASS.amount}>{formatAmount(invoice.amountCents)}</span>
          </li>
        ))}
      </ul>
      <div class={INVOICE_CLASS.footer}>
        <p class={INVOICE_CLASS.count} role="status">
          {INVOICE_TEXT.selectedCount(model.selection.selected.length)}
        </p>
        <button type="button" class={INVOICE_CLASS.archive} disabled={model.disabled} onClick={handlers.onArchive}>
          {INVOICE_TEXT.archiveButton}
        </button>
      </div>
    </div>
  );
}
