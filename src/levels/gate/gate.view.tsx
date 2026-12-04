import { GATE_CLASS, GATE_TEXT } from './gate.config';
import type { GateViewModel } from './gate.types';

/** Pure view: host elements only, so tests can serialise the tree without a DOM. */
export function renderGateView(model: GateViewModel, onOpen: (event: MouseEvent) => void) {
  const green = model.phase === 'green';
  const rootClass = model.reducedMotion ? `${GATE_CLASS.root} ${GATE_CLASS.reduced}` : GATE_CLASS.root;
  return (
    <div class={rootClass}>
      <p class={GATE_CLASS.source}>{GATE_TEXT.source}</p>
      <div class={GATE_CLASS.seal}>
        <span class={green ? `${GATE_CLASS.lamp} ${GATE_CLASS.lampGreen}` : GATE_CLASS.lamp} aria-hidden="true" />
        <p class={GATE_CLASS.sealLabel} role="status">
          {green ? GATE_TEXT.sealLabel.green : GATE_TEXT.sealLabel.amber}
        </p>
      </div>
      <p class={GATE_CLASS.status}>{GATE_TEXT.status[model.phase]}</p>
      <button type="button" class={GATE_CLASS.open} disabled={model.disabled} onClick={onOpen}>
        {GATE_TEXT.openButton}
      </button>
    </div>
  );
}
