import type { LevelId } from '../../lib/course/course.types';
import type { TickStatus } from '../../lib/shell/shell.types';

export interface RulerTick {
  readonly id: LevelId;
  readonly status: TickStatus;
  readonly current: boolean;
}

export interface RulerProgressProps {
  readonly ticks: readonly RulerTick[];
}
