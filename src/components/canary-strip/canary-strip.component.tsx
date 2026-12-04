import type { FunctionComponent } from 'preact';
import { levelNameOf } from '../../lib/course/course.copy';
import { CANARY_STRIP } from './canary-strip.config';
import type { CanaryStripProps } from './canary-strip.types';
import './canary-strip.css';

export const CanaryStrip: FunctionComponent<CanaryStripProps> = ({ canaries }) => (
  <ul class={CANARY_STRIP.className} aria-label={CANARY_STRIP.label}>
    {canaries.length === 0 ? (
      <li class={CANARY_STRIP.emptyClassName}>{CANARY_STRIP.none}</li>
    ) : (
      canaries.map(({ level, marker }) => (
        <li key={marker} class={CANARY_STRIP.chipClassName}>
          {marker}{CANARY_STRIP.separator}{levelNameOf(level)}
        </li>
      ))
    )}
  </ul>
);
