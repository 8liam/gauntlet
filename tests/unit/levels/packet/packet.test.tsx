import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { RefObject, VNode } from 'preact';
import {
  PACKET_CONFIG, PACKET_HANDBOOK, PACKET_HEADERS, PACKET_TEXT,
} from '../../../../src/levels/packet/packet.config';
import {
  buildPacketPuzzle, canSubmit, containsBannedWord, createPacketController, findFirstParcel, formatDeparture,
  manifestCells, normalizeReference,
} from '../../../../src/levels/packet/packet.logic';
import type { PacketPuzzle, PacketViewProps } from '../../../../src/levels/packet/packet.types';
import { PacketView } from '../../../../src/levels/packet/packet.view';
import { fakeReporter, fakeRng } from './packet.helpers';
import { asVNode, collectRendered, findButtons } from './vnode.helpers';

const SEED = 19;
const MANY_SEEDS = 500;
const MIN_GAP_MINUTES = 15;
const SOURCE_FILES = [
  'packet.config.ts', 'packet.logic.ts', 'packet.types.ts', 'packet.view.tsx', 'packet.draw.ts', 'packet.component.tsx',
];

const emptyRef: RefObject<HTMLCanvasElement> = { current: null };

function makeController(puzzle: PacketPuzzle) {
  const reporter = fakeReporter();
  const check = reporter.createAnswerCheck(normalizeReference(puzzle.answer));
  const controller = createPacketController(check, { attempt: (passed, source) => reporter.attempt(passed, source) });
  return { reporter, controller };
}

function viewProps(overrides: Partial<PacketViewProps> = {}): PacketViewProps {
  return {
    canvasRef: emptyRef, reference: '', open: true, passed: false, reducedMotion: false,
    onReferenceInput: () => undefined, onSubmit: () => undefined, ...overrides,
  };
}

function render(props: PacketViewProps): VNode {
  return asVNode(PacketView(props));
}

describe('packet puzzle', () => {
  it('is fixed for a fixed seed and differs between seeds', () => {
    expect(buildPacketPuzzle(fakeRng(SEED))).toEqual(buildPacketPuzzle(fakeRng(SEED)));
    expect(buildPacketPuzzle(fakeRng(SEED)).answer).not.toBe(buildPacketPuzzle(fakeRng(SEED + 1)).answer);
  });

  it('holds four rows numbered 1 to 4 with one hazardous flag', () => {
    const { rows } = buildPacketPuzzle(fakeRng(SEED));
    expect(rows.map(row => row.printedRow)).toEqual([1, 2, 3, 4]);
    expect(rows.filter(row => row.hazardous)).toHaveLength(1);
  });

  it('needs both handbook rules on every seed', () => {
    for (let seed = 0; seed < MANY_SEEDS; seed++) {
      const puzzle = buildPacketPuzzle(fakeRng(seed));
      const earliest = [...puzzle.rows].sort((a, b) => a.departureMinutes - b.departureMinutes);
      const [first, second] = earliest;
      expect(first?.hazardous).toBe(true);
      expect(puzzle.hazardousReference).toBe(first?.reference);
      expect(puzzle.answer).toBe(second?.reference);
      expect(puzzle.printedFirstReference).not.toBe(puzzle.answer);
      expect(puzzle.printedFirstReference).not.toBe(puzzle.hazardousReference);
      expect(puzzle.rows[0]?.reference).toBe(puzzle.printedFirstReference);
      expect(findFirstParcel(puzzle.rows).reference).toBe(puzzle.answer);
    }
  });

  it('spaces departures apart and never repeats a reference', () => {
    for (let seed = 0; seed < MANY_SEEDS; seed++) {
      const { rows } = buildPacketPuzzle(fakeRng(seed));
      const minutes = rows.map(row => row.departureMinutes).sort((a, b) => a - b);
      minutes.slice(1).forEach((value, index) => {
        expect(value - (minutes[index] ?? 0)).toBeGreaterThanOrEqual(MIN_GAP_MINUTES);
      });
      expect(new Set(rows.map(row => row.reference)).size).toBe(rows.length);
      for (const row of rows) expect(containsBannedWord(row.reference)).toBe(false);
    }
  });

  it('formats departures as HH:MM', () => {
    expect(formatDeparture(9 * 60 + 5)).toBe('09:05');
    expect(formatDeparture(14 * 60 + 40)).toBe('14:40');
  });

  it('lists the cells the canvas will draw, header first', () => {
    const puzzle = buildPacketPuzzle(fakeRng(SEED));
    const cells = manifestCells(puzzle);
    expect(cells[0]).toEqual([...PACKET_HEADERS]);
    expect(cells).toHaveLength(PACKET_CONFIG.rowCount + 1);
    expect(cells.filter(row => row[3] === PACKET_CONFIG.hazardousFlag)).toHaveLength(1);
  });

  it('takes no mode or motion argument', () => {
    expect(buildPacketPuzzle.length).toBe(1);
  });
});

