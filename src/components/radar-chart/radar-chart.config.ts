import type { RadarFrame, RadarLabelMetrics } from '../../utils/radar-geometry/radar-geometry.types';
import { SKILL_SCORE_MAX } from '../../lib/course/course.config';

export const RADAR_FRAME = { cx: 230, cy: 200, radius: 120, max: SKILL_SCORE_MAX } as const satisfies RadarFrame;

export const RADAR_LABELS = {
  gap: 18,
  nameSize: 15,
  scoreSize: 26,
  lineGap: 4,
  topFraction: -0.8,
  bottomFraction: 0.5,
} as const satisfies RadarLabelMetrics;

export const RADAR_CHART = {
  viewBox: '0 0 460 400',
  rings: [0.25, 0.5, 0.75, 1],
  vertexRadius: 3.5,
  title: 'Skill scores',
  tableCaption: 'Skill scores, 0 to 100',
  columns: ['Skill', 'Score'],
  descSeparator: ', ',
  classes: {
    root: 'radar-chart',
    svg: 'radar-chart__svg',
    ring: 'radar-chart__ring',
    ringOuter: 'radar-chart__ring radar-chart__ring--outer',
    spoke: 'radar-chart__spoke',
    shape: 'radar-chart__shape',
    reveal: 'radar-chart__shape--reveal',
    area: 'radar-chart__area',
    vertex: 'radar-chart__vertex',
    name: 'radar-chart__name',
    score: 'radar-chart__score',
    table: 'visually-hidden',
  },
} as const;
