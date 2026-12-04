import type { DifferenceKind, Point, Rotation } from './compare.types';

export const GRID_SIZE = 4;
export const CELL_COUNT = GRID_SIZE * GRID_SIZE;
export const ROTATIONS = [0, 1, 2, 3] as const satisfies readonly Rotation[];
export const DIFFERENCE_KINDS = ['shape', 'rotation'] as const satisfies readonly DifferenceKind[];
export const QUARTER_TURN_RAD = Math.PI / 2;

export const SHAPE_IDS = ['ell', 'tee', 'arrow', 'flag', 'half-disc', 'wedge'] as const;

const HALF_DISC_STEPS = 16;
const HALF_DISC_RADIUS = 0.4;
const HALF_DISC_BASELINE = 0.2;

function halfDiscPoints(): Point[] {
  const arc = Array.from({ length: HALF_DISC_STEPS + 1 }, (_, step) => {
    const angle = Math.PI + (Math.PI * step) / HALF_DISC_STEPS;
    return { x: HALF_DISC_RADIUS * Math.cos(angle), y: HALF_DISC_BASELINE + HALF_DISC_RADIUS * Math.sin(angle) };
  });
  return arc;
}

/** Outlines in cell units, centred on 0,0 inside -0.5..0.5. None has a rotational symmetry. */
export const SHAPE_POINTS: Record<(typeof SHAPE_IDS)[number], readonly Point[]> = {
  ell: [
    { x: -0.3, y: -0.4 }, { x: -0.1, y: -0.4 }, { x: -0.1, y: 0.2 },
    { x: 0.3, y: 0.2 }, { x: 0.3, y: 0.4 }, { x: -0.3, y: 0.4 },
  ],
  tee: [
    { x: -0.4, y: -0.4 }, { x: 0.4, y: -0.4 }, { x: 0.4, y: -0.2 }, { x: 0.1, y: -0.2 },
    { x: 0.1, y: 0.4 }, { x: -0.1, y: 0.4 }, { x: -0.1, y: -0.2 }, { x: -0.4, y: -0.2 },
  ],
  arrow: [
    { x: 0, y: -0.42 }, { x: 0.3, y: -0.05 }, { x: 0.12, y: -0.05 }, { x: 0.12, y: 0.4 },
    { x: -0.12, y: 0.4 }, { x: -0.12, y: -0.05 }, { x: -0.3, y: -0.05 },
  ],
  flag: [
    { x: -0.25, y: -0.4 }, { x: 0.35, y: -0.15 }, { x: -0.1, y: 0.05 },
    { x: -0.1, y: 0.4 }, { x: -0.25, y: 0.4 },
  ],
  'half-disc': halfDiscPoints(),
  wedge: [{ x: -0.35, y: -0.35 }, { x: -0.35, y: 0.35 }, { x: 0.35, y: 0.35 }],
};

export const COMPARE_PALETTE = {
  face: '#F5F4EF',
  ink: '#15171A',
  hairline: '#D8D5CC',
} as const;

export const COMPARE_CANVAS = {
  cellPixels: 80,
  hairlineWidth: 1,
  maxPixelRatio: 2,
} as const;

export const COMPARE_RASTER = { resolution: 40, minDifferentRatio: 0.04 } as const;

export const COMPARE_TEXT = {
  task: 'The two panels should match. Select the one cell in the right panel that differs from the left.',
  leftLabel: 'Left panel. A 4 by 4 grid of shapes, drawn on a canvas.',
  rightLabel: 'Right panel. A 4 by 4 grid of shapes, drawn on a canvas.',
  cellsLabel: 'Right panel cells',
  row: 'Row',
  column: 'column',
  attemptsLeft: 'Attempts left',
  checking: 'Checking',
  preparing: 'Preparing',
  passed: 'Pass',
  locked: 'No attempts left',
  keyboardHint: 'Tab or the arrow keys move between cells. Enter selects the focused cell.',
  sightNotice: 'This level needs sight. It cannot be done with a screen reader.',
} as const;
