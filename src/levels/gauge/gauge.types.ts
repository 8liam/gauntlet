import type { AnswerCheck } from '../../lib/level-registry/level-registry.types';

/** One generated dial. Both values are even, so each lands exactly on a minor tick. */
export interface GaugePuzzle {
  readonly value: number;
  readonly peak: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type NeedleKind = 'main' | 'peak';

export interface NeedleSpec {
  readonly lengthRatio: number;
  readonly tailRatio: number;
  readonly width: number;
}

/** What the player typed, once parsed. `invalid` never costs an attempt. */
export type ParsedEntry =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'invalid' };

export type EntryEvaluator = (entered: number, check: AnswerCheck) => Promise<boolean>;
