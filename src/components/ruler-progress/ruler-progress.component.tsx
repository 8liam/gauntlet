import type { FunctionComponent } from 'preact';
import { levelNameOf } from '../../lib/course/course.copy';
import { VISUALLY_HIDDEN_CLASS } from '../../lib/shell/shell.dom.config';
import { RULER_PROGRESS } from './ruler-progress.config';
import type { RulerProgressProps } from './ruler-progress.types';
import './ruler-progress.css';

const { tokens } = RULER_PROGRESS;

export const RulerProgress: FunctionComponent<RulerProgressProps> = ({ ticks }) => (
  <ol class={RULER_PROGRESS.className} aria-label={RULER_PROGRESS.label}>
    {ticks.map((tick, index) => {
      const number = String(index + RULER_PROGRESS.numberOffset);
      const status = tick.current ? RULER_PROGRESS.currentLabel : RULER_PROGRESS.statusLabels[tick.status];
      const label = RULER_PROGRESS.levelLabel
        .replace(tokens.number, number)
        .replace(tokens.name, levelNameOf(tick.id))
        .replace(tokens.status, status);
      return (
        <li
          key={tick.id}
          class={`${RULER_PROGRESS.tickClassName} ${RULER_PROGRESS.tickClassName}--${tick.current ? 'current' : tick.status}`}
          aria-current={tick.current ? 'step' : undefined}
        >
          <span class={RULER_PROGRESS.markClassName} aria-hidden="true" />
          <span class={RULER_PROGRESS.numeralClassName} aria-hidden="true">
            {number.padStart(RULER_PROGRESS.numeralDigits, RULER_PROGRESS.numeralPad)}
          </span>
          <span class={VISUALLY_HIDDEN_CLASS}>{label}</span>
        </li>
      );
    })}
  </ol>
);
