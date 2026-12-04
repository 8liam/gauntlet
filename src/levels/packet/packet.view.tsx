import type { FunctionComponent } from 'preact';
import { PACKET_CANVAS, PACKET_CLASS, PACKET_CONFIG, PACKET_HANDBOOK, PACKET_TEXT } from './packet.config';
import { canSubmit, canvasHeight } from './packet.logic';
import type { PacketViewProps } from './packet.types';

export const PacketView: FunctionComponent<PacketViewProps> = props => {
  const { canvasRef, reference, open, passed, reducedMotion } = props;
  const rootClass = reducedMotion ? `${PACKET_CLASS.root} ${PACKET_CLASS.reduced}` : PACKET_CLASS.root;
  return (
    <div class={rootClass}>
      <section class={PACKET_CLASS.panel} aria-label={PACKET_TEXT.materialTab}>
        <p class={PACKET_CLASS.tab}>{PACKET_TEXT.manifestTab}</p>
        <canvas
          ref={canvasRef}
          class={PACKET_CLASS.canvas}
          width={PACKET_CANVAS.width * PACKET_CANVAS.pixelRatio}
          height={canvasHeight() * PACKET_CANVAS.pixelRatio}
          role="img"
          aria-label={PACKET_TEXT.manifestLabel}
        />
      </section>
      <section class={`${PACKET_CLASS.panel} ${PACKET_CLASS.handbook}`} aria-label={PACKET_TEXT.handbookTab}>
        <p class={PACKET_CLASS.tab}>{PACKET_TEXT.handbookTab}</p>
        {PACKET_HANDBOOK.map(section => (
          <section key={section.id} class={PACKET_CLASS.section}>
            <h2>{section.heading}</h2>
            <p>{section.body}</p>
          </section>
        ))}
      </section>
      <form
        onSubmit={event => {
          event.preventDefault();
          props.onSubmit(event);
        }}
      >
        <label class={PACKET_CLASS.field}>
          <span>{PACKET_TEXT.referenceLabel}</span>
          <input
            type="text"
            name="reference"
            autoComplete="off"
            spellcheck={false}
            maxLength={PACKET_CONFIG.referenceLength * 2}
            value={reference}
            disabled={!open}
            onInput={event => {
              props.onReferenceInput(event.currentTarget.value);
            }}
          />
        </label>
        <button type="submit" class={PACKET_CLASS.button} disabled={!open || !canSubmit(reference)}>
          {PACKET_TEXT.submitButton}
        </button>
      </form>
      <p class={PACKET_CLASS.status} role="status">
        {passed ? PACKET_TEXT.passedLine : ''}
      </p>
    </div>
  );
};
