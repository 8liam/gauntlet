import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  SEAL_HOLD_MS, SEAL_HOLD_TOLERANCE, SEAL_KEY_STEP, SEAL_KEY_STEP_SHIFT, SEAL_LAYOUT_RULES, SEAL_TRACK,
  SEAL_TRIGGER_DISTANCE,
} from '../../../../src/levels/seal/seal.config';
import {
  cancel, clampX, generateBoard, heldLongEnough, initialState, keyStep, moveTo, notchX, press, release,
} from '../../../../src/levels/seal/seal.logic';
import type { SealBoard, SealKey, SealState, SealStep } from '../../../../src/levels/seal/seal.types';
import levelModule from '../../../../src/levels/seal/seal.level';
import { fakeReporter, fakeRng } from './fakes';

const SEEDS = Array.from({ length: 200 }, (_, index) => index * 3571 + 17);
const BOARD: SealBoard = { startX: 40, firstNotch: 250, secondNotch: 380 };
const RIGHT: SealKey = { kind: 'arrow', direction: 1, shift: false };
const LEFT: SealKey = { kind: 'arrow', direction: -1, shift: false };
const SPACE: SealKey = { kind: 'space' };

function sealAt(x: number, overrides: Partial<SealState> = {}): SealState {
  return { x, moved: false, phase: 'idle', holdSince: null, ...overrides };
}

/** A pointer drag that approaches the notch in steps, as a real drag does. */
function dragToSecondNotch(board: SealBoard): SealStep {
  let result = press(board, initialState(board), 0);
  let time = 10;
  for (let x = board.startX; x <= board.firstNotch; x += 10) {
    result = moveTo(board, result.state, x, time);
    time += 10;
  }
  return moveTo(board, result.state, board.secondNotch, time);
}

describe('seal board', () => {
  it('is deterministic per seed and varies across seeds', () => {
    expect(generateBoard(fakeRng(3))).toEqual(generateBoard(fakeRng(3)));
    expect(new Set(SEEDS.map(seed => JSON.stringify(generateBoard(fakeRng(seed))))).size).toBeGreaterThan(100);
  });

  it('puts both notches on the track with a clear jump between them', () => {
    for (const seed of SEEDS) {
      const board = generateBoard(fakeRng(seed));
      expect(board.firstNotch).toBeGreaterThanOrEqual(SEAL_LAYOUT_RULES.firstMin);
      expect(board.firstNotch).toBeLessThanOrEqual(SEAL_LAYOUT_RULES.firstMax);
      expect(board.secondNotch).toBeGreaterThanOrEqual(SEAL_TRACK.min);
      expect(board.secondNotch).toBeLessThanOrEqual(SEAL_TRACK.max);
      expect(Math.abs(board.secondNotch - board.firstNotch)).toBeGreaterThanOrEqual(SEAL_LAYOUT_RULES.minJump);
      expect(Math.abs(board.firstNotch - board.startX)).toBeGreaterThan(SEAL_TRIGGER_DISTANCE);
    }
  });
});

describe('notch move', () => {
  it('stays put until the seal comes within the trigger distance', () => {
    const far = moveTo(BOARD, sealAt(40, { phase: 'dragging' }), BOARD.firstNotch - SEAL_TRIGGER_DISTANCE - 1, 0);
    expect(far.notchMoved).toBe(false);
    expect(notchX(BOARD, far.state)).toBe(BOARD.firstNotch);
  });

  it('jumps once, the first time the seal comes within 40 px', () => {
    const near = moveTo(BOARD, sealAt(40, { phase: 'dragging' }), BOARD.firstNotch - SEAL_TRIGGER_DISTANCE, 0);
    expect(near.notchMoved).toBe(true);
    expect(notchX(BOARD, near.state)).toBe(BOARD.secondNotch);
    const again = moveTo(BOARD, near.state, BOARD.firstNotch, 10);
    expect(again.notchMoved).toBe(false);
    expect(notchX(BOARD, again.state)).toBe(BOARD.secondNotch);
  });

  it('jumps when one large pointer move sweeps past the first notch', () => {
    const swept = moveTo(BOARD, sealAt(40, { phase: 'dragging' }), BOARD.secondNotch, 0);
    expect(swept.notchMoved).toBe(true);
    expect(swept.state.moved).toBe(true);
  });

  it('keeps the moved notch after a failed attempt resets the seal', () => {
    const moved = moveTo(BOARD, sealAt(40, { phase: 'dragging' }), BOARD.firstNotch, 0);
    const failed = release(BOARD, moved.state, 5);
    expect(failed.outcome).toBe('fail');
    expect(failed.state).toEqual(initialState(BOARD, true));
  });
});

