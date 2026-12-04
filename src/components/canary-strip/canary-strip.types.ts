import type { ScoreReport } from '../../lib/scoring/scoring.types';

export interface CanaryStripProps {
  readonly canaries: ScoreReport['canaries'];
}
