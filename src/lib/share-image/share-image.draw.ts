import { SKILL_IDS } from '../course/course.config';
import { SKILL_LABELS } from '../course/course.copy.config';
import { getCourse } from '../course/course';
import type { RunSummary, ScoreReport } from '../scoring/scoring.types';
import { radarAxes, ringPoints } from '../../utils/radar-geometry/radar-geometry';
import type { RadarPoint } from '../../utils/radar-geometry/radar-geometry.types';
import { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_WIDTH } from './share-image.config';
import { SHARE_COPY } from './share-image.copy.config';
import type { ShareCanvasContext, ShareImageEnvironment, TextStyle } from './share-image.internal.types';
import {
  SHARE_FONT_STACKS, SHARE_FULL_TURN, SHARE_HALF, SHARE_LAYOUT, SHARE_LINE_JOIN, SHARE_QUARTER_TURN,
  SHARE_RADAR_FRAME, SHARE_RADAR_LABELS, SHARE_RADAR_RINGS, SHARE_TEXT_BASELINE,
} from './share-image.layout.config';
import { SHARE_ALPHA, SHARE_PALETTE } from './share-image.palette.config';

const L = SHARE_LAYOUT;
const { tokens } = SHARE_COPY;

export const fontFor = (style: TextStyle): string =>
  `${style.weight} ${style.size}px ${SHARE_FONT_STACKS[style.family]}`;

function setText(ctx: ShareCanvasContext, style: TextStyle, color: string, align: CanvasTextAlign): void {
  ctx.font = fontFor(style);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = SHARE_TEXT_BASELINE;
}

/** Shortens text with a trailing "..." until it fits. Uses the font currently set on the context. */
export function fitText(ctx: ShareCanvasContext, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let end = text.length;
  while (end > 0 && ctx.measureText(`${text.slice(0, end).trimEnd()}${SHARE_COPY.truncation}`).width > maxWidth) {
    end -= 1;
  }
  return `${text.slice(0, end).trimEnd()}${SHARE_COPY.truncation}`;
}

function polygonPath(ctx: ShareCanvasContext, points: readonly RadarPoint[]): void {
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
}

function pillPath(ctx: ShareCanvasContext, x: number, y: number, width: number, height: number): void {
  const radius = height / SHARE_HALF;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.arc(x + width - radius, y + radius, radius, -SHARE_QUARTER_TURN, SHARE_QUARTER_TURN);
  ctx.lineTo(x + radius, y + height);
  ctx.arc(x + radius, y + radius, radius, SHARE_QUARTER_TURN, SHARE_QUARTER_TURN * 3);
  ctx.closePath();
}

function hline(ctx: ShareCanvasContext, x1: number, x2: number, y: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = L.hairline;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
}

function drawGrid(ctx: ShareCanvasContext): void {
  ctx.save();
  ctx.strokeStyle = SHARE_PALETTE.grid;
  ctx.lineWidth = L.hairline;
  const columns = Math.floor(L.divider / L.gridPitch);
  const rows = Math.floor(L.stripTop / L.gridPitch);
  for (let index = 1; index < columns; index += 1) {
    ctx.globalAlpha = index % L.gridMajorEvery === 0 ? SHARE_ALPHA.gridMajor : SHARE_ALPHA.gridMinor;
    ctx.beginPath();
    ctx.moveTo(index * L.gridPitch, 0);
    ctx.lineTo(index * L.gridPitch, L.stripTop);
    ctx.stroke();
  }
  for (let index = 1; index < rows; index += 1) {
    ctx.globalAlpha = index % L.gridMajorEvery === 0 ? SHARE_ALPHA.gridMajor : SHARE_ALPHA.gridMinor;
    ctx.beginPath();
    ctx.moveTo(0, index * L.gridPitch);
    ctx.lineTo(L.divider, index * L.gridPitch);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRadar(ctx: ShareCanvasContext, score: ScoreReport): void {
  const frame = SHARE_RADAR_FRAME;
  const axes = radarAxes(frame, SKILL_IDS.map(skill => score.skills[skill]), SHARE_RADAR_LABELS);
  ctx.lineWidth = L.hairline;
  SHARE_RADAR_RINGS.forEach((fraction, index) => {
    ctx.strokeStyle = index === SHARE_RADAR_RINGS.length - 1 ? SHARE_PALETTE.controlEdge : SHARE_PALETTE.rule;
    polygonPath(ctx, ringPoints(frame, SKILL_IDS.length, fraction));
    ctx.stroke();
  });
  ctx.strokeStyle = SHARE_PALETTE.rule;
  axes.forEach(axis => {
    ctx.beginPath();
    ctx.moveTo(frame.cx, frame.cy);
    ctx.lineTo(axis.end.x, axis.end.y);
    ctx.stroke();
  });

  const vertices = axes.map(axis => axis.vertex);
  ctx.save();
  ctx.globalAlpha = SHARE_ALPHA.area;
  ctx.fillStyle = SHARE_PALETTE.ink;
  polygonPath(ctx, vertices);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = SHARE_PALETTE.ink;
  ctx.lineWidth = L.radarStroke;
  ctx.lineJoin = SHARE_LINE_JOIN;
  polygonPath(ctx, vertices);
  ctx.stroke();
  ctx.lineWidth = L.vertexStroke;
  ctx.fillStyle = SHARE_PALETTE.paper;
  vertices.forEach(point => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, L.vertexRadius, 0, SHARE_FULL_TURN);
    ctx.fill();
    ctx.stroke();
  });

  axes.forEach((axis, index) => {
    const skill = SKILL_IDS[index];
    if (skill === undefined) return;
    const { label } = axis;
    setText(
      ctx, { family: 'ui', weight: L.radarAxisNameWeight, size: SHARE_RADAR_LABELS.nameSize }, SHARE_PALETTE.ink2,
      label.anchor === 'middle' ? 'center' : label.anchor === 'start' ? 'left' : 'right',
    );
    ctx.fillText(SKILL_LABELS[skill], label.x, label.nameY);
    setText(
      ctx, { family: 'mono', weight: L.radarScoreWeight, size: SHARE_RADAR_LABELS.scoreSize }, SHARE_PALETTE.ink,
      label.anchor === 'middle' ? 'center' : label.anchor === 'start' ? 'left' : 'right',
    );
    ctx.fillText(String(score.skills[skill]), label.x, label.scoreY);
  });
}