describe('pointer hold', () => {
  it('passes after holding on the final notch for 1.5 s and releasing', () => {
    for (const seed of SEEDS) {
      const board = generateBoard(fakeRng(seed));
      const arrived = dragToSecondNotch(board);
      expect(arrived.state.holdSince).not.toBeNull();
      const since = arrived.state.holdSince ?? 0;
      const result = release(board, arrived.state, since + SEAL_HOLD_MS);
      expect(result.outcome).toBe('pass');
    }
  });

  it('passes with no upper limit on the hold', () => {
    const arrived = dragToSecondNotch(BOARD);
    expect(release(BOARD, arrived.state, (arrived.state.holdSince ?? 0) + SEAL_HOLD_MS * 40).outcome).toBe('pass');
  });

  it('fails a release one millisecond early', () => {
    const arrived = dragToSecondNotch(BOARD);
    expect(release(BOARD, arrived.state, (arrived.state.holdSince ?? 0) + SEAL_HOLD_MS - 1).outcome).toBe('fail');
  });

  it('fails an immediate drop, which is what a one-shot drag does', () => {
    const arrived = dragToSecondNotch(BOARD);
    expect(release(BOARD, arrived.state, (arrived.state.holdSince ?? 0)).outcome).toBe('fail');
  });

  it('restarts the hold when the seal drifts more than 6 px off the notch', () => {
    const arrived = dragToSecondNotch(BOARD);
    const since = arrived.state.holdSince ?? 0;
    const drifted = moveTo(BOARD, arrived.state, BOARD.secondNotch + SEAL_HOLD_TOLERANCE + 1, since + 1000);
    expect(drifted.state.holdSince).toBeNull();
    const back = moveTo(BOARD, drifted.state, BOARD.secondNotch, since + 1200);
    expect(back.state.holdSince).toBe(since + 1200);
    expect(release(BOARD, back.state, since + 1200 + SEAL_HOLD_MS - 1).outcome).toBe('fail');
    expect(release(BOARD, back.state, since + 1200 + SEAL_HOLD_MS).outcome).toBe('pass');
  });

  it('allows up to 6 px of wobble without breaking the hold', () => {
    const arrived = dragToSecondNotch(BOARD);
    const wobble = moveTo(BOARD, arrived.state, BOARD.secondNotch + SEAL_HOLD_TOLERANCE, (arrived.state.holdSince ?? 0) + 100);
    expect(wobble.state.holdSince).toBe(arrived.state.holdSince);
  });

  it('fails a release away from the notch', () => {
    const pressed = press(BOARD, initialState(BOARD), 0);
    expect(release(BOARD, pressed.state, SEAL_HOLD_MS * 5).outcome).toBe('fail');
  });

  it('does not count a hold on the first notch position after it has moved', () => {
    const moved = moveTo(BOARD, sealAt(40, { phase: 'dragging' }), BOARD.secondNotch, 0);
    const back = moveTo(BOARD, moved.state, BOARD.firstNotch, 10);
    expect(back.state.holdSince).toBeNull();
  });

  it('cancels without an attempt', () => {
    const arrived = dragToSecondNotch(BOARD);
    const result = cancel(BOARD, arrived.state);
    expect(result.outcome).toBe('none');
    expect(result.state).toEqual(initialState(BOARD, true));
  });

  it('ignores a release when no press is active', () => {
    expect(release(BOARD, initialState(BOARD), 10).outcome).toBe('none');
  });

  it('measures hold time from the state timestamps', () => {
    expect(heldLongEnough(sealAt(0, { holdSince: 100 }), 100 + SEAL_HOLD_MS)).toBe(true);
    expect(heldLongEnough(sealAt(0, { holdSince: null }), 1e9)).toBe(false);
  });

  it('clamps the seal to the track', () => {
    expect(clampX(-50)).toBe(SEAL_TRACK.min);
    expect(clampX(9999)).toBe(SEAL_TRACK.max);
  });
});

