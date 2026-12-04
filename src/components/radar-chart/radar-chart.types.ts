import type { SkillScores } from '../../lib/scoring/scoring.types';

export interface RadarChartProps {
  readonly scores: SkillScores;
  /** Draw the polygon out from the centre once. Ignored under reduced motion by CSS. */
  readonly reveal: boolean;
}
