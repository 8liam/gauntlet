import { C1_LEVEL_IDS } from '../../lib/course/course.config';
import { levelNameOf } from '../../lib/course/course.copy';
import type { Route } from '../../lib/router/router.types';
import { APP_SHELL } from './app-shell.config';

/** The document title for a rendered route. Pure, so the shell and its tests agree. */
export function documentTitleOf(route: Route): string {
  const { documentTitles, titleTokens, levelNumberOffset } = APP_SHELL;
  if (route.name !== 'level') return documentTitles[route.name];
  return documentTitles.level
    .replace(titleTokens.number, String(C1_LEVEL_IDS.indexOf(route.levelId) + levelNumberOffset))
    .replace(titleTokens.name, levelNameOf(route.levelId));
}
