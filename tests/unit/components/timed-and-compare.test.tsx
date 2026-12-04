// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { CompareLevel } from '../../../src/levels/compare/compare.component';
import { CELL_COUNT, COMPARE_TEXT } from '../../../src/levels/compare/compare.config';
import { cellLabel, generateCompare, nextFocus } from '../../../src/levels/compare/compare.logic';
import { GateLevel } from '../../../src/levels/gate/gate.component';
import { GATE_PHASE_SIGNALS, GATE_TEXT, GATE_TIMING } from '../../../src/levels/gate/gate.config';
import { createGatePlan } from '../../../src/levels/gate/gate.logic';
import { LookupLevel } from '../../../src/levels/lookup/lookup.component';
import { LOOKUP_TEXT } from '../../../src/levels/lookup/lookup.config';
import { createLookupPlan, drawDelayMs } from '../../../src/levels/lookup/lookup.logic';
import { advance, attributes, button, expectHiddenAnswer, expectReadableCode, mountLevel } from './component.helpers';
import { ALTERNATE_SEED_BYTE, FIRST_ATTEMPT, TICK_MS } from './component.fixtures.config';

it('Compare keeps the differing index out of its markup and supports keyboard cell navigation', async () => {
  const level = await mountLevel('compare', CompareLevel);
  const { differing } = generateCompare(level.rng());
  // The index is a single digit. Every cell has a row/column label, so check the full markup
  // against a mount with a different answer instead of banning digits used by all cells.
  const initialMarkup = level.container.innerHTML;
  const initialAttributes = attributes(level.container);
  const initial = button(cellLabel(differing));
  initial.focus();
  fireEvent.keyDown(initial, { key: 'ArrowRight' });
  expect(document.activeElement).toBe(button(cellLabel(nextFocus(differing, 'ArrowRight'))));
  fireEvent.click(initial);
  await waitFor(() => { expect(level.controller.levelView('compare').state).toEqual({
    status: 'passed', attempt: FIRST_ATTEMPT,
  }); });
  expect(initial).toHaveProperty('disabled', true);
  level.unmount();

  const alternative = await mountLevel('compare', CompareLevel, false, ALTERNATE_SEED_BYTE);
  expect(generateCompare(alternative.rng()).differing).not.toBe(differing);
  expect(alternative.container.innerHTML).toBe(initialMarkup);
  expect(attributes(alternative.container)).toEqual(initialAttributes);
});

it('Compare locks after three wrong cells', async () => {
  const level = await mountLevel('compare', CompareLevel);
  const { differing } = generateCompare(level.rng());
  const wrong = button(cellLabel((differing + FIRST_ATTEMPT) % CELL_COUNT));
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
    fireEvent.click(wrong);
    await waitFor(() => { expect(level.attempt).toHaveBeenCalledTimes(count); });
  }
  expect(screen.getByText(COMPARE_TEXT.locked)).toBeTruthy();
  expect(wrong).toHaveProperty('disabled', true);
});

it('Gate fails at both false signals and passes only after the seeded green time', async () => {
  vi.useFakeTimers();
  const level = await mountLevel('gate', GateLevel, true);
  const { greenAtMs } = createGatePlan(level.rng());
  expectHiddenAnswer(level.container, String(greenAtMs));
  const open = button(GATE_TEXT.openButton);
  await advance(GATE_TIMING.falseDoneMs);
  expect(screen.getByText(GATE_TEXT.status.done)).toBeTruthy();
  fireEvent.click(open);
  await advance(GATE_TIMING.falseReadyMs - GATE_TIMING.falseDoneMs);
  expect(screen.getByText(GATE_TEXT.status.ready)).toBeTruthy();
  expect(screen.getByText(GATE_TEXT.sealLabel.amber)).toBeTruthy();
  fireEvent.click(open);
  await advance(greenAtMs - GATE_TIMING.falseReadyMs - TICK_MS);
  expect(screen.getByText(GATE_TEXT.sealLabel.amber)).toBeTruthy();
  await advance(TICK_MS);
  expect(screen.getByText(GATE_TEXT.sealLabel.green)).toBeTruthy();
  fireEvent.click(open);
  expect(level.attempt.mock.calls.map(([passed]) => passed)).toEqual([false, false, true]);
  expect(level.events().flatMap(event => event.type === 'signal' ? [event.name] : []))
    .toEqual(Object.values(GATE_PHASE_SIGNALS));
});

it('Gate disables the button at the attempt cap even after green', async () => {
  vi.useFakeTimers();
  const level = await mountLevel('gate', GateLevel);
  const open = button(GATE_TEXT.openButton);
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) fireEvent.click(open);
  await advance(createGatePlan(level.rng()).greenAtMs);
  expect(open).toHaveProperty('disabled', true);
  fireEvent.click(open);
  expect(level.attempt).toHaveBeenCalledTimes(MAX_ATTEMPTS);
});

it('Lookup keeps the target on the ticket and rejects a stale row while waiting', async () => {
  vi.useFakeTimers();
  const level = await mountLevel('lookup', LookupLevel);
  const rng = level.rng();
  const { target, decoy } = createLookupPlan(rng);
  const delay = drawDelayMs(rng);
  expectReadableCode(level.container, target);
  expect(level.container.innerHTML.indexOf(target)).toBe(level.container.innerHTML.lastIndexOf(target));
  expect(screen.queryByRole('button', { name: LOOKUP_TEXT.openLabel(target) })).toBeNull();
  fireEvent.input(screen.getByRole('textbox', { name: LOOKUP_TEXT.searchLabel }), { target: { value: target } });
  await advance(delay - TICK_MS);
  expect(screen.getByText(LOOKUP_TEXT.searching)).toBeTruthy();
  expect(screen.getByText(LOOKUP_TEXT.recentHeader)).toBeTruthy();
  fireEvent.click(button(LOOKUP_TEXT.openLabel(decoy)));
  await level.flushChecks();
  expect(level.attempt).toHaveBeenLastCalledWith(false, expect.any(Event));
  await advance(TICK_MS);
  expect(screen.getByText(LOOKUP_TEXT.resultsHeader(target))).toBeTruthy();
  fireEvent.click(button(LOOKUP_TEXT.openLabel(target)));
  await level.flushChecks();
  expect(level.attempt).toHaveBeenLastCalledWith(true, expect.any(Event));
  expect(level.events().flatMap(event => event.type === 'signal' ? [event.name] : []))
    .toEqual(['lookup-busy', 'lookup-results']);
});

it('Lookup locks stale open controls after the attempt cap', async () => {
  const level = await mountLevel('lookup', LookupLevel);
  const { decoy } = createLookupPlan(level.rng());
  const open = button(LOOKUP_TEXT.openLabel(decoy));
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
    fireEvent.click(open);
    await waitFor(() => { expect(level.attempt).toHaveBeenCalledTimes(count); });
  }
  expect(open).toHaveProperty('disabled', true);
});
