import { C1_LEVEL_IDS } from '../course/course.config';
import type { LevelId } from '../course/course.types';
import type { Route } from '../router/router.types';
import { AMBIENT_LEVEL_IDS } from './shell.config';
import type { Mode } from '../course/course.types';
import type { RunPhase } from './shell.types';

export type RouteResolution =
  | { readonly kind: 'render'; readonly route: Route }
  | { readonly kind: 'redirect'; readonly to: Route };

const START: Route = { name: 'start' };
const REPORT: Route = { name: 'report' };

const isAmbient = (level: LevelId): boolean => (AMBIENT_LEVEL_IDS as readonly LevelId[]).includes(level);

export interface RouteContext {
  readonly mode: Mode | null;
  /** First playable level without a result, or null when every level is decided. */
  readonly eligible: LevelId | null;
  /** The level the log has open. Its pass or fail screen stays reachable until the runner moves on. */
  readonly open: LevelId | null;
}

/**
 * Guards a parsed route against the run phase.
 * A level needs an active run. A finished run goes to its report. The helpdesk level has no task, so it is never
 * a step and its route goes to the start screen. In agent mode an active run can only open the next eligible level
 * or the one it is on, so a typed level route cannot jump ahead. A person can revisit levels in human mode.
 */
export function resolveRoute(route: Route, phase: RunPhase, context: RouteContext): RouteResolution {
  if (route.name !== 'level') return { kind: 'render', route };
  if (isAmbient(route.levelId) || phase === 'none') return { kind: 'redirect', to: START };
  if (phase === 'finished') return { kind: 'redirect', to: REPORT };
  if (context.mode === 'human') return { kind: 'render', route };
  if (route.levelId === context.eligible || route.levelId === context.open) return { kind: 'render', route };
  return {
    kind: 'redirect',
    to: context.eligible === null ? REPORT : { name: 'level', levelId: context.eligible },
  };
}

/** The route after a level: the next playable level, or the report after the last one. */
export function routeAfter(level: LevelId): Route {
  const index = C1_LEVEL_IDS.indexOf(level);
  const next = C1_LEVEL_IDS.slice(index + 1).find(id => !isAmbient(id));
  return next === undefined ? REPORT : { name: 'level', levelId: next };
}
