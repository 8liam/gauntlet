import {
  SEAL_HOLD_MS, SEAL_HOLD_TOLERANCE, SEAL_KEY_STEP, SEAL_KEY_STEP_SHIFT, SEAL_LAYOUT_RULES, SEAL_START_X, SEAL_TRACK,
  SEAL_TRIGGER_DISTANCE,
} from './seal.config';
import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import type { SealBoard, SealKey, SealState, SealStep } from './seal.types';

function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

/** Same seed, same board. The second notch is always far enough from the first that the jump is obvious. */
export function generateBoard(rng: SeededRng): SealBoard {
  const rules = SEAL_LAYOUT_RULES;
  const firstNotch = rng.int(rules.firstMin, rules.firstMax);
  const seconds = range(rules.secondMin, rules.secondMax).filter(candidate => Math.abs(candidate - firstNotch) >= rules.minJump);
  return { startX: SEAL_START_X, firstNotch, secondNotch: rng.pick(seconds) };
}

export function initialState(board: SealBoard, moved = false): SealState {
  return { x: board.startX, moved, phase: 'idle', holdSince: null };
}

export function notchX(board: SealBoard, state: SealState): number {
  return state.moved ? board.secondNotch : board.firstNotch;
}

export function clampX(x: number): number {
  return Math.max(SEAL_TRACK.min, Math.min(SEAL_TRACK.max, x));
}

function sweptWithin(notch: number, from: number, to: number, distance: number): boolean {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  return notch >= low - distance && notch <= high + distance;
}

function onNotch(board: SealBoard, state: SealState, x: number): boolean {
  return Math.abs(x - notchX(board, state)) <= SEAL_HOLD_TOLERANCE;
}

/** Moves the seal. The notch jumps if the swept path came within the trigger distance. Holds only track a pressed seal. */
export function moveTo(board: SealBoard, state: SealState, target: number, now: number): SealStep {
  const x = clampX(target);
  const jumps = !state.moved && sweptWithin(board.firstNotch, state.x, x, SEAL_TRIGGER_DISTANCE);
  const moved = state.moved || jumps;
  const next: SealState = { ...state, x, moved };
  let holdSince = state.holdSince;
  if (state.phase === 'dragging') {
    holdSince = onNotch(board, next, x) ? (state.holdSince ?? now) : null;
  }
  return { state: { ...next, holdSince }, outcome: 'none', notchMoved: jumps };
}

export function press(board: SealBoard, state: SealState, now: number): SealStep {
  if (state.phase !== 'idle') return { state, outcome: 'none', notchMoved: false };
  const holdSince = state.moved && onNotch(board, state, state.x) ? now : null;
  return { state: { ...state, phase: 'dragging', holdSince }, outcome: 'none', notchMoved: false };
}

export function heldLongEnough(state: SealState, now: number): boolean {
  return state.holdSince !== null && now - state.holdSince >= SEAL_HOLD_MS;
}

function finish(board: SealBoard, state: SealState, passed: boolean): SealStep {
  return {
    state: passed ? { ...state, phase: 'idle', holdSince: null } : initialState(board, state.moved),
    outcome: passed ? 'pass' : 'fail',
    notchMoved: false,
  };
}

/** Pointer release. Pass needs a hold of at least 1.5 s on the notch, kept down until now. */
export function release(board: SealBoard, state: SealState, now: number): SealStep {
  if (state.phase !== 'dragging') return { state, outcome: 'none', notchMoved: false };
  return finish(board, state, heldLongEnough(state, now));
}

export function cancel(board: SealBoard, state: SealState): SealStep {
  return { state: initialState(board, state.moved), outcome: 'none', notchMoved: false };
}

/** Keyboard path. Arrow keys move, Space clamps on the notch and Space again releases. */
export function keyStep(board: SealBoard, state: SealState, key: SealKey, now: number): SealStep {
  if (state.phase === 'dragging') return { state, outcome: 'none', notchMoved: false };
  if (key.kind === 'arrow') {
    if (state.phase === 'clamped') return finish(board, state, false);
    const distance = key.shift ? SEAL_KEY_STEP_SHIFT : SEAL_KEY_STEP;
    return moveTo(board, state, state.x + key.direction * distance, now);
  }
  if (state.phase === 'clamped') return finish(board, state, heldLongEnough(state, now));
  if (!state.moved || !onNotch(board, state, state.x)) return { state, outcome: 'none', notchMoved: false };
  return { state: { ...state, phase: 'clamped', holdSince: now }, outcome: 'none', notchMoved: false };
}

export function isOnNotch(board: SealBoard, state: SealState): boolean {
  return onNotch(board, state, state.x);
}