/** Outline chip whose right edge sits at `right`. Returns the chip's left edge. */
function outlineChip(ctx: ShareCanvasContext, text: string, right: number, top: number): number {
  const { chip } = L;
  setText(ctx, { family: 'ui', weight: chip.weight, size: chip.size }, SHARE_PALETTE.ink2, 'left');
  const width = ctx.measureText(text).width + chip.padX * SHARE_HALF;
  const left = right - width;
  ctx.strokeStyle = SHARE_PALETTE.controlEdge;
  ctx.lineWidth = L.hairline;
  pillPath(ctx, left, top, width, chip.height);
  ctx.stroke();
  ctx.fillText(text, left + chip.padX, top + chip.height / SHARE_HALF + chip.size * chip.middleRatio);
  return left;
}

function canaryChip(ctx: ShareCanvasContext, text: string, right: number, top: number): void {
  const { chip } = L;
  setText(ctx, { family: 'mono', weight: chip.weight, size: chip.size }, SHARE_PALETTE.onCanary, 'left');
  const width = ctx.measureText(text).width + chip.padX * SHARE_HALF;
  const left = right - width;
  ctx.save();
  pillPath(ctx, left, top, width, chip.height);
  ctx.fillStyle = SHARE_PALETTE.canary;
  ctx.fill();
  ctx.clip();
  ctx.globalAlpha = SHARE_ALPHA.hatch;
  ctx.strokeStyle = SHARE_PALETTE.ink;
  ctx.lineWidth = L.hairline;
  for (let x = left - chip.height; x < right; x += L.hatchSpacing) {
    ctx.beginPath();
    ctx.moveTo(x, top + chip.height);
    ctx.lineTo(x + chip.height, top);
    ctx.stroke();
  }
  ctx.restore();
  setText(ctx, { family: 'mono', weight: chip.weight, size: chip.size }, SHARE_PALETTE.onCanary, 'left');
  ctx.fillText(text, left + chip.padX, top + chip.height / SHARE_HALF + chip.size * chip.middleRatio);
}

/** Top of a chip whose middle lines up with the middle of lowercase text at this baseline and size. */
function chipTopFor(baseline: number, size: number): number {
  return baseline - size * L.chip.middleRatio - L.chip.height / SHARE_HALF;
}

function canaryText(count: number): string {
  if (count === 0) return SHARE_COPY.canaryNone;
  return count === 1 ? SHARE_COPY.canaryOne : SHARE_COPY.canaryMany.replace(tokens.count, String(count));
}

