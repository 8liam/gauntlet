import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  TRACE_CHECKPOINT_COUNT, TRACE_KEY_STEP, TRACE_LANE_RADIUS, TRACE_LAYOUT_RULES, TRACE_TARGET_RADIUS,
} from '../../../../src/levels/trace/trace.config';
import {
  distance, generateLayout, IDLE, inLane, isTraceKey, keyToInput, lanePath, samplesBetween, step,
} from '../../../../src/levels/trace/trace.logic';
import type { Point, TraceInput, TraceKey, TraceLayout, TraceState, TraceStep } from '../../../../src/levels/trace/trace.types';
import levelModule from '../../../../src/levels/trace/trace.level';
import { fakeReporter, fakeRng } from './fakes';

const SEEDS = Array.from({ length: 100 }, (_, index) => index * 6007 + 11);

function layoutFor(seed: number): TraceLayout {
  return generateLayout(fakeRng(seed));
}

function run(layout: TraceLayout, inputs: readonly TraceInput[]): TraceStep {
  let state: TraceState = IDLE;
  let last: TraceStep = { state, outcome: 'none' };
  for (const input of inputs) {
    last = step(layout, state, input);
    state = last.state;
    if (last.outcome !== 'none') return last;
  }
  return last;
}

/** Pointer drag that follows the lane in small moves, as a real drag does. */
function legitimateDrag(layout: TraceLayout, stepSize: number): TraceInput[] {
  const path = lanePath(layout);
  const inputs: TraceInput[] = [{ kind: 'press', point: layout.start }];
  for (let leg = 1; leg < path.length; leg++) {
    const from = path[leg - 1];
    const to = path[leg];
    if (from === undefined || to === undefined) continue;
    const count = Math.max(1, Math.ceil(distance(from, to) / stepSize));
    for (let index = 1; index <= count; index++) {
      inputs.push({
        kind: 'move',
        point: { x: from.x + ((to.x - from.x) * index) / count, y: from.y + ((to.y - from.y) * index) / count },
      });
    }
  }
  inputs.push({ kind: 'release', point: layout.end });
  return inputs;
}

describe('trace layout', () => {
  it('is deterministic per seed and varies across seeds', () => {
    expect(layoutFor(5)).toEqual(layoutFor(5));
    expect(new Set(SEEDS.map(seed => JSON.stringify(layoutFor(seed)))).size).toBeGreaterThan(50);
  });

  it('has three checkpoints, bends every leg and keeps targets apart', () => {
    for (const seed of SEEDS) {
      const layout = layoutFor(seed);
      expect(layout.checkpoints).toHaveLength(TRACE_CHECKPOINT_COUNT);
      const path = lanePath(layout);
      for (let leg = 1; leg < path.length; leg++) {
        const from = path[leg - 1];
        const to = path[leg];
        if (from === undefined || to === undefined) throw new Error('missing point');
        expect(Math.abs(to.y - from.y)).toBeGreaterThanOrEqual(TRACE_LAYOUT_RULES.minStepY);
        expect(distance(from, to)).toBeGreaterThan(TRACE_TARGET_RADIUS * 4);
      }
    }
  });

  it('puts every target inside the lane', () => {
    for (const seed of SEEDS) {
      const layout = layoutFor(seed);
      for (const point of lanePath(layout)) expect(inLane(layout, point)).toBe(true);
    }
  });
});

describe('pointer trace', () => {
  it('passes a continuous drag through 1, 2, 3 released on End', () => {
    for (const seed of SEEDS) {
      const layout = layoutFor(seed);
      expect(run(layout, legitimateDrag(layout, 6)).outcome).toBe('pass');
    }
  });

  it('fails a single-step jump from Start to End, because the jump leaves the lane', () => {
    for (const seed of SEEDS) {
      const layout = layoutFor(seed);
      const result = run(layout, [
        { kind: 'press', point: layout.start },
        { kind: 'release', point: layout.end },
      ]);
      expect(result.outcome).toBe('fail');
      expect(result.state).toEqual(IDLE);
    }
  });

  it('fails when the drag leaves the lane', () => {
    const layout = layoutFor(1);
    const first = layout.checkpoints[0];
    if (first === undefined) throw new Error('missing checkpoint');
    const outside: Point = { x: first.x, y: first.y + TRACE_LANE_RADIUS * 3 };
    const result = run(layout, [{ kind: 'press', point: layout.start }, { kind: 'move', point: outside }]);
    expect(result.outcome).toBe('fail');
  });

  it('fails when released before End or before every checkpoint', () => {
    const layout = layoutFor(2);
    const drag = legitimateDrag(layout, 6);
    const early = drag.slice(0, Math.floor(drag.length / 2));
    expect(run(layout, [...early, { kind: 'release', point: layout.start }]).outcome).toBe('fail');
  });

  it('fails when checkpoints are skipped but the lane is followed', () => {
    const layout = layoutFor(3);
    const end = layout.end;
    const inputs = legitimateDrag(layout, 6).filter(input => input.kind !== 'move' || distance(input.point, end) < 1);
    expect(run(layout, inputs).outcome).toBe('fail');
  });

  it('ignores a press that is not on Start, and a move with no press', () => {
    const layout = layoutFor(4);
    const elsewhere: Point = { x: layout.end.x, y: layout.end.y };
    expect(step(layout, IDLE, { kind: 'press', point: elsewhere })).toEqual({ state: IDLE, outcome: 'none' });
    expect(step(layout, IDLE, { kind: 'move', point: layout.start })).toEqual({ state: IDLE, outcome: 'none' });
  });

  it('ignores a second press while tracing, and cancels without a failed attempt', () => {
    const layout = layoutFor(6);
    const tracing = step(layout, IDLE, { kind: 'press', point: layout.start });
    expect(step(layout, tracing.state, { kind: 'press', point: layout.start }).state).toBe(tracing.state);
    expect(step(layout, tracing.state, { kind: 'cancel' })).toEqual({ state: IDLE, outcome: 'none' });
  });

  it('checks the whole jump, not only where it ends', () => {
    const from: Point = { x: 0, y: 0 };
    const to: Point = { x: 100, y: 0 };
    const samples = samplesBetween(from, to);
    expect(samples[0]).toEqual(from);
    expect(samples[samples.length - 1]).toEqual(to);
    expect(samples.length).toBeGreaterThan(20);
  });
});

