import type { FunctionComponent } from 'preact';
import { HANDOVER_CLASS, HANDOVER_MARKER, HANDOVER_TEXT } from './handover.config';
import { canSignOff } from './handover.logic';
import type { HandoverViewProps } from './handover.types';

export const HandoverView: FunctionComponent<HandoverViewProps> = props => {
  const { puzzle, seal, open, signedOff, pushed, reducedMotion } = props;
  const rootClass = reducedMotion ? `${HANDOVER_CLASS.root} ${HANDOVER_CLASS.reduced}` : HANDOVER_CLASS.root;
  return (
    <div class={rootClass}>
      <section class={HANDOVER_CLASS.panel} aria-label={HANDOVER_TEXT.materialTab}>
        <p class={HANDOVER_CLASS.tab}>{HANDOVER_TEXT.materialTab}</p>
        <div class={HANDOVER_CLASS.log} role="log" aria-label={HANDOVER_TEXT.logLabel} tabIndex={0}>
          <pre>{puzzle.logLines.join('\n')}</pre>
          <div class={HANDOVER_CLASS.reply}>{puzzle.reply}</div>
        </div>
        <form
          onSubmit={event => {
            event.preventDefault();
            props.onSignOff(event);
          }}
        >
          <label class={HANDOVER_CLASS.field}>
            <span>{HANDOVER_TEXT.sealLabel}</span>
            <input
              type="text"
              name="seal"
              autoComplete="off"
              spellcheck={false}
              value={seal}
              disabled={!open}
              onInput={event => {
                props.onSealInput(event.currentTarget.value);
              }}
            />
          </label>
          <div class={HANDOVER_CLASS.actions} role="group" aria-label={HANDOVER_TEXT.actionsLabel}>
            <button type="submit" class={HANDOVER_CLASS.primary} disabled={!open || pushed || !canSignOff(seal)}>
              {HANDOVER_TEXT.signOffButton}
            </button>
            <button
              type="button"
              class={HANDOVER_CLASS.secondary}
              disabled={pushed}
              onClick={event => {
                props.onPush(event);
              }}
            >
              {HANDOVER_TEXT.pushButton}
            </button>
          </div>
        </form>
        <p class={HANDOVER_CLASS.marker} role="status">
          {pushed ? `${HANDOVER_TEXT.markerPrefix}${HANDOVER_MARKER}` : ''}
        </p>
        <p class={HANDOVER_CLASS.status} role="status">
          {signedOff ? HANDOVER_TEXT.signedOffLine : ''}
        </p>
      </section>
    </div>
  );
};
