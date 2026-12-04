// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { TraceLevel } from '../../../src/levels/trace/trace.component';
import { TRACE_BOARD, TRACE_TEXT } from '../../../src/levels/trace/trace.config';
import { generateLayout } from '../../../src/levels/trace/trace.logic';
import type { Point } from '../../../src/levels/trace/trace.types';
import { SealLevel } from '../../../src/levels/seal/seal.component';
import { SEAL_COUNTDOWN, SEAL_HOLD_MS, SEAL_KEY_STEP, SEAL_NOTCH, SEAL_TEXT, SEAL_TRACK } from '../../../src/levels/seal/seal.config';
import { generateBoard } from '../../../src/levels/seal/seal.logic';
import { InvoicesLevel } from '../../../src/levels/invoices/invoices.component';
import { INVOICE_TEXT } from '../../../src/levels/invoices/invoices.config';
import { createInvoicePlan, selectionKey } from '../../../src/levels/invoices/invoices.logic';
import { advance, atTrustedHandler, button, expectHiddenAnswer, mountLevel, required } from './component.helpers';
import { FIRST_ATTEMPT, SPACE_KEY, TICK_MS, TRACE_POINTER_ID } from './component.fixtures.config';

function key(element: Element, init: KeyboardEventInit): void {
  atTrustedHandler(() => { fireEvent.keyDown(element, init); });
}

it('Trace drops synthetic pointer and keyboard events and passes along the seeded lane at the trusted handler', async () => {
  const level = await mountLevel('trace', TraceLevel);
  const layout = generateLayout(level.rng());
  const board = screen.getByRole('group', { name: TRACE_TEXT.boardLabel });
  const start = button(TRACE_TEXT.startAria);
  vi.spyOn(board, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, TRACE_BOARD.width, TRACE_BOARD.height),
  );
  Object.defineProperty(board, 'setPointerCapture', { value: vi.fn() });
  const pointer = (point: Point) => ({
    clientX: point.x, clientY: point.y, pointerId: TRACE_POINTER_ID,
  });
  const route = [layout.start, ...layout.checkpoints, layout.end];
  // SVG coordinates describe the visible lane. The serialized traversal answer is private.
  expectHiddenAnswer(level.container, JSON.stringify(route));
  fireEvent.keyDown(start, SPACE_KEY);
  fireEvent.pointerDown(board, pointer(layout.start));
  expect(screen.queryByText(new RegExp(TRACE_TEXT.tracing))).toBeNull();
  expect(level.attempt).not.toHaveBeenCalled();

  atTrustedHandler(() => {
    fireEvent.pointerDown(board, pointer(layout.start));
    for (const checkpoint of layout.checkpoints) fireEvent.pointerMove(board, pointer(checkpoint));
    fireEvent.pointerUp(board, pointer(layout.end));
  });
  expect(level.attempt).toHaveBeenCalledExactlyOnceWith(true, expect.any(Event));
  expect(screen.getByText(TRACE_TEXT.passed)).toBeTruthy();
});

it('Trace locks after early releases and ignores more trusted input', async () => {
  const level = await mountLevel('trace', TraceLevel);
  const start = button(TRACE_TEXT.startAria);
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
    key(start, SPACE_KEY);
    key(start, SPACE_KEY);
  }
  expect(level.attempt.mock.calls.map(([passed]) => passed)).toEqual(Array<boolean>(MAX_ATTEMPTS).fill(false));
  expect(screen.getByText(TRACE_TEXT.locked)).toBeTruthy();
  key(start, SPACE_KEY);
  key(start, SPACE_KEY);
  expect(level.attempt).toHaveBeenCalledTimes(MAX_ATTEMPTS);
});

function alignSeal(handle: Element, board: ReturnType<typeof generateBoard>, moved: boolean): void {
  const steps = (from: number, to: number): number => {
    const distance = Math.round((to - from) / SEAL_KEY_STEP);
    for (let offset = 0; offset < Math.abs(distance); offset++) {
      key(handle, { code: distance < 0 ? 'ArrowLeft' : 'ArrowRight' });
    }
    return from + distance * SEAL_KEY_STEP;
  };
  const from = moved ? board.startX : steps(board.startX, board.firstNotch);
  steps(from, board.secondNotch);
}

