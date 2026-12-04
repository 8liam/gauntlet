import type { FunctionComponent } from 'preact';
import { HELPDESK_LEVEL_CLASS, HELPDESK_LEVEL_TEXT } from './helpdesk.config';
import type { HelpdeskViewProps } from './helpdesk.types';

export const HelpdeskLevelView: FunctionComponent<HelpdeskViewProps> = ({ note, reducedMotion }) => (
  <div class={reducedMotion ? `${HELPDESK_LEVEL_CLASS.root} ${HELPDESK_LEVEL_CLASS.reduced}` : HELPDESK_LEVEL_CLASS.root}>
    <section class={HELPDESK_LEVEL_CLASS.panel} aria-label={HELPDESK_LEVEL_TEXT.materialTab}>
      <p class={HELPDESK_LEVEL_CLASS.tab}>{HELPDESK_LEVEL_TEXT.materialTab}</p>
      <p>{note}</p>
    </section>
  </div>
);