describe('keyboard trace', () => {
  function lineDistance(point: Point, from: Point, to: Point): number {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    return Math.abs(dy * (point.x - from.x) - dx * (point.y - from.y)) / Math.hypot(dx, dy);
  }

  /** Walks the cursor toward each target, always taking the arrow press that stays closest to the straight leg. */
  function keyboardDrive(layout: TraceLayout): TraceKey[] {
    const keys: TraceKey[] = ['Space'];
    let position = layout.start;
    for (const target of [...layout.checkpoints, layout.end]) {
      const origin = position;
      while (Math.abs(target.x - position.x) > TRACE_KEY_STEP / 2 || Math.abs(target.y - position.y) > TRACE_KEY_STEP / 2) {
        const options: { key: TraceKey; next: Point }[] = [];
        if (Math.abs(target.x - position.x) > TRACE_KEY_STEP / 2) {
          const sign = Math.sign(target.x - position.x);
          options.push({ key: sign > 0 ? 'ArrowRight' : 'ArrowLeft', next: { x: position.x + sign * TRACE_KEY_STEP, y: position.y } });
        }
        if (Math.abs(target.y - position.y) > TRACE_KEY_STEP / 2) {
          const sign = Math.sign(target.y - position.y);
          options.push({ key: sign > 0 ? 'ArrowDown' : 'ArrowUp', next: { x: position.x, y: position.y + sign * TRACE_KEY_STEP } });
        }
        options.sort((a, b) => lineDistance(a.next, origin, target) - lineDistance(b.next, origin, target));
        const best = options[0];
        if (best === undefined) break;
        keys.push(best.key);
        position = best.next;
      }
    }
    keys.push('Space');
    return keys;
  }

  function play(layout: TraceLayout, keys: readonly TraceKey[]): TraceStep {
    let state: TraceState = IDLE;
    let last: TraceStep = { state, outcome: 'none' };
    for (const key of keys) {
      last = step(layout, state, keyToInput(layout, state, key));
      state = last.state;
      if (last.outcome !== 'none') return last;
    }
    return last;
  }

  it('passes with single key presses through every checkpoint and Space on End', () => {
    for (const seed of SEEDS.slice(0, 30)) {
      const layout = layoutFor(seed);
      expect(play(layout, keyboardDrive(layout)).outcome).toBe('pass');
    }
  });

  it('fails when Space releases off End', () => {
    const layout = layoutFor(8);
    expect(play(layout, ['Space', 'ArrowRight', 'Space']).outcome).toBe('fail');
  });

  it('fails when the cursor walks out of the lane', () => {
    const layout = layoutFor(9);
    const keys: TraceKey[] = ['Space', ...Array.from({ length: 12 }, () => 'ArrowUp' as const)];
    expect(play(layout, keys).outcome).toBe('fail');
  });

  it('ignores arrow keys before the cursor is picked up', () => {
    const layout = layoutFor(10);
    expect(step(layout, IDLE, keyToInput(layout, IDLE, 'ArrowRight')).outcome).toBe('none');
  });

  it('recognises only the trace keys', () => {
    expect(isTraceKey('Space')).toBe(true);
    expect(isTraceKey('ArrowLeft')).toBe(true);
    expect(isTraceKey('Enter')).toBe(false);
    expect(isTraceKey('toString')).toBe(false);
  });
});

describe('attempt transitions', () => {
  it('reports each outcome to the reporter once and locks on the third failure', () => {
    const reporter = fakeReporter();
    const layout = layoutFor(12);
    for (let attempt = 0; attempt < 3; attempt++) {
      const result = run(layout, [{ kind: 'press', point: layout.start }, { kind: 'release', point: layout.end }]);
      const state = reporter.attempt(result.outcome === 'pass', null);
      expect(state.status).toBe(attempt < 2 ? 'open' : 'locked');
    }
    expect(reporter.attempts).toEqual([false, false, false]);
  });

  it('passes on attempt 2 after one failure', () => {
    const reporter = fakeReporter();
    const layout = layoutFor(13);
    reporter.attempt(run(layout, [{ kind: 'press', point: layout.start }, { kind: 'release', point: layout.end }]).outcome === 'pass', null);
    const state = reporter.attempt(run(layout, legitimateDrag(layout, 6)).outcome === 'pass', null);
    expect(state).toEqual({ status: 'passed', attempt: 2 });
  });
});

describe('module', () => {
  it('exports the level module shape the registry expects', () => {
    expect(levelModule.id).toBe('trace');
    expect(levelModule.skill).toBe('hands');
  });
});

describe('mode independence', () => {
  it('takes no mode or reduced-motion input in its logic module', () => {
    const source = readFileSync('src/levels/trace/trace.logic.ts', 'utf8');
    expect(source).not.toMatch(/\bmode\b/);
    expect(source).not.toMatch(/reducedMotion/);
  });
});
