import { describe, expect, it } from 'vitest';
import { C1_LEVEL_IDS } from '../../../src/lib/course/course.config';
import { REPORT_ROUTE_PREFIX } from '../../../src/lib/report-hash/report-hash.config';
import { formatRoute, parseRoute } from '../../../src/lib/router/router';
import type { Route } from '../../../src/lib/router/router.types';

describe('parseRoute', () => {
  it.each(['', '#', '#/'])('treats %j as the start screen', hash => {
    expect(parseRoute(hash)).toEqual({ name: 'start' });
  });

  it.each(C1_LEVEL_IDS)('parses the level route for %s', id => {
    expect(parseRoute(`#/level/${id}`)).toEqual({ name: 'level', levelId: id });
  });

  it('parses the fixed routes', () => {
    expect(parseRoute('#/report')).toEqual({ name: 'report' });
    expect(parseRoute('#/scoring')).toEqual({ name: 'scoring' });
    expect(parseRoute('#/leaderboard')).toEqual({ name: 'leaderboard' });
  });

  it('keeps the whole hash of a shared report', () => {
    const hash = `${REPORT_ROUTE_PREFIX}1.WzEsImMxIl0`;
    expect(parseRoute(hash)).toEqual({ name: 'shared-report', hash });
  });

  it.each(['#/level/nope', '#/level/', '#/level/gauge/extra', '#/level/GAUGE', '#/level/pixels', '#/nothing', '#/report/', 'level/gauge', '#/scoring?x=1'])(
    'returns unknown with the raw hash for %j',
    hash => {
      expect(parseRoute(hash)).toEqual({ name: 'unknown', hash });
    },
  );

  it('never throws on hostile input', () => {
    for (const hash of ['#/level/__proto__', '#/level/constructor', '#/\u0000', '#'.repeat(5000), '#/level/%67auge']) {
      expect(parseRoute(hash).name).toBe('unknown');
    }
  });
});

describe('formatRoute', () => {
  const routes: readonly Route[] = [
    { name: 'start' },
    ...C1_LEVEL_IDS.map((levelId): Route => ({ name: 'level', levelId })),
    { name: 'report' },
    { name: 'scoring' },
    { name: 'leaderboard' },
    { name: 'shared-report', hash: `${REPORT_ROUTE_PREFIX}1.abc` },
    { name: 'unknown', hash: '#/mystery' },
  ];

  it.each(routes)('round trips %j', route => {
    expect(parseRoute(formatRoute(route))).toEqual(route);
  });

  it('formats the documented hashes', () => {
    expect(formatRoute({ name: 'start' })).toBe('#/');
    expect(formatRoute({ name: 'level', levelId: 'seal' })).toBe('#/level/seal');
    expect(formatRoute({ name: 'report' })).toBe('#/report');
  });
});
