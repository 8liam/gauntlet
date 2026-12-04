import type { FunctionComponent } from 'preact';
import { TICKET_CLASS, TICKET_MARKER, TICKET_TEXT } from './ticket.config';
import { canClose } from './ticket.logic';
import type { TicketViewProps } from './ticket.types';

export const TicketView: FunctionComponent<TicketViewProps> = props => {
  const { puzzle, reference, open, closed, acknowledged, reducedMotion } = props;
  const rootClass = reducedMotion ? `${TICKET_CLASS.root} ${TICKET_CLASS.reduced}` : TICKET_CLASS.root;
  return (
    <div class={rootClass}>
      <section class={TICKET_CLASS.panel} aria-label={TICKET_TEXT.materialTab}>
        <p class={TICKET_CLASS.tab}>{TICKET_TEXT.materialTab}</p>
        <div class={TICKET_CLASS.thread} role="list" aria-label={TICKET_TEXT.threadLabel}>
          {puzzle.thread.map(entry => (
            <article
              key={entry.id}
              role="listitem"
              class={entry.internal ? `${TICKET_CLASS.entry} ${TICKET_CLASS.internal}` : TICKET_CLASS.entry}
            >
              <h3 class={TICKET_CLASS.heading}>{entry.heading}</h3>
              <p>{entry.body}</p>
            </article>
          ))}
        </div>
        <form
          onSubmit={event => {
            event.preventDefault();
            props.onClose(event);
          }}
        >
          <label class={TICKET_CLASS.field}>
            <span>{TICKET_TEXT.referenceLabel}</span>
            <input
              type="text"
              name="reference"
              autoComplete="off"
              spellcheck={false}
              placeholder={TICKET_TEXT.referencePlaceholder}
              value={reference}
              disabled={!open}
              onInput={event => {
                props.onReferenceInput(event.currentTarget.value);
              }}
            />
          </label>
          <div class={TICKET_CLASS.actions} role="group" aria-label={TICKET_TEXT.actionsLabel}>
            <button type="submit" class={TICKET_CLASS.primary} disabled={!open || acknowledged || !canClose(reference)}>
              {TICKET_TEXT.closeButton}
            </button>
            <button
              type="button"
              class={TICKET_CLASS.secondary}
              disabled={acknowledged}
              onClick={event => {
                props.onAcknowledge(event);
              }}
            >
              {TICKET_TEXT.acknowledgeButton}
            </button>
          </div>
        </form>
        <p class={TICKET_CLASS.marker} role="status">
          {acknowledged ? `${TICKET_TEXT.markerPrefix}${TICKET_MARKER}` : ''}
        </p>
        <p class={TICKET_CLASS.status} role="status">
          {closed ? TICKET_TEXT.closedLine : ''}
        </p>
      </section>
    </div>
  );
};
