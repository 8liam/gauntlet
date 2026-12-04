import { SKILL_SCORE_MAX } from '../course/course.config';
import type { RadarFrame, RadarLabelMetrics } from '../../utils/radar-geometry/radar-geometry.types';

/** Every position on the 1200 by 630 card, in canvas pixels. */
export const SHARE_LAYOUT = {
  gridPitch: 8,
  gridMajorEvery: 5,
  hairline: 1,
  radarStroke: 2.5,
  vertexRadius: 5,
  vertexStroke: 2.5,
  stripTop: 574,
  stripBaseline: 608,
  divider: 630,
  margin: 48,
  column: { left: 678, right: 1152 },
  wordmark: { baseline: 98, size: 44, weight: 600 },
  /** middleRatio: distance from the baseline to the middle of lowercase letters, as a share of font size. */
  chip: { height: 30, padX: 14, size: 15, weight: 500, middleRatio: 0.35 },
  label: { gap: 10, size: 22, weight: 400 },
  meta: { gap: 30, size: 16, weight: 400 },
  skills: { top: 196, rowHeight: 48, nameSize: 21, nameWeight: 500, scoreSize: 28, scoreWeight: 600, baselineOffset: 33 },
  passed: { gap: 44, size: 20, weight: 600 },
  scripted: { gap: 38, size: 16, weight: 400 },
  footer: { size: 16, weight: 400, hostSize: 15, hostWeight: 400 },
  radarAxisNameWeight: 500,
  radarScoreWeight: 600,
  hatchSpacing: 6,
  /** Fonts that miss this deadline fall back to system faces rather than hold the image. */
  fontTimeoutMs: 1500,
} as const;

export const SHARE_RADAR_FRAME = { cx: 315, cy: 290, radius: 168, max: SKILL_SCORE_MAX } as const satisfies RadarFrame;

export const SHARE_RADAR_LABELS = {
  gap: 24,
  nameSize: 18,
  scoreSize: 30,
  lineGap: 6,
  topFraction: -0.8,
  bottomFraction: 0.5,
} as const satisfies RadarLabelMetrics;

export const SHARE_RADAR_RINGS = [0.25, 0.5, 0.75, 1] as const;

export const SHARE_FONT_STACKS = {
  ui: '"Instrument Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: '"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace',
} as const;

/** One probe per face the card draws with, passed to document.fonts.load before drawing. */
export const SHARE_FONT_PROBES = [
  '400 16px "Instrument Sans"',
  '600 16px "Instrument Sans"',
  '400 16px "IBM Plex Mono"',
  '600 16px "IBM Plex Mono"',
] as const;

export const SHARE_TEXT_BASELINE = 'alphabetic';
export const SHARE_LINE_JOIN = 'round';
export const SHARE_FULL_TURN = Math.PI * 2;
export const SHARE_QUARTER_TURN = Math.PI / 2;
export const SHARE_HALF = 2;
