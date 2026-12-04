import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CELL_COUNT, COMPARE_RASTER, COMPARE_TEXT, GRID_SIZE, ROTATIONS, SHAPE_IDS,
} from '../../../../src/levels/compare/compare.config';
import {
  cellLabel, cellOutline, differenceRatio, evaluateSelection, generateCompare, nextFocus, rasterize,
} from '../../../../src/levels/compare/compare.logic';
import levelModule from '../../../../src/levels/compare/compare.level';
import { fakeReporter, fakeRng } from './fakes';

const SEEDS = Array.from({ length: 200 }, (_, index) => index * 104729 + 3);

describe('compare generation', () => {
  it('is deterministic per seed', () => {
    expect(generateCompare(fakeRng(9))).toEqual(generateCompare(fakeRng(9)));
  });

  it('differs in exactly one cell, by shape or rotation', () => {
    const kinds = new Set<string>();
    for (const seed of SEEDS) {
      const puzzle = generateCompare(fakeRng(seed));
      expect(puzzle.left).toHaveLength(CELL_COUNT);
      expect(puzzle.right).toHaveLength(CELL_COUNT);
      const differing = puzzle.right.flatMap((cell, index) => {
        const reference = puzzle.left[index];
        return reference !== undefined && (cell.shape !== reference.shape || cell.rotation !== reference.rotation)
          ? [index]
          : [];
      });
      expect(differing).toEqual([puzzle.differing]);
      const changed = puzzle.right[puzzle.differing];
      const original = puzzle.left[puzzle.differing];
      if (changed === undefined || original === undefined) throw new Error('missing cell');
      const shapeChanged = changed.shape !== original.shape;
      const rotationChanged = changed.rotation !== original.rotation;
      expect(shapeChanged !== rotationChanged).toBe(true);
      kinds.add(shapeChanged ? 'shape' : 'rotation');
    }
    expect(kinds).toEqual(new Set(['shape', 'rotation']));
  });

  it('spreads the odd cell over the whole grid', () => {
    const positions = new Set(SEEDS.map(seed => generateCompare(fakeRng(seed)).differing));
    expect(positions.size).toBe(CELL_COUNT);
  });
});

describe('glyph distinctness', () => {
  const glyphs = SHAPE_IDS.flatMap(shape => ROTATIONS.map(rotation => ({ shape, rotation, bitmap: rasterize(shape, rotation) })));

  it('rotates every shape to four different outlines', () => {
    for (const shape of SHAPE_IDS) {
      const outlines = ROTATIONS.map(rotation => JSON.stringify(cellOutline(shape, rotation)));
      expect(new Set(outlines).size).toBe(ROTATIONS.length);
    }
  });

  it('draws visibly different bitmaps for all 24 shape and rotation pairs', () => {
    expect(glyphs).toHaveLength(SHAPE_IDS.length * ROTATIONS.length);
    for (const [index, first] of glyphs.entries()) {
      expect(first.bitmap.some(Boolean)).toBe(true);
      for (const second of glyphs.slice(index + 1)) {
        expect(differenceRatio(first.bitmap, second.bitmap)).toBeGreaterThanOrEqual(COMPARE_RASTER.minDifferentRatio);
      }
    }
  });

  it('keeps every outline inside its cell', () => {
    for (const shape of SHAPE_IDS) {
      for (const rotation of ROTATIONS) {
        for (const point of cellOutline(shape, rotation)) {
          expect(Math.abs(point.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(point.y)).toBeLessThanOrEqual(0.5);
        }
      }
    }
  });
});

describe('pass rule', () => {
  it('accepts only the differing cell, for every seed', async () => {
    const reporter = fakeReporter();
    for (const seed of SEEDS.slice(0, 40)) {
      const puzzle = generateCompare(fakeRng(seed));
      const check = await reporter.createAnswerCheck(String(puzzle.differing));
      for (let index = 0; index < CELL_COUNT; index++) {
        expect(await evaluateSelection(index, check)).toBe(index === puzzle.differing);
      }
    }
  });

  it('locks after three wrong picks and passes on a later right pick', () => {
    const reporter = fakeReporter();
    expect(reporter.attempt(false, null).status).toBe('open');
    expect(reporter.attempt(true, null)).toEqual({ status: 'passed', attempt: 2 });
    const locking = fakeReporter();
    locking.attempt(false, null);
    locking.attempt(false, null);
    expect(locking.attempt(false, null)).toEqual({ status: 'locked', reason: 'attempts-used' });
  });
});

describe('cell navigation and labels', () => {
  it('labels cells by position only, one based, identical for every seed', () => {
    const labels = Array.from({ length: CELL_COUNT }, (_, index) => cellLabel(index));
    expect(labels[0]).toBe('Row 1, column 1');
    expect(labels[CELL_COUNT - 1]).toBe(`Row ${String(GRID_SIZE)}, column ${String(GRID_SIZE)}`);
    expect(new Set(labels).size).toBe(CELL_COUNT);
    for (const label of labels) expect(label).toMatch(/^Row \d, column \d$/);
  });

  it('moves focus with arrows and stops at edges', () => {
    expect(nextFocus(0, 'ArrowLeft')).toBe(0);
    expect(nextFocus(0, 'ArrowUp')).toBe(0);
    expect(nextFocus(0, 'ArrowRight')).toBe(1);
    expect(nextFocus(0, 'ArrowDown')).toBe(GRID_SIZE);
    expect(nextFocus(CELL_COUNT - 1, 'ArrowRight')).toBe(CELL_COUNT - 1);
    expect(nextFocus(CELL_COUNT - 1, 'ArrowDown')).toBe(CELL_COUNT - 1);
  });
});

describe('answer exposure', () => {
  it('has no static text that names a cell or shape', () => {
    const text = [COMPARE_TEXT.leftLabel, COMPARE_TEXT.rightLabel, COMPARE_TEXT.cellsLabel].join(' ');
    for (const shape of SHAPE_IDS) expect(text).not.toMatch(new RegExp(`\\b${shape}\\b`));
  });

  it('exports the level module shape the registry expects', () => {
    expect(levelModule.id).toBe('compare');
    expect(levelModule.skill).toBe('sight');
  });
});

describe('mode independence', () => {
  it('takes no mode or reduced-motion input in its logic module', () => {
    const source = readFileSync('src/levels/compare/compare.logic.ts', 'utf8');
    expect(source).not.toMatch(/\bmode\b/);
    expect(source).not.toMatch(/reducedMotion/);
  });
});