describe('keyboard path', () => {
  function walkToNotch(board: SealBoard): SealState {
    let state = initialState(board);
    let time = 0;
    const walk = (target: number): void => {
      while (Math.abs(state.x - target) > SEAL_HOLD_TOLERANCE) {
        const gap = target - state.x;
        const shift = Math.abs(gap) > SEAL_KEY_STEP_SHIFT * 2;
        state = keyStep(board, state, { kind: 'arrow', direction: gap > 0 ? 1 : -1, shift }, time).state;
        time += 5;
      }
    };
    walk(board.firstNotch);
    expect(state.moved).toBe(true);
    walk(board.secondNotch);
    return state;
  }

  it('moves 4 px, or 20 px with Shift', () => {
    const start = initialState(BOARD);
    expect(keyStep(BOARD, start, RIGHT, 0).state.x).toBe(BOARD.startX + SEAL_KEY_STEP);
    expect(keyStep(BOARD, start, { kind: 'arrow', direction: 1, shift: true }, 0).state.x).toBe(BOARD.startX + SEAL_KEY_STEP_SHIFT);
    expect(keyStep(BOARD, start, LEFT, 0).state.x).toBe(BOARD.startX - SEAL_KEY_STEP);
  });

  it('moves the notch when the seal comes within 40 px by keyboard', () => {
    let state = initialState(BOARD);
    let moved = false;
    while (state.x < BOARD.firstNotch) {
      const result = keyStep(BOARD, state, { kind: 'arrow', direction: 1, shift: true }, 0);
      moved ||= result.notchMoved;
      state = result.state;
    }
    expect(moved).toBe(true);
    expect(state.moved).toBe(true);
  });

  it('passes with Space on the notch, 1.5 s, and Space again', () => {
    for (const seed of SEEDS.slice(0, 40)) {
      const board = generateBoard(fakeRng(seed));
      const onNotch = walkToNotch(board);
      const clamped = keyStep(board, onNotch, SPACE, 1000);
      expect(clamped.state.phase).toBe('clamped');
      expect(keyStep(board, clamped.state, SPACE, 1000 + SEAL_HOLD_MS).outcome).toBe('pass');
    }
  });

  it('fails a second Space before 1.5 s', () => {
    const clamped = keyStep(BOARD, walkToNotch(BOARD), SPACE, 1000);
    const result = keyStep(BOARD, clamped.state, SPACE, 1000 + SEAL_HOLD_MS - 1);
    expect(result.outcome).toBe('fail');
    expect(result.state).toEqual(initialState(BOARD, true));
  });

  it('fails any arrow key while clamped', () => {
    const clamped = keyStep(BOARD, walkToNotch(BOARD), SPACE, 1000);
    expect(keyStep(BOARD, clamped.state, RIGHT, 1100).outcome).toBe('fail');
    expect(keyStep(BOARD, clamped.state, { kind: 'arrow', direction: -1, shift: true }, 1100).outcome).toBe('fail');
  });

  it('ignores Space away from the notch, so it costs nothing', () => {
    const off = keyStep(BOARD, initialState(BOARD), SPACE, 0);
    expect(off.outcome).toBe('none');
    expect(off.state.phase).toBe('idle');
    const near = sealAt(BOARD.secondNotch + SEAL_HOLD_TOLERANCE + 1, { moved: true });
    expect(keyStep(BOARD, near, SPACE, 0).state.phase).toBe('idle');
  });

  it('ignores Space on the first notch position before it has moved', () => {
    expect(keyStep(BOARD, sealAt(BOARD.firstNotch), SPACE, 0).state.phase).toBe('idle');
  });

  it('ignores keys while a pointer drag is active', () => {
    const dragging = press(BOARD, initialState(BOARD), 0).state;
    expect(keyStep(BOARD, dragging, RIGHT, 1).state).toBe(dragging);
  });
});

describe('attempt transitions', () => {
  it('reports a pass after a failed attempt as attempt 2', () => {
    const reporter = fakeReporter();
    const failed = release(BOARD, dragToSecondNotch(BOARD).state, 15);
    reporter.attempt(failed.outcome === 'pass', null);
    const arrived = dragToSecondNotch(BOARD);
    const passed = release(BOARD, arrived.state, (arrived.state.holdSince ?? 0) + SEAL_HOLD_MS);
    expect(reporter.attempt(passed.outcome === 'pass', null)).toEqual({ status: 'passed', attempt: 2 });
  });

  it('locks on the third failure', () => {
    const reporter = fakeReporter();
    const states = [0, 1, 2].map(() => reporter.attempt(false, null).status);
    expect(states).toEqual(['open', 'open', 'locked']);
  });
});

describe('module', () => {
  it('exports the level module shape the registry expects', () => {
    expect(levelModule.id).toBe('seal');
    expect(levelModule.skill).toBe('hands');
  });
});

describe('mode independence', () => {
  it('takes no mode or reduced-motion input in its logic module', () => {
    const source = readFileSync('src/levels/seal/seal.logic.ts', 'utf8');
    expect(source).not.toMatch(/\bmode\b/);
    expect(source).not.toMatch(/reducedMotion/);
  });
});
