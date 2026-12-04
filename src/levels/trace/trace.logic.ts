import {
  TRACE_CHECKPOINT_COUNT, TRACE_KEYS, TRACE_KEY_STEP, TRACE_LANE_RADIUS, TRACE_LAYOUT_RULES, TRACE_SAMPLE_STEP,
  TRACE_TARGET_RADIUS,
} from './trace.config';
import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import type { Point, TraceInput, TraceKey, TraceLayout, TraceState, TraceStep } from './trace.types';

export const IDLE: TraceState = { phase: 'idle' };

function range(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

/** Same seed, same board. Each leg bends by at least `minStepY`, so a straight Start to End jump leaves the lane. */
export function generateLayout(rng: SeededRng): TraceLayout {
  const rules = TRACE_LAYOUT_RULES;
  const jitter = (): number => rng.int(-rules.xJitter, rules.xJitter);
  const xs = [rules.startX, ...rules.checkpointXs.map(x => x + jitter()), rules.endX];
  const ys: number[] = [rng.int(rules.yMin, rules.yMax)];
  while (ys.length < xs.length) {
    const previous = ys[ys.length - 1] ?? rules.yMin;
    const choices = range(rules.yMin, rules.yMax).filter(candidate => {
      const step = Math.abs(candidate - previous);
      return step >= rules.minStepY && step <= rules.maxStepY;
    });
    ys.push(rng.pick(choices));
  }
  const points = xs.map((x, index) => ({ x, y: ys[index] ?? rules.yMin }));
  return {
    start: points[0] ?? { x: rules.startX, y: rules.yMin },
    checkpoints: points.slice(1, 1 + TRACE_CHECKPOINT_COUNT),
    end: points[points.length - 1] ?? { x: rules.endX, y: rules.yMin },
  };
}

export function lanePath(layout: TraceLayout): readonly Point[] {
  return [layout.start, ...layout.checkpoints, layout.end];
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return distance(point, a);
  const along = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  return distance(point, { x: a.x + along * dx, y: a.y + along * dy });
}

export function inLane(layout: TraceLayout, point: Point): boolean {
  const path = lanePath(layout);
  return path.slice(1).some((to, index) => {
    const from = path[index];
    return from !== undefined && distanceToSegment(point, from, to) <= TRACE_LANE_RADIUS;
  });
}

/** Points along the straight pointer jump from `from` to `to`, both ends included. */
export function samplesBetween(from: Point, to: Point): Point[] {
  const steps = Math.max(1, Math.ceil(distance(from, to) / TRACE_SAMPLE_STEP));
  return Array.from({ length: steps + 1 }, (_, step) => ({
    x: from.x + ((to.x - from.x) * step) / steps,
    y: from.y + ((to.y - from.y) * step) / steps,
  }));
}

function advance(layout: TraceLayout, from: Point, to: Point, visited: number): { ok: boolean; visited: number } {
  let reached = visited;
  for (const sample of samplesBetween(from, to)) {
    if (!inLane(layout, sample)) return { ok: false, visited: reached };
    const next = layout.checkpoints[reached];
    if (next !== undefined && distance(sample, next) <= TRACE_TARGET_RADIUS) reached++;
  }
  return { ok: true, visited: reached };
}

/** Pure state machine. Leaving the lane ends the press as one failed attempt. */
export function step(layout: TraceLayout, state: TraceState, input: TraceInput): TraceStep {
  if (input.kind === 'cancel') return { state: IDLE, outcome: 'none' };
  if (input.kind === 'press') {
    if (state.phase === 'tracing' || distance(input.point, layout.start) > TRACE_TARGET_RADIUS) {
      return { state, outcome: 'none' };
    }
    return { state: { phase: 'tracing', position: input.point, visited: 0 }, outcome: 'none' };
  }
  if (state.phase === 'idle') return { state, outcome: 'none' };
  const moved = advance(layout, state.position, input.point, state.visited);
  if (!moved.ok) return { state: IDLE, outcome: 'fail' };
  if (input.kind === 'move') {
    return { state: { phase: 'tracing', position: input.point, visited: moved.visited }, outcome: 'none' };
  }
  const complete = moved.visited === TRACE_CHECKPOINT_COUNT && distance(input.point, layout.end) <= TRACE_TARGET_RADIUS;
  return { state: IDLE, outcome: complete ? 'pass' : 'fail' };
}

/** Space picks the cursor up on Start and releases it again. Arrows move it by one key step. */
export function keyToInput(layout: TraceLayout, state: TraceState, key: TraceKey): TraceInput {
  if (key === 'Space') {
    return state.phase === 'idle' ? { kind: 'press', point: layout.start } : { kind: 'release', point: state.position };
  }
  if (state.phase === 'idle') return { kind: 'cancel' };
  const direction = TRACE_KEYS[key];
  return {
    kind: 'move',
    point: { x: state.position.x + direction.dx * TRACE_KEY_STEP, y: state.position.y + direction.dy * TRACE_KEY_STEP },
  };
}

export function isTraceKey(code: string): code is TraceKey {
  return Object.hasOwn(TRACE_KEYS, code);
}
