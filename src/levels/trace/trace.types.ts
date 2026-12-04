export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Seeded board. `checkpoints` holds CHECKPOINT_COUNT points in the order they must be entered. */
export interface TraceLayout {
  readonly start: Point;
  readonly checkpoints: readonly Point[];
  readonly end: Point;
}

export type TraceState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'tracing'; readonly position: Point; readonly visited: number };

export type TraceInput =
  | { readonly kind: 'press'; readonly point: Point }
  | { readonly kind: 'move'; readonly point: Point }
  | { readonly kind: 'release'; readonly point: Point }
  | { readonly kind: 'cancel' };

/** `fail` and `pass` each end the press. `none` costs nothing. */
export type TraceOutcome = 'none' | 'pass' | 'fail';

export interface TraceStep {
  readonly state: TraceState;
  readonly outcome: TraceOutcome;
}

export type TraceKey = 'Space' | 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';
