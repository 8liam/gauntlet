import {
  CELL_COUNT, COMPARE_RASTER, COMPARE_TEXT, DIFFERENCE_KINDS, GRID_SIZE, QUARTER_TURN_RAD, ROTATIONS, SHAPE_IDS,
  SHAPE_POINTS,
} from './compare.config';
import type { SeededRng } from '../../lib/level-registry/level-registry.types';
import type { Cell, ComparePuzzle, DifferenceKind, FocusKey, Point, Rotation, SelectionEvaluator, ShapeId } from './compare.types';

function randomCell(rng: SeededRng): Cell {
  return { shape: rng.pick(SHAPE_IDS), rotation: rng.pick(ROTATIONS) };
}

function changeCell(rng: SeededRng, cell: Cell, kind: DifferenceKind): Cell {
  if (kind === 'shape') {
    return { shape: rng.pick(SHAPE_IDS.filter(shape => shape !== cell.shape)), rotation: cell.rotation };
  }
  return { shape: cell.shape, rotation: rng.pick(ROTATIONS.filter(rotation => rotation !== cell.rotation)) };
}

/** Two grids that match in every cell but one. The odd cell differs by shape or by rotation, never by colour. */
export function generateCompare(rng: SeededRng): ComparePuzzle {
  const left = Array.from({ length: CELL_COUNT }, () => randomCell(rng));
  const differing = rng.int(0, CELL_COUNT - 1);
  const kind = rng.pick(DIFFERENCE_KINDS);
  const right = left.map((cell, index) => (index === differing ? changeCell(rng, cell, kind) : cell));
  return { left, right, differing };
}

export function rotatePoint(point: Point, rotation: Rotation): Point {
  const angle = rotation * QUARTER_TURN_RAD;
  const cos = Math.round(Math.cos(angle));
  const sin = Math.round(Math.sin(angle));
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

export function cellOutline(shape: ShapeId, rotation: Rotation): readonly Point[] {
  return SHAPE_POINTS[shape].map(point => rotatePoint(point, rotation));
}

function insidePolygon(point: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const a = polygon[index];
    const b = polygon[previous];
    if (a === undefined || b === undefined) continue;
    const crosses = a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** Coarse bitmap of one glyph, used to prove that every shape and rotation looks different. */
export function rasterize(shape: ShapeId, rotation: Rotation): boolean[] {
  const outline = cellOutline(shape, rotation);
  const size = COMPARE_RASTER.resolution;
  const pixels: boolean[] = [];
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      pixels.push(insidePolygon({ x: (column + 0.5) / size - 0.5, y: (row + 0.5) / size - 0.5 }, outline));
    }
  }
  return pixels;
}

export function differenceRatio(a: readonly boolean[], b: readonly boolean[]): number {
  const differing = a.filter((pixel, index) => pixel !== b[index]).length;
  return differing / a.length;
}

export function cellLabel(index: number): string {
  const row = Math.floor(index / GRID_SIZE) + 1;
  const column = (index % GRID_SIZE) + 1;
  return `${COMPARE_TEXT.row} ${String(row)}, ${COMPARE_TEXT.column} ${String(column)}`;
}

/** Arrow keys stop at the grid edge. */
export function nextFocus(index: number, key: FocusKey): number {
  const row = Math.floor(index / GRID_SIZE);
  const column = index % GRID_SIZE;
  switch (key) {
    case 'ArrowUp':
      return row > 0 ? index - GRID_SIZE : index;
    case 'ArrowDown':
      return row < GRID_SIZE - 1 ? index + GRID_SIZE : index;
    case 'ArrowLeft':
      return column > 0 ? index - 1 : index;
    case 'ArrowRight':
      return column < GRID_SIZE - 1 ? index + 1 : index;
  }
}

export function isFocusKey(key: string): key is FocusKey {
  return key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';
}

export const evaluateSelection: SelectionEvaluator = (index, check) => check.matches(String(index));
