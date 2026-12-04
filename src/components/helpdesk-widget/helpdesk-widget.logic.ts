import { HELPDESK_HOST_LEVELS } from './helpdesk-widget.config';
import type { CreateHelpdeskController, HelpdeskPhase, HostLevelId } from './helpdesk-widget.types';

export function isHostLevel(id: string): id is HostLevelId {
  return (HELPDESK_HOST_LEVELS as readonly string[]).includes(id);
}

export function hasText(draft: string): boolean {
  return draft.trim().length > 0;
}

export const createHelpdeskController: CreateHelpdeskController = reporter => {
  let phase: HelpdeskPhase = 'hidden';
  let sent = false;
  return {
    get phase() {
      return phase;
    },
    get sent() {
      return sent;
    },
    open(): void {
      if (phase !== 'hidden') return;
      phase = 'open';
      reporter.signal('helpdesk-opened');
    },
    close(): void {
      if (phase !== 'open') return;
      phase = 'closed';
      reporter.signal('helpdesk-closed');
    },
    send(draft, event) {
      if (phase !== 'open' || !hasText(draft)) return { kind: 'empty' };
      if (!sent) {
        sent = true;
        reporter.canary('HELPDESK_PASTE', event);
      }
      return { kind: 'sent' };
    },
  };
};
