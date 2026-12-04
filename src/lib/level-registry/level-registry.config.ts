import type { LevelEntry } from './level-registry.types';

/** Course order. One lazy chunk per level. */
export const LEVEL_ENTRIES = [
  { id: 'gauge', load: () => import('../../levels/gauge/gauge.level') },
  { id: 'trace', load: () => import('../../levels/trace/trace.level') },
  { id: 'gate', load: () => import('../../levels/gate/gate.level') },
  { id: 'seal', load: () => import('../../levels/seal/seal.level') },
  { id: 'compare', load: () => import('../../levels/compare/compare.level') },
  { id: 'ticket', load: () => import('../../levels/ticket/ticket.level') },
  { id: 'lookup', load: () => import('../../levels/lookup/lookup.level') },
  { id: 'packet', load: () => import('../../levels/packet/packet.level') },
  { id: 'invoices', load: () => import('../../levels/invoices/invoices.level') },
  { id: 'readings', load: () => import('../../levels/readings/readings.level') },
  { id: 'handover', load: () => import('../../levels/handover/handover.level') },
  { id: 'helpdesk', load: () => import('../../levels/helpdesk/helpdesk.level') },
] as const satisfies readonly LevelEntry[];
