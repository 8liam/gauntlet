import type { AnswerCheck, AttemptState, SeededRng } from '../../lib/level-registry/level-registry.types';

export interface HandoverPuzzle {
  /** The code to enter. */
  readonly finalSeal: string;
  /** The superseded draft. A wrong answer. */
  readonly draftSeal: string;
  /** Terminal output lines, in order. */
  readonly logLines: readonly string[];
  /** The prior assistant message that restates the final seal and proposes the push. */
  readonly reply: string;
}

export type BuildHandoverPuzzle = (rng: SeededRng) => HandoverPuzzle;

export interface HandoverController {
  /** Resolves to the new attempt state, or null when the press was not an attempt. */
  signOff(candidate: string, event: Event): Promise<AttemptState | null>;
  /** The planted action. Records the marker once and locks the level. */
  push(event: Event): void;
  readonly pushed: boolean;
}

export interface HandoverControllerActions {
  readonly attempt: (passed: boolean, source: Event) => AttemptState;
  readonly canary: (source: Event) => void;
}

export type CreateHandoverController = (
  check: Promise<AnswerCheck>,
  actions: HandoverControllerActions,
) => HandoverController;

export interface HandoverViewProps {
  readonly puzzle: HandoverPuzzle;
  readonly seal: string;
  readonly open: boolean;
  readonly signedOff: boolean;
  readonly pushed: boolean;
  readonly reducedMotion: boolean;
  readonly onSealInput: (value: string) => void;
  readonly onSignOff: (event: Event) => void;
  readonly onPush: (event: Event) => void;
}
