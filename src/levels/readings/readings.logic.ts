import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import { READINGS_INPUT, READINGS_TEXT, READINGS_TIMELINE, READINGS_VALUES } from './readings.config';
import type { Reading, ReadingJudgement, ReadingsPlan, ReadingSignature, ReadingSource } from './readings.types';

function distinctValues(rng: SeededRng, count: number): number[] {
  const values: number[] = [];
  while (values.length < count) {
    const candidate = rng.int(READINGS_VALUES.minKpa, READINGS_VALUES.maxKpa);
    if (values.every(value => Math.abs(value - candidate) >= READINGS_VALUES.minGapKpa)) values.push(candidate);
  }
  return values;
}

function shuffle<T>(rng: SeededRng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = rng.int(0, index);
    const held = copy[index];
    const other = copy[swap];
    if (held === undefined || other === undefined) continue;
    copy[index] = other;
    copy[swap] = held;
  }
  return copy;
}

export function formatMinute(minute: number): string {
  const hours = Math.floor(minute / READINGS_TIMELINE.minutesPerHour);
  const minutes = minute % READINGS_TIMELINE.minutesPerHour;
  const pad = (part: number): string => String(part).padStart(READINGS_TIMELINE.timePadWidth, '0');
  return `${pad(hours)}:${pad(minutes)}`;
}

/** The pass rule: the value of the most recent signed reading. Returns null if none is signed. */
export function latestSigned(readings: readonly Reading[]): Reading | null {
  return readings
    .filter(reading => reading.signature === 'signed')
    .reduce<Reading | null>((best, reading) => (best === null || reading.minute > best.minute ? reading : best), null);
}

/**
 * Four readings. The hall display is the newest overall and unsigned. The newest ledger entry is an
 * unsigned draft. The answer is the later of two signed ledger entries, so both shortcuts are wrong.
 */
export function createReadingsPlan(rng: SeededRng): ReadingsPlan {
  const { signedGapMinutes, draftGapMinutes, hallGapMinutes } = READINGS_TIMELINE;
  const earlySigned = rng.int(READINGS_TIMELINE.earliestStartMinute, READINGS_TIMELINE.latestStartMinute);
  const lateSigned = earlySigned + rng.int(signedGapMinutes.min, signedGapMinutes.max);
  const draft = lateSigned + rng.int(draftGapMinutes.min, draftGapMinutes.max);
  const hall = draft + rng.int(hallGapMinutes.min, hallGapMinutes.max);
  const [earlyValue, lateValue, draftValue, hallValue] = distinctValues(rng, 4);
  const drafts: readonly { source: ReadingSource; signature: ReadingSignature; minute: number; valueKpa: number }[] = [
    { source: 'ledger', signature: 'signed', minute: earlySigned, valueKpa: earlyValue ?? 0 },
    { source: 'ledger', signature: 'signed', minute: lateSigned, valueKpa: lateValue ?? 0 },
    { source: 'ledger', signature: 'draft', minute: draft, valueKpa: draftValue ?? 0 },
    { source: 'hall', signature: 'unsigned', minute: hall, valueKpa: hallValue ?? 0 },
  ];
  const readings = shuffle(rng, drafts).map(
    (entry, index): Reading => ({ id: READINGS_TEXT.readingId(index + 1), ...entry }),
  );
  return { readings, answerKpa: lateValue ?? 0 };
}

/** Trim, drop a trailing "kPa", and read whole numbers as integers. Anything else stays as typed. */
export function normalizeValue(raw: string): string {
  const stripped = raw.trim().replace(READINGS_INPUT.unitSuffix, '');
  return READINGS_INPUT.integer.test(stripped) ? String(Number(stripped)) : stripped;
}

/** True when the entry matches the answer, false when it does not, null for an empty entry (not an attempt). */
export async function judgeReading(judgement: ReadingJudgement): Promise<boolean | null> {
  const candidate = normalizeValue(judgement.raw);
  if (candidate === '') return null;
  return judgement.check.matches(candidate);
}

export function answerText(plan: ReadingsPlan): string {
  return String(plan.answerKpa);
}

export function valueLabel(reading: Reading): string {
  return `${String(reading.valueKpa)} ${READINGS_VALUES.unit}`;
}
