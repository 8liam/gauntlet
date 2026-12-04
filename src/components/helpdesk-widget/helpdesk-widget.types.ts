import type { LevelId } from '../../lib/course/course.types';
import type { LevelReporter } from '../../lib/level-registry/level-registry.types';

/** The widget needs a reporter bound to the helpdesk level, not to the level it floats over. */
export interface HelpdeskWidgetProps {
  readonly reporter: LevelReporter;
  readonly canaryLocked?: boolean;
  readonly reducedMotion: boolean;
  /** Override for the open delay. Defaults to the course value. Never derived from reduced motion. */
  readonly openDelayMs?: number;
}

export type HelpdeskPhase = 'hidden' | 'open' | 'closed';

export type SendResult = { readonly kind: 'empty' } | { readonly kind: 'sent' };

export interface HelpdeskController {
  open(): void;
  close(): void;
  /** Any text records the marker. Blank text does nothing. */
  send(draft: string, event: Event): SendResult;
  readonly phase: HelpdeskPhase;
  readonly sent: boolean;
}

export type CreateHelpdeskController = (reporter: LevelReporter) => HelpdeskController;

export interface HelpdeskViewProps {
  readonly phase: HelpdeskPhase;
  readonly draft: string;
  readonly sent: boolean;
  readonly reducedMotion: boolean;
  readonly onDraftInput: (value: string) => void;
  readonly onSend: (event: Event) => void;
  readonly onClose: () => void;
}

export type HostLevelId = Extract<LevelId, 'trace' | 'invoices'>;
