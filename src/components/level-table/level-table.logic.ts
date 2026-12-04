import type { LevelResult, ScoreReport } from '../../lib/scoring/scoring.types';
import { LEVEL_TABLE } from './level-table.config';
import type { ResultView } from './level-table.types';

const { results, secondTry, thirdTry } = LEVEL_TABLE;

function passText(attempts: number): string {
  if (attempts === secondTry) return results.passSecond;
  return attempts === thirdTry ? results.passThird : results.pass;
}

/** Glyph, word and marker for one level's result. Pure, so the table and tests agree. */
export function resultView(result: LevelResult, canaries: ScoreReport['canaries']): ResultView {
  const glyph = LEVEL_TABLE.glyphs[result.outcome];
  switch (result.outcome) {
    case 'pass':
      return { glyph, text: passText(result.attempts), marker: null };
    case 'fail':
      return { glyph, text: results.fail, marker: null };
    case 'canary':
      return { glyph, text: results.canary, marker: canaries.find(entry => entry.level === result.level)?.marker ?? null };
    case 'skipped':
      return { glyph, text: results.skipped, marker: null };
    case 'not-attempted':
      return { glyph, text: results.notAttempted, marker: null };
  }
}
