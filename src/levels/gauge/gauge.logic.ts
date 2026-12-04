import { GAUGE_NEEDLES, GAUGE_SCALE } from './gauge.config';
import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import type { EntryEvaluator, GaugePuzzle, NeedleKind, NeedleSpec, ParsedEntry, Point } from './gauge.types';

const DIGITS_ONLY = new RegExp(`^\\d{1,${String(GAUGE_SCALE.maxDigits)}}$`);
const FULL_TURN_DEG = 180;

function evenValues(min: number, max: number): number[] {
  const values: number[] = [];
  for (let value = min; value <= max; value += GAUGE_SCALE.minorStep) values.push(value);
  return values;
}

/** Same seed, same dial. The thin needle sits at least `minPeakGap` units from the long one. */
export function generateGauge(rng: SeededRng): GaugePuzzle {
  const value = rng.pick(evenValues(GAUGE_SCALE.valueMin, GAUGE_SCALE.valueMax));
  const peaks = evenValues(GAUGE_SCALE.min, GAUGE_SCALE.max).filter(
    candidate => Math.abs(candidate - value) >= GAUGE_SCALE.minPeakGap,
  );
  return { value, peak: rng.pick(peaks) };
}

/** Degrees clockwise from straight up. */
export function valueToAngle(value: number): number {
  const span = GAUGE_SCALE.max - GAUGE_SCALE.min;
  const sweep = GAUGE_SCALE.sweepEndDeg - GAUGE_SCALE.sweepStartDeg;
  return GAUGE_SCALE.sweepStartDeg + ((value - GAUGE_SCALE.min) / span) * sweep;
}

export function polarPoint(center: Point, radius: number, angleDeg: number): Point {
  const radians = (angleDeg * Math.PI) / FULL_TURN_DEG;
  return { x: center.x + radius * Math.sin(radians), y: center.y - radius * Math.cos(radians) };
}

export function needleSpec(kind: NeedleKind): NeedleSpec {
  return GAUGE_NEEDLES[kind];
}

/** Ticks and labels for the dial face. None of them depend on the seed. */
export function scaleMarks(): { readonly value: number; readonly major: boolean; readonly labelled: boolean }[] {
  return evenValues(GAUGE_SCALE.min, GAUGE_SCALE.max).map(value => ({
    value,
    major: value % GAUGE_SCALE.majorStep === 0,
    labelled: value % GAUGE_SCALE.labelStep === 0,
  }));
}

export function parseEntry(raw: string): ParsedEntry {
  const trimmed = raw.trim();
  if (!DIGITS_ONLY.test(trimmed)) return { kind: 'invalid' };
  const value = Number(trimmed);
  if (value < GAUGE_SCALE.min || value > GAUGE_SCALE.max) return { kind: 'invalid' };
  return { kind: 'number', value };
}

/**
 * True values are even, so the true value for an entry is one of the even integers within the tolerance of it.
 * Each is checked against the digest, so the answer itself is never held as a string.
 */
export function candidateValues(entered: number): string[] {
  return evenValues(GAUGE_SCALE.min, GAUGE_SCALE.max)
    .filter(value => Math.abs(value - entered) <= GAUGE_SCALE.tolerance)
    .map(String);
}

export const evaluateEntry: EntryEvaluator = async (entered, check) => {
  const results = await Promise.all(candidateValues(entered).map(candidate => check.matches(candidate)));
  return results.some(Boolean);
};
