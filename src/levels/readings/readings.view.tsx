import { READINGS_CANVAS, READINGS_CLASS, READINGS_IDS, READINGS_SIGNATURES, READINGS_SOURCES, READINGS_TEXT } from './readings.config';
import { formatMinute } from './readings.logic';
import type { ReadingsViewHandlers, ReadingsViewModel } from './readings.types';

/** Pure view: host elements only. The values exist only on the canvases, never as text or attributes. */
export function renderReadingsView(model: ReadingsViewModel, handlers: ReadingsViewHandlers) {
  const rootClass = model.reducedMotion ? `${READINGS_CLASS.root} ${READINGS_CLASS.reduced}` : READINGS_CLASS.root;
  return (
    <div class={rootClass}>
      <p class={READINGS_CLASS.source}>{READINGS_TEXT.source}</p>
      <ul class={READINGS_CLASS.list} aria-label={READINGS_TEXT.listLabel}>
        {model.readings.map(reading => (
          <li key={reading.id} class={READINGS_CLASS.item}>
            <p class={READINGS_CLASS.origin}>{READINGS_SOURCES[reading.source]}</p>
            <p class={READINGS_CLASS.meta}>
              <span>{formatMinute(reading.minute)}</span> <span>{READINGS_SIGNATURES[reading.signature]}</span>
            </p>
            <canvas
              class={READINGS_CLASS.canvas}
              width={READINGS_CANVAS.width}
              height={READINGS_CANVAS.height}
              role="img"
              aria-label={READINGS_TEXT.canvasLabel}
              ref={element => {
                handlers.registerCanvas(reading.id, element);
              }}
            />
          </li>
        ))}
      </ul>
      <form class={READINGS_CLASS.form} onSubmit={handlers.onSubmit}>
        <label for={READINGS_IDS.input}>{READINGS_TEXT.inputLabel}</label>
        <input
          id={READINGS_IDS.input}
          class={READINGS_CLASS.input}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellcheck={false}
          value={model.value}
          disabled={model.inputDisabled}
          onInput={handlers.onInput}
        />
        <button type="submit" class={READINGS_CLASS.submit} disabled={model.submitDisabled}>
          {READINGS_TEXT.submit}
        </button>
      </form>
    </div>
  );
}