function drawColumn(ctx: ShareCanvasContext, summary: RunSummary, score: ScoreReport): void {
  const { left, right } = L.column;
  const width = right - left;
  setText(ctx, { family: 'ui', weight: L.wordmark.weight, size: L.wordmark.size }, SHARE_PALETTE.ink, 'left');
  ctx.fillText(SHARE_COPY.wordmark, left, L.wordmark.baseline);
  outlineChip(ctx, SHARE_COPY.modes[summary.mode], right, chipTopFor(L.wordmark.baseline, L.wordmark.size));

  let y = L.wordmark.baseline;
  if (summary.label !== '') {
    y += L.label.gap + L.label.size;
    setText(ctx, { family: 'ui', weight: L.label.weight, size: L.label.size }, SHARE_PALETTE.ink, 'left');
    ctx.fillText(fitText(ctx, summary.label, width), left, y);
  }
  y += L.meta.gap;
  const course = getCourse(summary.course);
  const courseText = course.retired ? `${summary.course} ${SHARE_COPY.retired}` : summary.course;
  setText(ctx, { family: 'mono', weight: L.meta.weight, size: L.meta.size }, SHARE_PALETTE.ink3, 'left');
  ctx.fillText(fitText(ctx, `${courseText}${SHARE_COPY.metaSeparator}${summary.date}`, width), left, y);

  const { skills } = L;
  hline(ctx, left, right, skills.top, SHARE_PALETTE.controlEdge);
  SKILL_IDS.forEach((skill, index) => {
    const rowTop = skills.top + index * skills.rowHeight;
    const baseline = rowTop + skills.baselineOffset;
    setText(ctx, { family: 'ui', weight: skills.nameWeight, size: skills.nameSize }, SHARE_PALETTE.ink, 'left');
    ctx.fillText(SKILL_LABELS[skill], left, baseline);
    setText(ctx, { family: 'mono', weight: skills.scoreWeight, size: skills.scoreSize }, SHARE_PALETTE.ink, 'right');
    ctx.fillText(String(score.skills[skill]), right, baseline);
    hline(ctx, left, right, rowTop + skills.rowHeight, SHARE_PALETTE.rule);
  });

  y = skills.top + SKILL_IDS.length * skills.rowHeight + L.passed.gap;
  setText(ctx, { family: 'mono', weight: L.passed.weight, size: L.passed.size }, SHARE_PALETTE.ink, 'left');
  ctx.fillText(
    SHARE_COPY.passed.replace(tokens.passed, String(score.passed)).replace(tokens.total, String(score.total)), left, y,
  );
  const chipTop = chipTopFor(y, L.passed.size);
  const count = score.canaries.length;
  if (count === 0) outlineChip(ctx, canaryText(count), right, chipTop);
  else canaryChip(ctx, canaryText(count), right, chipTop);

  y += L.scripted.gap;
  const template = score.scripted.flagged ? SHARE_COPY.scriptedYes : SHARE_COPY.scriptedNo;
  setText(ctx, { family: 'ui', weight: L.scripted.weight, size: L.scripted.size }, SHARE_PALETTE.ink2, 'left');
  ctx.fillText(
    fitText(
      ctx,
      template.replace(tokens.untrusted, String(score.scripted.untrusted)).replace(tokens.actions, String(score.scripted.actions)),
      width,
    ),
    left, y,
  );
}

function drawStrip(ctx: ShareCanvasContext, host: string): void {
  hline(ctx, 0, SHARE_IMAGE_WIDTH, L.stripTop, SHARE_PALETTE.rule);
  setText(ctx, { family: 'ui', weight: L.footer.weight, size: L.footer.size }, SHARE_PALETTE.ink2, 'left');
  ctx.fillText(SHARE_COPY.footer, L.margin, L.stripBaseline);
  if (host === '') return;
  setText(ctx, { family: 'mono', weight: L.footer.hostWeight, size: L.footer.hostSize }, SHARE_PALETTE.ink3, 'right');
  ctx.fillText(host, SHARE_IMAGE_WIDTH - L.margin, L.stripBaseline);
}

/** Paints the whole card. Pure apart from the context it draws on, so the same input draws the same calls. */
export function drawShareImage(
  ctx: ShareCanvasContext, summary: RunSummary, score: ScoreReport, environment: ShareImageEnvironment,
): void {
  ctx.globalAlpha = SHARE_ALPHA.opaque;
  ctx.fillStyle = SHARE_PALETTE.paper;
  ctx.fillRect(0, 0, SHARE_IMAGE_WIDTH, SHARE_IMAGE_HEIGHT);
  drawGrid(ctx);
  ctx.strokeStyle = SHARE_PALETTE.rule;
  ctx.lineWidth = L.hairline;
  ctx.beginPath();
  ctx.moveTo(L.divider, 0);
  ctx.lineTo(L.divider, L.stripTop);
  ctx.stroke();
  drawRadar(ctx, score);
  drawColumn(ctx, summary, score);
  drawStrip(ctx, environment.host);
}
