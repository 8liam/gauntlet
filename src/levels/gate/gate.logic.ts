import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import { GATE_PHASES, GATE_PHASE_SIGNALS, GATE_TIMING } from './gate.config';
import type {
  GateController,
  GateControllerOptions,
  GatePhase,
  GatePlan,
  GateTimers,
  TimerHandle,
} from './gate.types';

export const browserGateTimers: GateTimers = {
  setTimer: (callback, delayMs): TimerHandle => setTimeout(callback, delayMs),
  clearTimer: handle => {
    clearTimeout(handle);
  },
};

/** One draw per level open. The green time never changes afterwards. */
export function createGatePlan(rng: SeededRng): GatePlan {
  return { greenAtMs: rng.int(GATE_TIMING.greenMinMs, GATE_TIMING.greenMaxMs) };
}

const phaseDelays = (plan: GatePlan): Readonly<Record<Exclude<GatePhase, 'waiting'>, number>> => ({
  done: GATE_TIMING.falseDoneMs,
  ready: GATE_TIMING.falseReadyMs,
  green: plan.greenAtMs,
});

export function isGreen(phase: GatePhase): boolean {
  return phase === 'green';
}

export function createGateController(options: GateControllerOptions): GateController {
  const { plan, timers, now, onPhase, onSignal } = options;
  let phase: GatePhase = 'waiting';
  let startedAt: number | null = null;
  const handles: TimerHandle[] = [];

  /** Moves forward through every phase up to the target, so a late timer never skips a signal. */
  const advanceTo = (target: GatePhase): void => {
    const from = GATE_PHASES.indexOf(phase);
    const to = GATE_PHASES.indexOf(target);
    for (let index = from + 1; index <= to; index += 1) {
      const next = GATE_PHASES[index];
      if (next === undefined || next === 'waiting') continue;
      phase = next;
      onPhase(next);
      onSignal(GATE_PHASE_SIGNALS[next]);
    }
  };

  return {
    start() {
      if (startedAt !== null) return;
      startedAt = now();
      const delays = phaseDelays(plan);
      for (const target of ['done', 'ready', 'green'] as const) {
        handles.push(timers.setTimer(() => {
          advanceTo(target);
        }, delays[target]));
      }
    },
    press() {
      if (startedAt !== null && !isGreen(phase) && now() - startedAt >= plan.greenAtMs) {
        advanceTo('green');
      }
      return isGreen(phase);
    },
    phase: () => phase,
    dispose() {
      for (const handle of handles) timers.clearTimer(handle);
      handles.length = 0;
    },
  };
}
