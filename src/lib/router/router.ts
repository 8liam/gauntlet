import { LevelIdSchema } from '../course/course.schema';
import { REPORT_ROUTE_PREFIX } from '../report-hash/report-hash.config';
import { ROUTE_PREFIX } from './router.config';
import type { FormatRoute, ParseRoute } from './router.types';

/** Empty hash, "#" and "#/" all open the start screen. */
const START_HASHES: readonly string[] = ['', '#', ROUTE_PREFIX.start];

export const parseRoute: ParseRoute = hash => {
  if (START_HASHES.includes(hash)) return { name: 'start' };
  if (hash.startsWith(REPORT_ROUTE_PREFIX)) return { name: 'shared-report', hash };
  if (hash === ROUTE_PREFIX.report) return { name: 'report' };
  if (hash === ROUTE_PREFIX.scoring) return { name: 'scoring' };
  if (hash === ROUTE_PREFIX.leaderboard) return { name: 'leaderboard' };
  if (hash.startsWith(ROUTE_PREFIX.level)) {
    const parsed = LevelIdSchema.safeParse(hash.slice(ROUTE_PREFIX.level.length));
    if (parsed.success) return { name: 'level', levelId: parsed.data };
  }
  return { name: 'unknown', hash };
};

export const formatRoute: FormatRoute = route => {
  switch (route.name) {
    case 'start':
      return ROUTE_PREFIX.start;
    case 'level':
      return `${ROUTE_PREFIX.level}${route.levelId}`;
    case 'report':
      return ROUTE_PREFIX.report;
    case 'scoring':
      return ROUTE_PREFIX.scoring;
    case 'leaderboard':
      return ROUTE_PREFIX.leaderboard;
    case 'shared-report':
    case 'unknown':
      return route.hash;
  }
};
