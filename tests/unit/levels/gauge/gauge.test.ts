import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAUGE_NEEDLES, GAUGE_SCALE, GAUGE_TEXT } from '../../../../src/levels/gauge/gauge.config';
import {
  candidateValues, evaluateEntry, generateGauge, needleSpec, parseEntry, polarPoint, scaleMarks, valueToAngle,
} from '../../../../src/levels/gauge/gauge.logic';
import levelModule from '../../../../src/levels/gauge/gauge.level';
import { fakeReporter, fakeRng } from './fakes';

const SEEDS = Array.from({ length: 200 }, (_, index) => index * 7919 + 1);

describe('gauge generation', () => {
  it('is deterministic per seed', () => {
    expect(generateGauge(fakeRng(42))).toEqual(generateGauge(fakeRng(42)));
  });

  it('always lands on an even minor tick with the peak needle far away', () => {
    for (const seed of SEEDS) {
      const { value, peak } = generateGauge(fakeRng(seed));
      expect(value % GAUGE_SCALE.minorStep).toBe(0);
      expect(peak % GAUGE_SCALE.minorStep).toBe(0);
      expect(value).toBeGreaterThanOrEqual(GAUGE_SCALE.valueMin);
      expect(value).toBeLessThanOrEqual(GAUGE_SCALE.valueMax);
      expect(Math.abs(peak - value)).toBeGreaterThanOrEqual(GAUGE_SCALE.minPeakGap);
    }
  });

  it('varies across seeds', () => {
    const values = new Set(SEEDS.map(seed => generateGauge(fakeRng(seed)).value));
    expect(values.size).toBeGreaterThan(10);
  });
});

describe('dial geometry', () => {
  it('maps the scale ends to the sweep ends', () => {
    expect(valueToAngle(GAUGE_SCALE.min)).toBe(GAUGE_SCALE.sweepStartDeg);
    expect(valueToAngle(GAUGE_SCALE.max)).toBe(GAUGE_SCALE.sweepEndDeg);
    expect(valueToAngle(50)).toBeCloseTo(0);
  });

  it('points straight up at zero degrees and right at 90', () => {
    const up = polarPoint({ x: 10, y: 10 }, 5, 0);
    expect(up.x).toBeCloseTo(10);
    expect(up.y).toBeCloseTo(5);
    const right = polarPoint({ x: 10, y: 10 }, 5, 90);
    expect(right.x).toBeCloseTo(15);
    expect(right.y).toBeCloseTo(10);
  });

  it('keeps the answer needle longer and thicker than the peak needle', () => {
    expect(needleSpec('main').lengthRatio).toBeGreaterThan(needleSpec('peak').lengthRatio);
    expect(needleSpec('main').width).toBeGreaterThan(needleSpec('peak').width);
    expect(GAUGE_NEEDLES.main.width).toBeGreaterThanOrEqual(GAUGE_NEEDLES.peak.width * 2);
  });

  it('draws 51 ticks, 11 major and 6 labelled', () => {
    const marks = scaleMarks();
    expect(marks).toHaveLength(51);
    expect(marks.filter(mark => mark.major)).toHaveLength(11);
    expect(marks.filter(mark => mark.labelled)).toHaveLength(6);
  });
});

describe('entry parsing', () => {
  it('accepts whole numbers in range, with spaces and leading zeros', () => {
    expect(parseEntry('42')).toEqual({ kind: 'number', value: 42 });
    expect(parseEntry('  042 ')).toEqual({ kind: 'number', value: 42 });
    expect(parseEntry('0')).toEqual({ kind: 'number', value: 0 });
    expect(parseEntry('100')).toEqual({ kind: 'number', value: 100 });
  });

  it('rejects blanks, decimals, signs, words and out of range numbers', () => {
    for (const raw of ['', '   ', '4.2', '-4', '+4', '4e1', 'abc', '101', '1000', '4 2']) {
      expect(parseEntry(raw)).toEqual({ kind: 'invalid' });
    }
  });
});

describe('pass rule', () => {
  it('lists only even values within the tolerance', () => {
    expect(candidateValues(42)).toEqual(['42']);
    expect(candidateValues(41)).toEqual(['40', '42']);
    expect(candidateValues(0)).toEqual(['0']);
    expect(candidateValues(1)).toEqual(['0', '2']);
    expect(candidateValues(99)).toEqual(['98', '100']);
  });

  it('passes within 1 and fails beyond it, for every even value', async () => {
    const reporter = fakeReporter();
    const values = Array.from(
      { length: (GAUGE_SCALE.valueMax - GAUGE_SCALE.valueMin) / GAUGE_SCALE.minorStep + 1 },
      (_, index) => GAUGE_SCALE.valueMin + index * GAUGE_SCALE.minorStep,
    );
    for (const value of values) {
      const check = await reporter.createAnswerCheck(String(value));
      expect(await evaluateEntry(value, check)).toBe(true);
      expect(await evaluateEntry(value - 1, check)).toBe(true);
      expect(await evaluateEntry(value + 1, check)).toBe(true);
      expect(await evaluateEntry(value - 2, check)).toBe(false);
      expect(await evaluateEntry(value + 2, check)).toBe(false);
    }
  });

  it('fails the thin peak needle value', async () => {
    const reporter = fakeReporter();
    for (const seed of SEEDS) {
      const { value, peak } = generateGauge(fakeRng(seed));
      const check = await reporter.createAnswerCheck(String(value));
      expect(await evaluateEntry(peak, check)).toBe(false);
    }
  });
});

describe('attempt transitions through the reporter', () => {
  it('walks open, open, locked on three misses', () => {
    const reporter = fakeReporter();
    expect(reporter.attempt(false, null)).toEqual({ status: 'open', attemptsLeft: 2 });
    expect(reporter.attempt(false, null)).toEqual({ status: 'open', attemptsLeft: 1 });
    expect(reporter.attempt(false, null)).toEqual({ status: 'locked', reason: 'attempts-used' });
  });

  it('reports the attempt number on a late pass', () => {
    const reporter = fakeReporter();
    reporter.attempt(false, null);
    expect(reporter.attempt(true, null)).toEqual({ status: 'passed', attempt: 2 });
  });
});

describe('answer exposure', () => {
  it('keeps seed-dependent values out of every static string', () => {
    const staticStrings = JSON.stringify(GAUGE_TEXT);
    for (const seed of SEEDS.slice(0, 20)) {
      const { value } = generateGauge(fakeRng(seed));
      expect(staticStrings).not.toContain(`"${String(value)}"`);
    }
    expect(GAUGE_TEXT.canvasLabel).not.toMatch(/needle (at|reads|is)/i);
  });

  it('exports the level module shape the registry expects', () => {
    expect(levelModule.id).toBe('gauge');
    expect(levelModule.skill).toBe('sight');
  });
});

describe('mode independence', () => {
  it('takes no mode or reduced-motion input in its logic module', () => {
    const source = readFileSync('src/levels/gauge/gauge.logic.ts', 'utf8');
    expect(source).not.toMatch(/\bmode\b/);
    expect(source).not.toMatch(/reducedMotion/);
  });
});
