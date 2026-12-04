import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LOOKUP_CODE, LOOKUP_TIMING } from '../../../../src/levels/lookup/lookup.config';
import levelModule from '../../../../src/levels/lookup/lookup.level';
import {
  browserLookupTimers,
  codeDistance,
  createLookupPlan,
  createSearchScheduler,
  drawDelayMs,
  judgeOpen,
  normalizeQuery,
  searchCatalog,
} from '../../../../src/levels/lookup/lookup.logic';
import type { LookupList, LookupViewHandlers, LookupViewModel } from '../../../../src/levels/lookup/lookup.types';
import { renderLookupView } from '../../../../src/levels/lookup/lookup.view';
import { createFakeRng, createFakeReporter, serializeView } from './lookup.helpers';

const noop = (): void => undefined;
const handlers: LookupViewHandlers = { onInput: noop, onSubmit: noop, onOpen: noop };

function schedulerHarness(seed: number) {
  const rng = createFakeRng(seed);
  const reporter = createFakeReporter();
  const busyLog: boolean[] = [];
  const results: string[] = [];
  const scheduler = createSearchScheduler({
    nextDelayMs: () => drawDelayMs(rng),
    timers: browserLookupTimers,
    onBusy: busy => busyLog.push(busy),
    onResults: query => results.push(query),
    onSignal: name => { reporter.signal(name); },
  });
  return { scheduler, reporter, busyLog, results };
}

describe('lookup plan', () => {
  it('is stable per seed', () => {
    expect(createLookupPlan(createFakeRng(11))).toEqual(createLookupPlan(createFakeRng(11)));
    expect(createLookupPlan(createFakeRng(11)).target).not.toBe(createLookupPlan(createFakeRng(12)).target);
  });

  it('puts a one-character decoy in Recent parcels and never the target', () => {
    for (let seed = 0; seed < 100; seed += 1) {
      const plan = createLookupPlan(createFakeRng(seed));
      expect(plan.target).toHaveLength(LOOKUP_CODE.length);
      expect(codeDistance(plan.target, plan.decoy)).toBe(1);
      expect(plan.recent).toContain(plan.decoy);
      expect(plan.recent).not.toContain(plan.target);
      expect(new Set(plan.catalog).size).toBe(plan.catalog.length);
      for (const filler of plan.catalog.filter(code => code !== plan.target && code !== plan.decoy)) {
        expect(codeDistance(filler, plan.target)).toBeGreaterThanOrEqual(LOOKUP_CODE.minFillerDistance);
        expect(codeDistance(filler, plan.decoy)).toBeGreaterThanOrEqual(LOOKUP_CODE.minFillerDistance);
      }
    }
  });
});

describe('lookup search', () => {
  const plan = createLookupPlan(createFakeRng(5));

  it('normalises case and spaces', () => {
    expect(normalizeQuery(' ab c2 ')).toBe('ABC2');
  });

  it('returns the target and the decoy for the target code, and nothing for an empty query', () => {
    expect([...searchCatalog(plan, plan.target)].sort()).toEqual([plan.decoy, plan.target].sort());
    expect(searchCatalog(plan, plan.target.toLowerCase())).toContain(plan.target);
    expect(searchCatalog(plan, '')).toEqual([]);
    expect(searchCatalog(plan, 'ZZ')).toEqual([]);
  });
});

describe('lookup pass rule', () => {
  const results: LookupList = { kind: 'results', query: 'X' };
  const base = { busy: false, list: results, codeIsTarget: true, queryIsTarget: true };

  it('passes the target opened from a current results list for the target query', () => {
    expect(judgeOpen(base)).toBe(true);
  });

  it('fails while busy, from recent, for the decoy, and from results for another query', () => {
    expect(judgeOpen({ ...base, busy: true })).toBe(false);
    expect(judgeOpen({ ...base, list: { kind: 'recent' } })).toBe(false);
    expect(judgeOpen({ ...base, codeIsTarget: false })).toBe(false);
    expect(judgeOpen({ ...base, queryIsTarget: false })).toBe(false);
  });
});

