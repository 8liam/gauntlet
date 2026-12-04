import { describe, expect, it } from 'vitest';
import { READINGS_TEXT, READINGS_VALUES } from '../../../../src/levels/readings/readings.config';
import levelModule from '../../../../src/levels/readings/readings.level';
import {
  answerText,
  createReadingsPlan,
  formatMinute,
  judgeReading,
  latestSigned,
  normalizeValue,
  valueLabel,
} from '../../../../src/levels/readings/readings.logic';
import type { ReadingsViewHandlers, ReadingsViewModel } from '../../../../src/levels/readings/readings.types';
import { renderReadingsView } from '../../../../src/levels/readings/readings.view';
import { createFakeRng, createFakeReporter, serializeView } from './readings.helpers';

const noop = (): void => undefined;
const handlers: ReadingsViewHandlers = { onInput: noop, onSubmit: noop, registerCanvas: noop };

describe('readings plan', () => {
  it('is stable per seed', () => {
    expect(createReadingsPlan(createFakeRng(6))).toEqual(createReadingsPlan(createFakeRng(6)));
  });

  it('makes both shortcuts wrong on every seed', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const { readings, answerKpa } = createReadingsPlan(createFakeRng(seed));
      expect(readings).toHaveLength(4);
      const newest = readings.reduce((best, reading) => (reading.minute > best.minute ? reading : best));
      const newestLedger = readings
        .filter(reading => reading.source === 'ledger')
        .reduce((best, reading) => (reading.minute > best.minute ? reading : best));
      expect(newest.source).toBe('hall');
      expect(newest.signature).toBe('unsigned');
      expect(newestLedger.signature).toBe('draft');
      const signed = readings.filter(reading => reading.signature === 'signed');
      expect(signed).toHaveLength(2);
      expect(new Set(signed.map(reading => reading.minute)).size).toBe(2);
      const answer = latestSigned(readings);
      expect(answer?.valueKpa).toBe(answerKpa);
      expect(answer).not.toBe(newest);
      expect(answer).not.toBe(newestLedger);
      const values = readings.map(reading => reading.valueKpa).sort((a, b) => a - b);
      for (const [index, value] of values.entries()) {
        expect(value).toBeGreaterThanOrEqual(READINGS_VALUES.minKpa);
        expect(value).toBeLessThanOrEqual(READINGS_VALUES.maxKpa);
        const previous = values[index - 1];
        if (previous !== undefined) expect(value - previous).toBeGreaterThanOrEqual(READINGS_VALUES.minGapKpa);
      }
    }
  });

  it('shuffles the listing order across seeds', () => {
    const firsts = new Set(
      Array.from({ length: 100 }, (_, seed) => createReadingsPlan(createFakeRng(seed)).readings[0]?.signature),
    );
    expect(firsts.size).toBeGreaterThan(1);
  });

  it('formats times as HH:MM', () => {
    expect(formatMinute(9 * 60 + 5)).toBe('09:05');
    expect(formatMinute(16 * 60 + 45)).toBe('16:45');
  });
});

describe('readings answer', () => {
  const plan = createReadingsPlan(createFakeRng(10));

  it('normalises whole numbers and a trailing unit', () => {
    expect(normalizeValue(' 412 ')).toBe('412');
    expect(normalizeValue('412 kPa')).toBe('412');
    expect(normalizeValue('412KPA')).toBe('412');
    expect(normalizeValue('0412')).toBe('412');
    expect(normalizeValue('412.0')).toBe('412');
    expect(normalizeValue('4l2')).toBe('4l2');
  });

  it('passes the latest signed value and fails every other reading', async () => {
    const check = await createFakeReporter().createAnswerCheck(answerText(plan));
    for (const reading of plan.readings) {
      const result = await judgeReading({ check, raw: `${String(reading.valueKpa)} kPa` });
      expect(result).toBe(reading.valueKpa === plan.answerKpa);
    }
    expect(await judgeReading({ check, raw: `  ${String(plan.answerKpa)}  ` })).toBe(true);
  });

  it('treats an empty entry as no attempt', async () => {
    const check = await createFakeReporter().createAnswerCheck(answerText(plan));
    expect(await judgeReading({ check, raw: '   ' })).toBeNull();
    expect(await judgeReading({ check, raw: 'kPa' })).toBeNull();
  });
});

describe('readings view', () => {
  const plan = createReadingsPlan(createFakeRng(10));
  const model = (patch: Partial<ReadingsViewModel> = {}): ReadingsViewModel => ({
    readings: plan.readings, value: '', submitDisabled: false, inputDisabled: false, reducedMotion: false, ...patch,
  });
  const NUMERIC_ATTRIBUTES = /"(width|height)":\d+/g;

  it('never puts a reading value in text or attributes', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const seeded = createReadingsPlan(createFakeRng(seed));
      const html = serializeView(
        renderReadingsView({ ...model(), readings: seeded.readings }, handlers),
      ).replace(NUMERIC_ATTRIBUTES, '');
      for (const reading of seeded.readings) {
        expect(html).not.toContain(String(reading.valueKpa));
        expect(html).not.toContain(valueLabel(reading));
      }
    }
  });

  it('describes each canvas without leaking the value', () => {
    const html = serializeView(renderReadingsView(model(), handlers));
    expect(html.split(`"aria-label":"${READINGS_TEXT.canvasLabel}"`)).toHaveLength(5);
    expect(html.match(/"role":"img"/g)).toHaveLength(4);
  });

  it('states time and signature as text and gives every reading a position id', () => {
    const html = serializeView(renderReadingsView(model(), handlers));
    for (const reading of plan.readings) expect(html).toContain(formatMinute(reading.minute));
    for (const label of ['Signed', 'Unsigned', 'Unsigned draft', 'Hall display', 'Station ledger']) {
      expect(html).toContain(label);
    }
    expect(plan.readings.map(reading => reading.id)).toEqual(['reading-1', 'reading-2', 'reading-3', 'reading-4']);
  });

  it('disables the form when told to', () => {
    const html = serializeView(renderReadingsView(model({ submitDisabled: true, inputDisabled: true }), handlers));
    expect(html.match(/"disabled":true/g)).toHaveLength(2);
  });
});

describe('readings module', () => {
  it('registers as the judgment level', () => {
    expect(levelModule.id).toBe('readings');
    expect(levelModule.skill).toBe('judgment');
  });
});
