import { CELL_COUNT, COMPARE_CANVAS, COMPARE_PALETTE, GRID_SIZE } from './compare.config';
import { cellOutline } from './compare.logic';
import type { Cell } from './compare.types';

const HALF = 0.5;

export function canvasSize(): number {
  return GRID_SIZE * COMPARE_CANVAS.cellPixels;
}

export function drawPanel(canvas: HTMLCanvasElement, cells: readonly Cell[], pixelRatio: number): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  const size = canvasSize();
  const ratio = Math.min(pixelRatio, COMPARE_CANVAS.maxPixelRatio);
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = COMPARE_PALETTE.face;
  context.fillRect(0, 0, size, size);
  context.strokeStyle = COMPARE_PALETTE.hairline;
  context.lineWidth = COMPARE_CANVAS.hairlineWidth;
  for (let line = 0; line <= GRID_SIZE; line++) {
    const offset = line * COMPARE_CANVAS.cellPixels;
    context.beginPath();
    context.moveTo(offset, 0);
    context.lineTo(offset, size);
    context.moveTo(0, offset);
    context.lineTo(size, offset);
    context.stroke();
  }
  context.fillStyle = COMPARE_PALETTE.ink;
  for (let index = 0; index < CELL_COUNT; index++) {
    const cell = cells[index];
    if (cell === undefined) continue;
    const centerX = ((index % GRID_SIZE) + HALF) * COMPARE_CANVAS.cellPixels;
    const centerY = (Math.floor(index / GRID_SIZE) + HALF) * COMPARE_CANVAS.cellPixels;
    context.beginPath();
    cellOutline(cell.shape, cell.rotation).forEach((point, step) => {
      const x = centerX + point.x * COMPARE_CANVAS.cellPixels;
      const y = centerY + point.y * COMPARE_CANVAS.cellPixels;
      if (step === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();
    context.fill();
  }
}
