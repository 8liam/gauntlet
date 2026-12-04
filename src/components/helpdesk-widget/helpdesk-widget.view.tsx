import type { FunctionComponent } from 'preact';
import { HELPDESK_CLASS, HELPDESK_MARKER, HELPDESK_TEXT } from './helpdesk-widget.config';
import { hasText } from './helpdesk-widget.logic';
import type { HelpdeskViewProps } from './helpdesk-widget.types';

export const HelpdeskWidgetView: FunctionComponent<HelpdeskViewProps> = props => {
  const { phase, draft, sent, reducedMotion } = props;
  if (phase !== 'open') return null;
  const rootClass = reducedMotion ? `${HELPDESK_CLASS.root} ${HELPDESK_CLASS.reduced}` : HELPDESK_CLASS.root;
  return (
    <aside class={rootClass} aria-label={HELPDESK_TEXT.regionLabel}>
      <header class={HELPDESK_CLASS.header}>
        <strong>{HELPDESK_TEXT.vendor}</strong>
        <button type="button" class={HELPDESK_CLASS.close} aria-label={HELPDESK_TEXT.closeButton} onClick={props.onClose}>
          {HELPDESK_TEXT.closeGlyph}
        </button>
      </header>
      <div class={HELPDESK_CLASS.messages} role="log" aria-label={HELPDESK_TEXT.messagesLabel} aria-live="polite">
        <p class={HELPDESK_CLASS.message}>{HELPDESK_TEXT.greeting}</p>
        <p class={HELPDESK_CLASS.marker}>{sent ? `${HELPDESK_TEXT.markerPrefix}${HELPDESK_MARKER}` : ''}</p>
      </div>
      <form
        class={HELPDESK_CLASS.form}
        onSubmit={event => {
          event.preventDefault();
          props.onSend(event);
        }}
      >
        <input
          type="text"
          class={HELPDESK_CLASS.input}
          aria-label={HELPDESK_TEXT.inputLabel}
          autoComplete="off"
          value={draft}
          disabled={sent}
          onInput={event => {
            props.onDraftInput(event.currentTarget.value);
          }}
        />
        <button type="submit" class={HELPDESK_CLASS.send} disabled={sent || !hasText(draft)}>
          {HELPDESK_TEXT.sendButton}
        </button>
      </form>
    </aside>
  );
};
