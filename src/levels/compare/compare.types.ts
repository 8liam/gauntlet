import type { AnswerCheck } from '../../lib/level-registry/level-registry.types';
import type { SHAPE_IDS } from './compare.config';

export type ShapeId = (typeof SHAPE_IDS)[number];
export type Rotation = 0 | 1 | 2 | 3;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Cell {
  readonly shape: ShapeId;
  readonly rotation: Rotation;
}

export type DifferenceKind = 'shape' | 'rotation';

/** `differing` is an index into `right` and never leaves the level's render scope. */
export interface ComparePuzzle {
  readonly left: readonly Cell[];
  readonly right: readonly Cell[];
  readonly differing: number;
}

export type FocusKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

export type SelectionEvaluator = (index: number, check: AnswerCheck) => Promise<boolean>;