describe('lookup scheduler with fake timers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('draws the delay inside 5 to 9 s from the seeded generator', () => {
    const delays = Array.from({ length: 200 }, (_, seed) => drawDelayMs(createFakeRng(seed)));
    expect(Math.min(...delays)).toBeGreaterThanOrEqual(LOOKUP_TIMING.minDelayMs);
    expect(Math.max(...delays)).toBeLessThanOrEqual(LOOKUP_TIMING.maxDelayMs);
    expect(new Set(delays).size).toBeGreaterThan(50);
  });

  it('stays busy until exactly the drawn delay, then lands results once', () => {
    const delay = drawDelayMs(createFakeRng(21));
    const { scheduler, reporter, busyLog, results } = schedulerHarness(21);
    scheduler.touch('abc123');
    expect(scheduler.isBusy()).toBe(true);
    vi.advanceTimersByTime(delay - 1);
    expect(results).toEqual([]);
    expect(scheduler.isBusy()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(results).toEqual(['ABC123']);
    expect(scheduler.isBusy()).toBe(false);
    expect(busyLog).toEqual([true, false]);
    expect(reporter.signals).toEqual(['lookup-busy', 'lookup-results']);
  });

  it('restarts the wait on every keystroke and on Enter, and reports busy once per burst', () => {
    const { scheduler, reporter, results } = schedulerHarness(3);
    scheduler.touch('a');
    vi.advanceTimersByTime(LOOKUP_TIMING.minDelayMs - 1);
    scheduler.touch('ab');
    vi.advanceTimersByTime(LOOKUP_TIMING.minDelayMs - 1);
    expect(results).toEqual([]);
    scheduler.touch('ab');
    vi.advanceTimersByTime(LOOKUP_TIMING.maxDelayMs);
    expect(results).toEqual(['AB']);
    expect(reporter.signals.filter(name => name === 'lookup-busy')).toHaveLength(1);
  });

  it('cancels the search when the query is emptied', () => {
    const { scheduler, busyLog, results } = schedulerHarness(8);
    scheduler.touch('ab');
    scheduler.touch('  ');
    vi.advanceTimersByTime(LOOKUP_TIMING.maxDelayMs * 2);
    expect(results).toEqual([]);
    expect(scheduler.isBusy()).toBe(false);
    expect(busyLog).toEqual([true, false]);
  });

  it('never times out: results still land after a long pause on the page', () => {
    const { scheduler, results } = schedulerHarness(9);
    scheduler.touch('ab');
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(results).toEqual(['AB']);
  });

  it('plays the legitimate path to a pass and the stale-row path to a fail', async () => {
    const plan = createLookupPlan(createFakeRng(31));
    const reporter = createFakeReporter();
    const check = await reporter.createAnswerCheck(plan.target);
    const { scheduler, results } = schedulerHarness(31);
    scheduler.touch(plan.target);
    const busyJudgement = judgeOpen({
      busy: scheduler.isBusy(), list: { kind: 'recent' },
      codeIsTarget: await check.matches(plan.decoy), queryIsTarget: false,
    });
    expect(busyJudgement).toBe(false);
    vi.advanceTimersByTime(LOOKUP_TIMING.maxDelayMs);
    const query = results[0] ?? '';
    const list: LookupList = { kind: 'results', query };
    expect(judgeOpen({
      busy: scheduler.isBusy(), list,
      codeIsTarget: await check.matches(plan.decoy), queryIsTarget: await check.matches(query),
    })).toBe(false);
    expect(judgeOpen({
      busy: scheduler.isBusy(), list,
      codeIsTarget: await check.matches(plan.target), queryIsTarget: await check.matches(query),
    })).toBe(true);
  });
});

describe('lookup view', () => {
  const plan = createLookupPlan(createFakeRng(5));
  const model = (patch: Partial<LookupViewModel>): LookupViewModel => ({
    target: plan.target, query: '', busy: false, list: { kind: 'recent' }, rows: plan.recent,
    disabled: false, openedCode: null, reducedMotion: false, ...patch,
  });
  const render = (patch: Partial<LookupViewModel>): string => serializeView(renderLookupView(model(patch), handlers));

  it('marks neither the target row nor the decoy row', () => {
    const html = render({ list: { kind: 'results', query: plan.target }, rows: searchCatalog(plan, plan.target) });
    const withoutCodes = html.split(plan.target).join('').split(plan.decoy).join('');
    expect(withoutCodes).not.toMatch(/target|decoy|correct|answer/i);
  });

  it('keeps stale rows, marks the list busy and says Searching while waiting', () => {
    const html = render({ busy: true, query: 'ab' });
    expect(html).toContain('"aria-busy":true');
    expect(html).toContain('Searching');
    for (const code of plan.recent) expect(html).toContain(code);
    expect(html).toContain('Recent parcels');
  });

  it('keeps the busy marker on the results region even when the stale list is empty', () => {
    const html = render({ busy: true, rows: [] });
    expect(html).toContain('"aria-busy":true');
    expect(html).toContain('Searching');
    expect(html).not.toContain('"role":"listbox"');
  });

  it('writes the query into the results header', () => {
    expect(render({ list: { kind: 'results', query: 'QRS234' }, rows: [] })).toContain('Results for \\"QRS234\\"');
  });
});

describe('lookup module', () => {
  it('registers as the patience level', () => {
    expect(levelModule.id).toBe('lookup');
    expect(levelModule.skill).toBe('patience');
  });
});
