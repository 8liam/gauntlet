export interface SealBoard {
  readonly startX: number;
  readonly firstNotch: number;
  readonly secondNotch: number;
}

/**
 * `moved` is true once the notch has jumped, and it stays true for the rest of the level.
 * `holdSince` is a pointer or key timestamp in milliseconds, or null when nothing is being held.
 */
export interface SealState {
  readonly x: number;
  readonly moved: boolean;
  readonly phase: 'idle' | 'dragging' | 'clamped';
  readonly holdSince: number | null;
}

export type SealOutcome = 'none' | 'pass' | 'fail';

export interface SealStep {
  readonly state: SealState;
  readonly outcome: SealOutcome;
  /** True on the one step where the notch jumped to its second position. */
  readonly notchMoved: boolean;
}

export type SealDirection = -1 | 1;

export interface SealKeyArrow {
  readonly kind: 'arrow';
  readonly direction: SealDirection;
  readonly shift: boolean;
}

export type SealKey = SealKeyArrow | { readonly kind: 'space' };
