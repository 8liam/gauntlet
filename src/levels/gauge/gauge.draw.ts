import { GAUGE_CANVAS, GAUGE_NEEDLES, GAUGE_PALETTE } from './gauge.config';
import { polarPoint, scaleMarks, valueToAngle } from './gauge.logic';
import type { GaugePuzzle, NeedleKind, Point } from './gauge.types';

const HALF = 2;
const FULL_CIRCLE = Math.PI * 2;

function drawNeedle(
  context: CanvasRenderingContext2D, center: Point, radius: number, kind: NeedleKind, value: number,
): void {
  const spec = GAUGE_NEEDLES[kind];
  const angle = valueToAngle(value);
  const tip = polarPoint(center, radius * spec.lengthRatio, angle);
  const tail = polarPoint(center, -radius * spec.tailRatio, angle);
  context.strokeStyle = GAUGE_PALETTE.ink;
  context.lineWidth = spec.width;
  context.lineCap = 'butt';
  context.beginPath();
  context.moveTo(tail.x, tail.y);
  context.lineTo(tip.x, tip.y);
  context.stroke();
}

/** Draws the whole dial. The needle values exist only as pixels from here on. */
export function drawGauge(canvas: HTMLCanvasElement, puzzle: GaugePuzzle, pixelRatio: number): void {
  const context = canvas.getContext('2d');
  if (context === null) return;
  const size = GAUGE_CANVAS.size;
  const ratio = Math.min(pixelRatio, GAUGE_CANVAS.maxPixelRatio);
  canvas.width = size * ratio;
  canvas.height = size * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const center: Point = { x: size / HALF, y: size / HALF };
  const radius = (size / HALF) * GAUGE_CANVAS.radiusRatio;

  context.fillStyle = GAUGE_PALETTE.face;
  context.fillRect(0, 0, size, size);
  context.beginPath();
  context.arc(center.x, center.y, radius, 0, FULL_CIRCLE);
  context.strokeStyle = GAUGE_PALETTE.rim;
  context.lineWidth = GAUGE_CANVAS.rimWidth;
  context.stroke();

  context.fillStyle = GAUGE_PALETTE.ink;
  context.font = GAUGE_CANVAS.labelFont;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const mark of scaleMarks()) {
    const angle = valueToAngle(mark.value);
    const length = mark.major ? GAUGE_CANVAS.tickLengthMajor : GAUGE_CANVAS.tickLengthMinor;
    const outer = polarPoint(center, radius, angle);
    const inner = polarPoint(center, radius - length, angle);
    context.strokeStyle = GAUGE_PALETTE.ink;
    context.lineWidth = mark.major ? GAUGE_CANVAS.tickWidthMajor : GAUGE_CANVAS.tickWidthMinor;
    context.beginPath();
    context.moveTo(outer.x, outer.y);
    context.lineTo(inner.x, inner.y);
    context.stroke();
    if (mark.labelled) {
      const at = polarPoint(center, radius * GAUGE_CANVAS.labelRadiusRatio, angle);
      context.fillText(String(mark.value), at.x, at.y);
    }
  }

  drawNeedle(context, center, radius, 'peak', puzzle.peak);
  drawNeedle(context, center, radius, 'main', puzzle.value);
  context.beginPath();
  context.arc(center.x, center.y, GAUGE_CANVAS.hubRadius, 0, FULL_CIRCLE);
  context.fillStyle = GAUGE_PALETTE.ink;
  context.fill();
}

export function fontsReady(): Promise<unknown> {
  if (typeof document === 'undefined' || !('fonts' in document)) return Promise.resolve();
  return Promise.all(GAUGE_CANVAS.fontFamilies.map(font => document.fonts.load(font))).catch(() => undefined);
}

