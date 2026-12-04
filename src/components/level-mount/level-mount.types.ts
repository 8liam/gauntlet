import type { LevelId, Mode } from '../../lib/course/course.types';
import type { ShellController } from '../../lib/shell/shell.types';

export interface LevelMountProps {
  readonly controller: ShellController;
  readonly levelId: LevelId;
  readonly mode: Mode;
  readonly reducedMotion: boolean;
  /** Ambient mounts, such as the helpdesk widget, show nothing while loading or when the load fails. */
  readonly quiet?: boolean;
  /** Warms the chunk of the level after this one. */
  readonly prefetchNext?: boolean;
}
