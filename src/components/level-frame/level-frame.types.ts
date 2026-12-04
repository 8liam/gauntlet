import type { LevelId, Mode } from '../../lib/course/course.types';
import type { Route } from '../../lib/router/router.types';
import type { ShellController } from '../../lib/shell/shell.types';

export interface LevelFrameProps {
  readonly controller: ShellController;
  readonly levelId: LevelId;
  readonly mode: Mode;
  readonly reducedMotion: boolean;
  readonly onNavigate: (route: Route) => void;
}

/** Visual tone of the feedback line. The words carry the meaning; the tone adds a glyph and colour. */
export type FeedbackTone = 'pass' | 'fail' | 'retry';
