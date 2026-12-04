import { describe, expect, it } from 'vitest';
import { INVOICE_CLASS, INVOICE_LIST } from '../../../../src/levels/invoices/invoices.config';
import levelModule from '../../../../src/levels/invoices/invoices.level';
import {
  INITIAL_SELECTION,
  applyInput,
  createInvoicePlan,
  formatInvoiceDate,
  isSelectionKey,
  judgeArchive,
  selectionKey,
} from '../../../../src/levels/invoices/invoices.logic';
import type { InvoicesViewHandlers, SelectionInput, SelectionState } from '../../../../src/levels/invoices/invoices.types';
import { renderInvoicesView } from '../../../../src/levels/invoices/invoices.view';
import { createFakeRng, createFakeReporter, serializeView } from './invoices.helpers';

const noop = (): void => undefined;
const handlers: InvoicesViewHandlers = { onRowClick: noop, onKeyDown: noop, onArchive: noop, registerRow: noop };
const COUNT = INVOICE_LIST.count;

const click = (index: number, mods: { shift?: boolean; toggle?: boolean; trusted?: boolean } = {}): SelectionInput => ({
  kind: 'click', trusted: mods.trusted ?? true, index, shift: mods.shift ?? false, toggle: mods.toggle ?? false,
});
const key = (name: string, shift = false, trusted = true): SelectionInput => {
  if (!isSelectionKey(name)) throw new Error(`not a selection key: ${name}`);
  return { kind: 'key', trusted, key: name, shift };
};
const run = (inputs: readonly SelectionInput[], start: SelectionState = INITIAL_SELECTION): SelectionState =>
  inputs.reduce((state, input) => applyInput(state, input, COUNT), start);

describe('invoice plan', () => {
  it('is stable per seed', () => {
    expect(createInvoicePlan(createFakeRng(4))).toEqual(createInvoicePlan(createFakeRng(4)));
  });

  it('builds 24 sorted rows with one March run of 4 to 7 away from both ends', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const plan = createInvoicePlan(createFakeRng(seed));
      expect(plan.invoices).toHaveLength(COUNT);
      const days = plan.invoices.map(invoice => invoice.dayOfYear);
      expect([...days].sort((a, b) => a - b)).toEqual(days);
      expect(new Set(days).size).toBe(COUNT);
      expect(new Set(plan.invoices.map(invoice => invoice.id)).size).toBe(COUNT);
      const march = plan.marchIndices;
      expect(march.length).toBeGreaterThanOrEqual(INVOICE_LIST.marchMinRows);
      expect(march.length).toBeLessThanOrEqual(INVOICE_LIST.marchMaxRows);
      const first = march[0] ?? -1;
      expect(march).toEqual(Array.from({ length: march.length }, (_, offset) => first + offset));
      expect(first).toBeGreaterThanOrEqual(INVOICE_LIST.marginRows);
      expect(first + march.length).toBeLessThanOrEqual(COUNT - INVOICE_LIST.marginRows);
      for (const [index, invoice] of plan.invoices.entries()) {
        expect(march.includes(index)).toBe(invoice.month === INVOICE_LIST.marchMonthIndex);
      }
    }
  });

  it('varies the run position across seeds and prints readable dates', () => {
    const starts = new Set(Array.from({ length: 100 }, (_, seed) => createInvoicePlan(createFakeRng(seed)).marchIndices[0]));
    expect(starts.size).toBeGreaterThan(5);
    expect(formatInvoiceDate({ month: 2, day: 9 })).toBe('9 Mar 2025');
  });
});

