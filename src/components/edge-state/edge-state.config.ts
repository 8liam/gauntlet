import type { EdgeStateTone } from './edge-state.types';

export const EDGE_STATE = {
  baseClass: 'edge-state',
  messageClass: 'edge-state__message',
  actionClass: 'edge-state__action',
  iconClass: 'edge-state__icon',
  routeHeadingAttribute: 'data-route-heading',
  defaultTone: 'neutral',
  toneRoles: { neutral: undefined, loading: 'status', error: 'alert' } satisfies Record<EdgeStateTone, 'status' | 'alert' | undefined>,
  icon: { size: 48, viewBox: '0 0 48 48', lines: ['M8 14h32', 'M8 24h32', 'M8 34h20'] },
} as const;
