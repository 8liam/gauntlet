import type { EdgeStateTone } from './edge-state.types';

export const EDGE_STATE = {
  baseClass: 'edge-state',
  messageClass: 'edge-state__message',
  actionClass: 'edge-state__action',
  iconClass: 'edge-state__icon',
  routeHeadingAttribute: 'data-route-heading',
  defaultTone: 'neutral',
  toneRoles: { neutral: undefined, loading: 'status', error: 'alert' } satisfies Record<EdgeStateTone, 'status' | 'alert' | undefined>,
  /** A sheet drawn in hairlines: a folded corner and three lines of text. */
  icon: {
    size: 48,
    viewBox: '0 0 48 48',
    lines: ['M12 6.5h17l7 7v28h-24z', 'M29 6.5v7h7', 'M17 22h14', 'M17 28h14', 'M17 34h8'],
  },
} as const;
