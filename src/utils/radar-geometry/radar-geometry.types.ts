export interface RadarPoint {
  readonly x: number;
  readonly y: number;
}

/** Centre, outer radius and the value that maps to the outer radius. */
export interface RadarFrame {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly max: number;
}

/** Which way a label anchored at a point should run, so it sits outside the ring. */
export type RadarAnchor = 'start' | 'middle' | 'end';

export type AxisAngle = (index: number, count: number) => number;
export type PointAt = (frame: RadarFrame, index: number, count: number, value: number) => RadarPoint;
export type PolygonPoints = (frame: RadarFrame, values: readonly number[]) => readonly RadarPoint[];
export type RingPoints = (frame: RadarFrame, count: number, fraction: number) => readonly RadarPoint[];
export type AnchorFor = (frame: RadarFrame, point: RadarPoint) => RadarAnchor;
export type PointsAttribute = (points: readonly RadarPoint[]) => string;

/** Sizes for a two-line label block: an axis name over its score. */
export interface RadarLabelMetrics {
  readonly gap: number;
  readonly nameSize: number;
  readonly scoreSize: number;
  readonly lineGap: number;
  /** Anchor points above this fraction of the radius (negative is up) put the block above the point. */
  readonly topFraction: number;
  /** Anchor points below this fraction of the radius put the block below the point. */
  readonly bottomFraction: number;
}

/** Where one axis label block sits. Baselines are absolute y values. */
export interface RadarLabel {
  readonly x: number;
  readonly nameY: number;
  readonly scoreY: number;
  readonly anchor: RadarAnchor;
}

export interface RadarAxis {
  readonly end: RadarPoint;
  readonly vertex: RadarPoint;
  readonly label: RadarLabel;
}

export type LabelFor = (frame: RadarFrame, point: RadarPoint, metrics: RadarLabelMetrics) => RadarLabel;
export type RadarAxes = (
  frame: RadarFrame, values: readonly number[], metrics: RadarLabelMetrics,
) => readonly RadarAxis[];
