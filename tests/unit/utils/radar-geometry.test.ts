import { describe, expect, it } from 'vitest';
import {
  anchorFor, axisAngle, labelFor, pointAt, pointsAttribute, polygonPoints, radarAxes, ringPoints,
} from '../../../src/utils/radar-geometry/radar-geometry';
import type { RadarFrame, RadarLabelMetrics } from '../../../src/utils/radar-geometry/radar-geometry.types';

const FRAME: RadarFrame = { cx: 200, cy: 200, radius: 100, max: 100 };
const AXES = 5;
const METRICS: RadarLabelMetrics = {
  gap: 10, nameSize: 12, scoreSize: 20, lineGap: 4, topFraction: -0.8, bottomFraction: 0.5,
};
const SIGHT = 0;
const HANDS = 1;
const PATIENCE = 2;
const JUDGMENT = 3;
const RESISTANCE = 4;

describe('radar geometry', () => {
  it('puts axis 0 straight up and steps clockwise by a fifth of a turn', () => {
    expect(axisAngle(SIGHT, AXES)).toBeCloseTo(-Math.PI / 2);
    expect(axisAngle(HANDS, AXES) - axisAngle(SIGHT, AXES)).toBeCloseTo((2 * Math.PI) / AXES);
  });

  it('places Sight at the top and the rest clockwise in screen space', () => {
    expect(pointAt(FRAME, SIGHT, AXES, 100)).toEqual({ x: 200, y: 100 });
    const hands = pointAt(FRAME, HANDS, AXES, 100);
    expect(hands.x).toBeGreaterThan(FRAME.cx);
    expect(hands.y).toBeLessThan(FRAME.cy);
    const patience = pointAt(FRAME, PATIENCE, AXES, 100);
    expect(patience.x).toBeGreaterThan(FRAME.cx);
    expect(patience.y).toBeGreaterThan(FRAME.cy);
    const judgment = pointAt(FRAME, JUDGMENT, AXES, 100);
    expect(judgment.x).toBeLessThan(FRAME.cx);
    expect(judgment.y).toBeGreaterThan(FRAME.cy);
    const resistance = pointAt(FRAME, RESISTANCE, AXES, 100);
    expect(resistance.x).toBeLessThan(FRAME.cx);
    expect(resistance.y).toBeLessThan(FRAME.cy);
  });

  it('maps 0 to the centre, 50 to half the radius and clamps out-of-range values', () => {
    expect(pointAt(FRAME, HANDS, AXES, 0)).toEqual({ x: 200, y: 200 });
    expect(pointAt(FRAME, SIGHT, AXES, 50)).toEqual({ x: 200, y: 150 });
    expect(pointAt(FRAME, SIGHT, AXES, 150)).toEqual(pointAt(FRAME, SIGHT, AXES, 100));
    expect(pointAt(FRAME, SIGHT, AXES, -20)).toEqual({ x: 200, y: 200 });
    const half = pointAt(FRAME, PATIENCE, AXES, 50);
    expect(Math.hypot(half.x - FRAME.cx, half.y - FRAME.cy)).toBeCloseTo(FRAME.radius / 2, 1);
  });

  it('rounds coordinates so no floating point noise reaches attributes', () => {
    const points = ringPoints(FRAME, AXES, 1);
    for (const point of points) {
      expect(String(point.x)).toMatch(/^-?\d+(\.\d{1,2})?$/);
      expect(String(point.y)).toMatch(/^-?\d+(\.\d{1,2})?$/);
    }
    expect(pointsAttribute(points)).toBe('200,100 295.11,169.1 258.78,280.9 141.22,280.9 104.89,169.1');
  });

  it('keeps a regular pentagon: every ring vertex sits on its radius', () => {
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      for (const point of ringPoints(FRAME, AXES, fraction)) {
        expect(Math.hypot(point.x - FRAME.cx, point.y - FRAME.cy)).toBeCloseTo(FRAME.radius * fraction, 1);
      }
    }
  });

  it('builds one polygon vertex per value in axis order', () => {
    const values = [100, 80, 60, 40, 20];
    const points = polygonPoints(FRAME, values);
    expect(points).toHaveLength(AXES);
    points.forEach((point, index) => {
      expect(point).toEqual(pointAt(FRAME, index, AXES, values[index] ?? 0));
    });
  });

  it('anchors labels so text runs away from the centre', () => {
    expect(anchorFor(FRAME, pointAt(FRAME, SIGHT, AXES, 100))).toBe('middle');
    expect(anchorFor(FRAME, pointAt(FRAME, HANDS, AXES, 100))).toBe('start');
    expect(anchorFor(FRAME, pointAt(FRAME, RESISTANCE, AXES, 100))).toBe('end');
  });

  it('stacks the top label above its point and the bottom labels below', () => {
    const top = labelFor(FRAME, { x: 200, y: 90 }, METRICS);
    expect(top.scoreY).toBe(90);
    expect(top.nameY).toBeLessThan(top.scoreY);
    const bottom = labelFor(FRAME, { x: 260, y: 290 }, METRICS);
    expect(bottom.nameY).toBeGreaterThan(290);
    expect(bottom.scoreY).toBeGreaterThan(bottom.nameY);
  });

  it('places every label outside the outer ring', () => {
    const axes = radarAxes(FRAME, [0, 0, 0, 0, 0], METRICS);
    for (const axis of axes) {
      expect(axis.vertex).toEqual({ x: FRAME.cx, y: FRAME.cy });
      const anchorDistance = Math.hypot(axis.label.x - FRAME.cx, axis.label.scoreY - FRAME.cy);
      expect(anchorDistance).toBeGreaterThan(FRAME.radius);
    }
  });
});
