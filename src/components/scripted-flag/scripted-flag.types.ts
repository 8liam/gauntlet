import type { ScoreReport } from '../../lib/scoring/scoring.types';

export interface ScriptedFlagProps {
  readonly scripted: ScoreReport['scripted'];
}
