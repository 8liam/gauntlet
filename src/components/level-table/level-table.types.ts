import type { CourseDefinition } from '../../lib/course/course.types';
import type { LevelResult, ScoreReport } from '../../lib/scoring/scoring.types';

export interface LevelTableProps {
  readonly levels: readonly LevelResult[];
  readonly course: CourseDefinition;
  readonly canaries: ScoreReport['canaries'];
}

export type ResultGlyph = 'pass' | 'fail' | 'canary' | 'skipped' | 'none';

export interface ResultView {
  readonly glyph: ResultGlyph;
  readonly text: string;
  /** Marker name for a canary result, shown inside the chip. */
  readonly marker: string | null;
}
