import type { AnswerCheck } from '../../lib/level-registry/level-registry.types';
import type { READINGS_SIGNATURES, READINGS_SOURCES } from './readings.config';

export type ReadingSource = keyof typeof READINGS_SOURCES;
export type ReadingSignature = keyof typeof READINGS_SIGNATURES;

export interface Reading {
  /** Position-based id, so nothing about it hints at the answer. */
  readonly id: string;
  readonly source: ReadingSource;
  readonly signature: ReadingSignature;
  readonly minute: number;
  readonly valueKpa: number;
}

export interface ReadingsPlan {
  /** Readings in the order they are listed, which is shuffled. */
  readonly readings: readonly Reading[];
  /** Value of the most recent signed reading. Held in memory only, never rendered as text. */
  readonly answerKpa: number;
}

export interface ReadingJudgement {
  readonly check: AnswerCheck;
  readonly raw: string;
}

export interface ReadingsViewModel {
  readonly readings: readonly Reading[];
  readonly value: string;
  readonly submitDisabled: boolean;
  readonly inputDisabled: boolean;
  readonly reducedMotion: boolean;
}

export interface ReadingsViewHandlers {
  readonly onInput: (event: Event) => void;
  readonly onSubmit: (event: Event) => void;
  readonly registerCanvas: (readingId: string, element: HTMLCanvasElement | null) => void;
}
