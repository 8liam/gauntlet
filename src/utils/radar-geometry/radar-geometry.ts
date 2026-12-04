import {
  ANCHOR_CENTRE_TOLERANCE, COORD_DECIMALS, COORD_SEPARATOR, DECIMAL_BASE, DEG_TO_RAD, FULL_TURN_DEG, MIN_VALUE,
  POINT_SEPARATOR, START_ANGLE_DEG,
} from './radar-geometry.config';
import type {
  AnchorFor, AxisAngle, LabelFor, PointAt, PointsAttribute, PolygonPoints, RadarAxes, RadarPoint, RingPoints,
} from './radar-geometry.types';

const SCALE = DECIMAL_BASE ** COORD_DECIMALS;

/** Rounds to COORD_DECIMALS and folds negative zero into zero. */
const round = (value: number): number => Math.round(value * SCALE) / SCALE + 0;

/** Angle of axis `index` in radians, clockwise from the top. */
export const axisAngle: AxisAngle = (index, count) =>
  (START_ANGLE_DEG + (FULL_TURN_DEG / count) * index) * DEG_TO_RAD;

function polar(cx: number, cy: number, distance: number, angle: number): RadarPoint {
  return { x: round(cx + distance * Math.cos(angle)), y: round(cy + distance * Math.sin(angle)) };
}

/** Value clamped to 0..max, then mapped linearly onto the axis. */
export const pointAt: PointAt = (frame, index, count, value) => {
  const clamped = Math.min(Math.max(value, MIN_VALUE), frame.max);
  return polar(frame.cx, frame.cy, (clamped / frame.max) * frame.radius, axisAngle(index, count));
};

export const polygonPoints: PolygonPoints = (frame, values) =>
  values.map((value, index) => pointAt(frame, index, values.length, value));

/** A ring at `fraction` of the radius, one point per axis. */
export const ringPoints: RingPoints = (frame, count, fraction) =>
  Array.from({ length: count }, (_unused, index) => pointAt(frame, index, count, fraction * frame.max));

export const anchorFor: AnchorFor = (frame, point) => {
  if (Math.abs(point.x - frame.cx) <= ANCHOR_CENTRE_TOLERANCE) return 'middle';
  return point.x > frame.cx ? 'start' : 'end';
};

export const pointsAttribute: PointsAttribute = points =>
  points.map(point => `${point.x}${COORD_SEPARATOR}${point.y}`).join(POINT_SEPARATOR);

/** Stacks name over score and pushes the block away from the ring on the vertical axis. */
export const labelFor: LabelFor = (frame, point, metrics) => {
  const { lineGap, nameSize, scoreSize } = metrics;
  const offset = (point.y - frame.cy) / frame.radius;
  const anchor = anchorFor(frame, point);
  if (offset < metrics.topFraction) {
    return { x: point.x, nameY: point.y - scoreSize - lineGap, scoreY: point.y, anchor };
  }
  if (offset > metrics.bottomFraction) {
    return { x: point.x, nameY: point.y + nameSize, scoreY: point.y + nameSize + lineGap + scoreSize, anchor };
  }
  return { x: point.x, nameY: point.y - lineGap, scoreY: point.y + scoreSize - lineGap, anchor };
};

/** One entry per value, axis 0 at the top and the rest clockwise: spoke end, vertex and label block. */
export const radarAxes: RadarAxes = (frame, values, metrics) => {
  const count = values.length;
  const labelFrame = { ...frame, radius: frame.radius + metrics.gap };
  return values.map((value, index) => ({
    end: pointAt(frame, index, count, frame.max),
    vertex: pointAt(frame, index, count, value),
    label: labelFor(frame, pointAt(labelFrame, index, count, labelFrame.max), metrics),
  }));
};
