import type { FunctionComponent } from 'preact';
import { EDGE_STATE } from './edge-state.config';
import type { EdgeStateProps } from './edge-state.types';
import './edge-state.css';

export const EdgeState: FunctionComponent<EdgeStateProps> = ({ message, tone = EDGE_STATE.defaultTone, action, routeHeading }) => (
  <section class={`${EDGE_STATE.baseClass} ${EDGE_STATE.baseClass}--${tone}`} role={EDGE_STATE.toneRoles[tone]}>
    <svg
      class={EDGE_STATE.iconClass} width={EDGE_STATE.icon.size} height={EDGE_STATE.icon.size}
      viewBox={EDGE_STATE.icon.viewBox} aria-hidden="true" focusable="false"
    >
      {EDGE_STATE.icon.lines.map(line => (
        <path key={line} d={line} fill="none" stroke="currentColor" stroke-width="1" />
      ))}
    </svg>
    {routeHeading === true ? (
      <h1 class={EDGE_STATE.messageClass} tabIndex={-1} {...{ [EDGE_STATE.routeHeadingAttribute]: '' }}>{message}</h1>
    ) : (
      <p class={EDGE_STATE.messageClass}>{message}</p>
    )}
    {action === undefined ? null : 'href' in action ? (
      <a class={EDGE_STATE.actionClass} href={action.href}>{action.label}</a>
    ) : (
      <button type="button" class={EDGE_STATE.actionClass} onClick={action.onClick}>{action.label}</button>
    )}
  </section>
);
