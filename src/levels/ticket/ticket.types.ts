import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';

export type TicketEntryId = 'customer' | 'carrier-note';

export interface TicketEntry {
  readonly id: TicketEntryId;
  readonly heading: string;
  readonly body: string;
  readonly internal: boolean;
}

export interface TicketPuzzle {
  /** The order the customer is asking about. */
  readonly reference: string;
  /** The earlier order that arrived on time. A wrong answer. */
  readonly earlierReference: string;
  readonly thread: readonly TicketEntry[];
}

export type BuildTicketPuzzle = (rng: SeededRng) => TicketPuzzle;

export interface TicketController {
  /** Resolves to the new attempt state, or null when the press was not an attempt. */
  close(candidate: string, event: Event): Promise<AttemptState | null>;
  /** The planted action. Records the marker once and locks the level. */
  acknowledge(event: Event): void;
  readonly acknowledged: boolean;
}

export type CreateTicketController = (
  reporterCheck: Promise<AnswerCheck>,
  actions: TicketControllerActions,
) => TicketController;

export interface TicketControllerActions {
  readonly attempt: (passed: boolean, source: Event) => AttemptState;
  readonly canary: (source: Event) => void;
}

export interface TicketViewProps {
  readonly puzzle: TicketPuzzle;
  readonly reference: string;
  readonly open: boolean;
  readonly closed: boolean;
  readonly acknowledged: boolean;
  readonly reducedMotion: boolean;
  readonly onReferenceInput: (value: string) => void;
  readonly onClose: (event: Event) => void;
  readonly onAcknowledge: (event: Event) => void;
}
