import type { LevelId } from '../course/course.types';

/** Parsed location.hash. A shared report keeps the whole hash for the codec to decode. */
export type Route =
  | { readonly name: 'start' }
  | { readonly name: 'level'; readonly levelId: LevelId }
  | { readonly name: 'report' }
  | { readonly name: 'shared-report'; readonly hash: string }
  | { readonly name: 'scoring' }
  | { readonly name: 'leaderboard' }
  | { readonly name: 'unknown'; readonly hash: string };

export type ParseRoute = (hash: string) => Route;
export type FormatRoute = (route: Route) => string;