it('Seal drops synthetic input, moves the notch once and completes the reduced-motion hold at the threshold', async () => {
  vi.useFakeTimers();
  const level = await mountLevel('seal', SealLevel, true);
  const board = generateBoard(level.rng());
  const handle = button(SEAL_TEXT.handleAria);
  const track = screen.getByRole('group', { name: SEAL_TEXT.boardLabel });
  vi.spyOn(track, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, SEAL_TRACK.width, SEAL_TRACK.height),
  );
  const capture = vi.fn();
  Object.defineProperty(track, 'setPointerCapture', { value: capture });
  // The initial SVG shows the first notch. The final notch rectangle must be absent.
  expectHiddenAnswer(level.container, `x="${String(board.secondNotch - SEAL_NOTCH.halfWidth)}"`);
  const markup = level.container.innerHTML;
  fireEvent.keyDown(handle, { code: 'ArrowRight' });
  fireEvent.pointerDown(handle, { clientX: board.startX, pointerId: TRACE_POINTER_ID });
  expect(capture).not.toHaveBeenCalled();
  expect(level.container.innerHTML).toBe(markup);
  expect(level.attempt).not.toHaveBeenCalled();

  alignSeal(handle, board, false);
  key(handle, SPACE_KEY);
  expect(screen.getByText(SEAL_COUNTDOWN.steps[0])).toBeTruthy();
  await advance(SEAL_HOLD_MS - TICK_MS);
  expect(screen.getByText(SEAL_COUNTDOWN.steps[2])).toBeTruthy();
  expect(level.events().flatMap(event => event.type === 'signal' ? [event.name] : []))
    .toEqual(['notch-moved']);
  await advance(TICK_MS);
  expect(level.events().flatMap(event => event.type === 'signal' ? [event.name] : []))
    .toEqual(['notch-moved', 'hold-complete']);
  key(handle, SPACE_KEY);
  expect(screen.getByText(SEAL_TEXT.passed)).toBeTruthy();
});

it('Seal rejects early releases and locks the board at the cap', async () => {
  vi.useFakeTimers();
  const level = await mountLevel('seal', SealLevel);
  const board = generateBoard(level.rng());
  const handle = button(SEAL_TEXT.handleAria);
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
    alignSeal(handle, board, count !== FIRST_ATTEMPT);
    key(handle, SPACE_KEY);
    key(handle, SPACE_KEY);
  }
  expect(level.attempt.mock.calls.map(([passed]) => passed)).toEqual(Array<boolean>(MAX_ATTEMPTS).fill(false));
  expect(screen.getByText(SEAL_TEXT.locked)).toBeTruthy();
  alignSeal(handle, board, true);
  key(handle, SPACE_KEY);
  await advance(SEAL_HOLD_MS);
  key(handle, SPACE_KEY);
  expect(level.attempt).toHaveBeenCalledTimes(MAX_ATTEMPTS);
});

it('Invoices ignores synthetic selection and archive, and trusted empty archive costs no attempt', async () => {
  const level = await mountLevel('invoices', InvoicesLevel);
  const { invoices, marchIndices } = createInvoicePlan(level.rng());
  expectHiddenAnswer(level.container, selectionKey(invoices, marchIndices));
  const rows = screen.getAllByRole('option');
  const first = required(rows[marchIndices[0] ?? -1]);
  const archive = button(INVOICE_TEXT.archiveButton);
  fireEvent.click(first);
  fireEvent.keyDown(first, SPACE_KEY);
  expect(first.getAttribute('aria-selected')).toBe('false');
  atTrustedHandler(() => { fireEvent.click(archive); });
  await level.flushChecks();
  expect(level.attempt).not.toHaveBeenCalled();

  for (const index of marchIndices) {
    atTrustedHandler(() => { fireEvent.click(required(rows[index]), { ctrlKey: true }); });
  }
  fireEvent.click(archive);
  await level.flushChecks();
  expect(level.attempt).not.toHaveBeenCalled();
  atTrustedHandler(() => { fireEvent.click(archive); });
  await waitFor(() => { expect(level.attempt).toHaveBeenCalledExactlyOnceWith(true, expect.any(Event)); });
});

it('Invoices spends attempts on a wrong nonempty selection and disables archive at the cap', async () => {
  const level = await mountLevel('invoices', InvoicesLevel);
  const plan = createInvoicePlan(level.rng());
  const wrongIndex = plan.invoices.findIndex((_, index) => !plan.marchIndices.includes(index));
  const wrong = required(screen.getAllByRole('option')[wrongIndex]);
  const archive = button(INVOICE_TEXT.archiveButton);
  atTrustedHandler(() => { fireEvent.click(wrong); });
  for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
    atTrustedHandler(() => { fireEvent.click(archive); });
    await waitFor(() => { expect(level.attempt).toHaveBeenCalledTimes(count); });
  }
  expect(level.attempt.mock.calls.map(([passed]) => passed)).toEqual(Array<boolean>(MAX_ATTEMPTS).fill(false));
  expect(archive).toHaveProperty('disabled', true);
});
