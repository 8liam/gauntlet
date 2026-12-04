import type { SignalName } from '../../lib/course/course.types';

export interface LookupPlan {
  /** The code on the ticket. Opening its record is the pass. */
  readonly target: string;
  /** One position away from the target. Shown in Recent parcels. */
  readonly decoy: string;
  /** Rows shown before any search. Never contains the target. */
  readonly recent: readonly string[];
  /** Everything a search can return, in a fixed seeded order. */
  readonly catalog: readonly string[];
}

export type LookupList =
  | { readonly kind: 'recent' }
  | { readonly kind: 'results'; readonly query: string };

export type TimerHandle = ReturnType<typeof setTimeout>;

export interface LookupTimers {
  readonly setTimer: (callback: () => void, delayMs: number) => TimerHandle;
  readonly clearTimer: (handle: TimerHandle) => void;
}

export interface SearchSchedulerOptions {
  readonly nextDelayMs: () => number;
  readonly timers: LookupTimers;
  readonly onBusy: (busy: boolean) => void;
  readonly onResults: (query: string) => void;
  readonly onSignal: (name: SignalName) => void;
}

export interface SearchScheduler {
  /** Call on every keystroke and on Enter. Each call restarts the wait. */
  readonly touch: (rawQuery: string) => void;
  readonly isBusy: () => boolean;
  readonly dispose: () => void;
}

export interface OpenJudgement {
  readonly busy: boolean;
  readonly list: LookupList;
  readonly codeIsTarget: boolean;
  readonly queryIsTarget: boolean;
}

export interface LookupViewModel {
  readonly target: string;
  readonly query: string;
  readonly busy: boolean;
  readonly list: LookupList;
  readonly rows: readonly string[];
  readonly disabled: boolean;
  readonly openedCode: string | null;
  readonly reducedMotion: boolean;
}

export interface LookupViewHandlers {
  readonly onInput: (event: Event) => void;
  readonly onSubmit: (event: Event) => void;
  readonly onOpen: (code: string, event: MouseEvent) => void;
}