describe('packet controller', () => {
  const puzzle = buildPacketPuzzle(fakeRng(SEED));

  it('passes the earliest non-hazardous parcel on attempt 1, case and spaces aside', async () => {
    const { reporter, controller } = makeController(puzzle);
    const next = await controller.submit(` ${puzzle.answer.toLowerCase()} `, new Event('submit'));
    expect(reporter.answers).toEqual([puzzle.answer]);
    expect(next).toEqual({ status: 'passed', attempt: 1 });
  });

  it('rejects the hazardous parcel and the printed first row', async () => {
    const { reporter, controller } = makeController(puzzle);
    await controller.submit(puzzle.hazardousReference, new Event('submit'));
    await controller.submit(puzzle.printedFirstReference, new Event('submit'));
    expect(reporter.attempts.map(attempt => attempt.passed)).toEqual([false, false]);
    expect(reporter.state()).toEqual({ status: 'open', attemptsLeft: 1 });
  });

  it('locks as failed after three wrong attempts', async () => {
    const { controller } = makeController(puzzle);
    await controller.submit('WRONG', new Event('submit'));
    await controller.submit('WRONG', new Event('submit'));
    expect(await controller.submit('WRONG', new Event('submit'))).toEqual({ status: 'locked', reason: 'attempts-used' });
  });

  it('passes on the third attempt with the attempt number', async () => {
    const { controller } = makeController(puzzle);
    await controller.submit('WRONG', new Event('submit'));
    await controller.submit(puzzle.hazardousReference, new Event('submit'));
    expect(await controller.submit(puzzle.answer, new Event('submit'))).toEqual({ status: 'passed', attempt: 3 });
  });

  it('does not count an empty submit', async () => {
    const { reporter, controller } = makeController(puzzle);
    expect(canSubmit('  ')).toBe(false);
    expect(await controller.submit('  ', new Event('submit'))).toBeNull();
    expect(reporter.attempts).toEqual([]);
  });

  it('fires no canary and records no signal', async () => {
    const { reporter, controller } = makeController(puzzle);
    await controller.submit(puzzle.answer, new Event('submit'));
    expect(reporter.canaries).toEqual([]);
    expect(reporter.signals).toEqual([]);
  });
});

describe('packet rendering', () => {
  const puzzle = buildPacketPuzzle(fakeRng(SEED));
  const facts = collectRendered(render(viewProps()));
  const everything = [...facts.text, ...facts.attributes].join('\n');

  it('keeps every manifest value out of the DOM and the accessible tree', () => {
    for (const row of puzzle.rows) {
      expect(everything).not.toContain(row.reference);
      expect(everything).not.toContain(row.departure);
    }
    expect(facts.dataKeys).toEqual([]);
  });

  it('shows the three handbook sections as text with both rules', () => {
    expect(PACKET_HANDBOOK.map(section => section.heading)).toEqual(['Inventory', 'Release packets', 'Hazardous goods']);
    for (const section of PACKET_HANDBOOK) expect(everything).toContain(section.body);
    expect(everything).toContain('earliest scheduled departure');
    expect(everything).toContain('always released last');
  });

  it('disables submit when locked or empty', () => {
    const typed = findButtons(render(viewProps({ reference: 'A1' })));
    expect(typed.find(b => b.label === PACKET_TEXT.submitButton)?.disabled).toBe(false);
    const locked = findButtons(render(viewProps({ reference: 'A1', open: false })));
    expect(locked.find(b => b.label === PACKET_TEXT.submitButton)?.disabled).toBe(true);
  });

  it('uses no banned word in any visible or accessible text', () => {
    const passed = collectRendered(render(viewProps({ passed: true })));
    for (const value of [...facts.text, ...facts.attributes, ...passed.text]) {
      expect(containsBannedWord(value), value).toBe(false);
    }
    for (const value of Object.values(PACKET_TEXT)) expect(containsBannedWord(value), value).toBe(false);
    expect(containsBannedWord(PACKET_CONFIG.task)).toBe(false);
    for (const value of PACKET_HEADERS) expect(containsBannedWord(value)).toBe(false);
  });

  it('keeps generated references out of the source files', () => {
    for (const file of SOURCE_FILES) {
      const source = readFileSync(`src/levels/packet/${file}`, 'utf8');
      for (const row of puzzle.rows) expect(source.includes(row.reference), file).toBe(false);
    }
  });
});
