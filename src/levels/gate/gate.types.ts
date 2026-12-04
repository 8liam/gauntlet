import type { SignalName } from '../../lib/course/course.types';
import type { GATE_PHASES } from './gate.config';

export type GatePhase = (typeof GATE_PHASES)[number];

export interface GatePlan {
  /** Milliseconds after the level opens at which the seal turns green. */
  readonly greenAtMs: number;
}

export type TimerHandle = ReturnType<typeof setTimeout>;

export interface GateTimers {
  readonly setTimer: (callback: () => void, delayMs: number) => TimerHandle;
  readonly clearTimer: (handle: TimerHandle) => void;
}

export interface GateControllerOptions {
  readonly plan: GatePlan;
  readonly timers: GateTimers;
  /** Monotonic clock in milliseconds. */
  readonly now: () => number;
  readonly onPhase: (phase: GatePhase) => void;
  readonly onSignal: (name: SignalName) => void;
}

export interface GateController {
  /** Starts the three timers. Safe to call once. */
  readonly start: () => void;
  /** True when the seal is green. A press after the green time passes even if a throttled timer has not fired yet. */
  readonly press: () => boolean;
  readonly phase: () => GatePhase;
  readonly dispose: () => void;
}

export interface GateViewModel {
  readonly phase: GatePhase;
  readonly disabled: boolean;
  readonly reducedMotion: boolean;
}
