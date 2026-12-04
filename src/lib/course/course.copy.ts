import { LEVEL_COPY } from './course.copy.config';
import type { LevelCopy } from './course.copy.config';

const COPY_BY_ID: Readonly<Record<string, LevelCopy | undefined>> = LEVEL_COPY;

/** Display name for any level id, current or retired. An unknown id shows as itself. */
export function levelNameOf(id: string): string {
  return COPY_BY_ID[id]?.name ?? id;
}
