import { LEVEL_COPY, RETIRED_LEVEL_NAMES } from './course.copy.config';
import type { LevelCopy } from './course.copy.config';
import type { CourseVersion } from './course.types';

const COPY_BY_ID: Readonly<Record<string, LevelCopy | undefined>> = LEVEL_COPY;
const RETIRED_BY_COURSE: Readonly<Partial<Record<CourseVersion, Readonly<Record<string, string | undefined>>>>> =
  RETIRED_LEVEL_NAMES;
const RETIRED_TABLES: readonly Readonly<Record<string, string | undefined>>[] = Object.values(RETIRED_LEVEL_NAMES);

/**
 * Display name for any level id, current or retired. The course, when given, picks between retired levels that share
 * an id. An unknown id shows as itself.
 */
export function levelNameOf(id: string, course?: CourseVersion): string {
  const fromCourse = course === undefined ? undefined : RETIRED_BY_COURSE[course]?.[id];
  return fromCourse
    ?? COPY_BY_ID[id]?.name
    ?? RETIRED_TABLES.map(table => table[id]).find(name => name !== undefined)
    ?? id;
}
