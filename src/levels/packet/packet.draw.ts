import { PACKET_CANVAS } from './packet.config';
import { canvasHeight, manifestCells } from './packet.logic';
import type { PacketPuzzle } from './packet.types';

function token(canvas: HTMLCanvasElement, name: string, fallback: string): string {
  const value = getComputedStyle(canvas).getPropertyValue(name).trim();
  return value.length > 0 ? value : fallback;
}

/** Waits for both families so the first draw never uses a fallback face. */
export async function loadManifestFonts(): Promise<void> {
  await Promise.all(PACKET_CANVAS.fontLoads.map(spec => document.fonts.load(spec)));
}

/** Paints the manifest with the current theme's tokens. Called only inside effects. */
export function drawManifest(canvas: HTMLCanvasElement, puzzle: PacketPuzzle): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  const ink = token(canvas, PACKET_CANVAS.inkToken, PACKET_CANVAS.fallbackInk);
  const inkSecond = token(canvas, PACKET_CANVAS.inkSecondToken, PACKET_CANVAS.fallbackInk2);
  const face = token(canvas, PACKET_CANVAS.faceToken, PACKET_CANVAS.fallbackFace);
  const rule = token(canvas, PACKET_CANVAS.ruleToken, PACKET_CANVAS.fallbackRule);
  context.setTransform(PACKET_CANVAS.pixelRatio, 0, 0, PACKET_CANVAS.pixelRatio, 0, 0);
  context.fillStyle = face;
  context.fillRect(0, 0, PACKET_CANVAS.width, canvasHeight());
  context.textBaseline = 'alphabetic';
  manifestCells(puzzle).forEach((cells, rowIndex) => {
    const top = PACKET_CANVAS.rowHeight * rowIndex;
    const header = rowIndex === 0;
    context.font = header ? PACKET_CANVAS.headerFont : PACKET_CANVAS.font;
    context.fillStyle = header ? inkSecond : ink;
    cells.forEach((cell, column) => {
      const x = PACKET_CANVAS.columnX[column];
      if (x !== undefined) context.fillText(cell, x, top + (header ? PACKET_CANVAS.headerBaseline : PACKET_CANVAS.rowBaselineOffset));
    });
    context.fillStyle = rule;
    context.fillRect(0, top + PACKET_CANVAS.rowHeight - PACKET_CANVAS.ruleWidth, PACKET_CANVAS.width, PACKET_CANVAS.ruleWidth);
  });
}