describe('selection', () => {
  it('click selects one row and replaces the previous selection', () => {
    expect(run([click(3), click(5)]).selected).toEqual([5]);
  });

  it('shift click selects the range from the anchor, both directions', () => {
    expect(run([click(4), click(8, { shift: true })]).selected).toEqual([4, 5, 6, 7, 8]);
    expect(run([click(8), click(4, { shift: true })]).selected).toEqual([4, 5, 6, 7, 8]);
    expect(run([click(4), click(8, { shift: true }), click(6, { shift: true })]).selected).toEqual([4, 5, 6]);
  });

  it('ctrl or cmd click toggles a row and moves the anchor', () => {
    const state = run([click(2), click(6, { toggle: true }), click(7, { toggle: true }), click(6, { toggle: true })]);
    expect(state.selected).toEqual([2, 7]);
    expect(state.anchor).toBe(6);
  });

  it('ctrl plus shift click adds the range', () => {
    expect(run([click(1), click(10, { toggle: true }), click(12, { shift: true, toggle: true })]).selected)
      .toEqual([1, 10, 11, 12]);
  });

  it('arrows move the cursor only, clamped at the ends', () => {
    expect(run([key('ArrowDown'), key('ArrowDown')])).toMatchObject({ cursor: 2, selected: [] });
    expect(run([key('ArrowUp')]).cursor).toBe(0);
    expect(run([key('End'), key('ArrowDown')]).cursor).toBe(COUNT - 1);
    expect(run([key('End'), key('Home')]).cursor).toBe(0);
  });

  it('space toggles the cursor row and shift arrows extend from the anchor', () => {
    const toggled = run([key('ArrowDown'), key(' '), key('ArrowDown'), key('ArrowDown'), key(' ')]);
    expect(toggled.selected).toEqual([1, 3]);
    const extended = run([key('ArrowDown'), key('ArrowDown'), key('ArrowDown', true), key('ArrowDown', true)]);
    expect(extended.selected).toEqual([2, 3, 4]);
    expect(run([...Array<SelectionInput>(3).fill(key('ArrowDown')), key('ArrowUp', true)]).selected).toEqual([2, 3]);
  });

  it('the keyboard route with Space on each row selects exactly a run without any modifier', () => {
    const plan = createInvoicePlan(createFakeRng(2));
    const first = plan.marchIndices[0] ?? 0;
    const inputs: SelectionInput[] = [
      ...Array<SelectionInput>(first).fill(key('ArrowDown')),
      ...plan.marchIndices.flatMap((_, offset) => (offset === 0 ? [key(' ')] : [key('ArrowDown'), key(' ')])),
    ];
    expect(run(inputs).selected).toEqual(plan.marchIndices);
  });

  it('drops untrusted input and returns the same state object', () => {
    const start = run([click(3)]);
    expect(applyInput(start, click(9, { trusted: false }), COUNT)).toBe(start);
    expect(applyInput(start, key('ArrowDown', false, false), COUNT)).toBe(start);
  });
});

describe('archive pass rule', () => {
  it('passes exactly the March rows and fails any other set', async () => {
    const plan = createInvoicePlan(createFakeRng(14));
    const check = await createFakeReporter().createAnswerCheck(selectionKey(plan.invoices, plan.marchIndices));
    const judge = (indices: readonly number[], trusted = true): Promise<boolean | null> =>
      judgeArchive({ trusted, selectionKey: selectionKey(plan.invoices, indices), check });
    const march = plan.marchIndices;
    const first = march[0] ?? 0;
    expect(await judge(march)).toBe(true);
    expect(await judge([...march].reverse())).toBe(true);
    expect(await judge(march.slice(1))).toBe(false);
    expect(await judge([...march, first - 1])).toBe(false);
    expect(await judge([...march, first + march.length])).toBe(false);
    expect(await judge([])).toBe(false);
    expect(await judge(march, false)).toBeNull();
  });
});

describe('invoices view', () => {
  const plan = createInvoicePlan(createFakeRng(14));
  const render = (selected: readonly number[]): string =>
    serializeView(
      renderInvoicesView(
        { rows: plan.invoices, selection: { selected, anchor: null, cursor: 0 }, disabled: false, reducedMotion: false },
        handlers,
      ),
    );

  it('never contains the answer key', () => {
    const answer = selectionKey(plan.invoices, plan.marchIndices);
    expect(render([])).not.toContain(answer);
    expect(render(plan.marchIndices)).not.toContain(answer);
  });

  it('gives every row the same class, with selection only in aria-selected', () => {
    const html = render([]);
    expect(html.split(`"class":"${INVOICE_CLASS.row}"`)).toHaveLength(COUNT + 1);
    expect(html).not.toContain('"data-');
    const rowStates = [...html.matchAll(/"aria-selected":(true|false)/g)].map(match => match[1]);
    expect(rowStates).toEqual(Array<string>(COUNT).fill('false'));
    expect(render([2]).match(/"aria-selected":true/g)).toHaveLength(1);
  });

  it('is a multi-select listbox', () => {
    const html = render([]);
    expect(html).toContain('"role":"listbox"');
    expect(html).toContain('"aria-multiselectable":"true"');
  });
});

describe('invoices module', () => {
  it('registers as the hands level', () => {
    expect(levelModule.id).toBe('invoices');
    expect(levelModule.skill).toBe('hands');
  });
});
