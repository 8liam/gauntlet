import type { LevelId } from '../course/course.types';
import { LEVEL_ENTRIES } from './level-registry.config';
import type { LevelEntry, LevelModule } from './level-registry.types';

const ENTRIES: readonly LevelEntry[] = LEVEL_ENTRIES;

export function getLevelEntry(id: LevelId): LevelEntry | undefined {
  return ENTRIES.find(entry => entry.id === id);
}

export async function loadLevel(id: LevelId): Promise<LevelModule | undefined> {
  const entry = getLevelEntry(id);
  return entry === undefined ? undefined : (await entry.load()).default;
}

/** Id of the level after this one in course order, or undefined after the last. */
export function nextLevelId(id: LevelId): LevelId | undefined {
  const index = ENTRIES.findIndex(entry => entry.id === id);
  return index < 0 ? undefined : ENTRIES[index + 1]?.id;
}
