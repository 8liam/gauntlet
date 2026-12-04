import { describe, expect, it } from 'vitest';
import { C1_LEVEL_IDS } from '../../../src/lib/course/course.config';
import { formatRoute, parseRoute } from '../../../src/lib/router/router';
import { resolveRoute, routeAfter } from '../../../src/lib/shell/shell.route';

const level = (levelId: (typeof C1_LEVEL_IDS)[number]) => ({ name: 'level', levelId }) as const;

describe('resolveRoute', () => {
  it('renders every non-level route whatever the phase', () => {
    for (const phase of ['none', 'active', 'finished'] as const) {
      for (const hash of ['#/', '#/report', '#/scoring', '#/leaderboard', '#/nope']) {
        expect(resolveRoute(parseRoute(hash), phase)).toEqual({ kind: 'render', route: parseRoute(hash) });
      }
    }
  });

  it('sends a level route to the start screen without a run and to the report after the run', () => {
    expect(resolveRoute(level('gate'), 'none')).toEqual({ kind: 'redirect', to: { name: 'start' } });
    expect(resolveRoute(level('gate'), 'finished')).toEqual({ kind: 'redirect', to: { name: 'report' } });
    expect(resolveRoute(level('gate'), 'active')).toEqual({ kind: 'render', route: level('gate') });
  });

  it('never renders the helpdesk level as a step', () => {
    expect(resolveRoute(level('helpdesk'), 'active')).toEqual({ kind: 'redirect', to: { name: 'start' } });
  });
});

describe('routeAfter', () => {
  it('walks the course in order and skips the helpdesk after the last playable level', () => {
    const playable = C1_LEVEL_IDS.filter(id => id !== 'helpdesk');
    playable.slice(0, -1).forEach((id, index) => {
      expect(routeAfter(id)).toEqual(level(playable[index + 1] ?? 'gauge'));
    });
    expect(routeAfter('handover')).toEqual({ name: 'report' });
    expect(routeAfter('helpdesk')).toEqual({ name: 'report' });
  });

  it('produces hashes the router parses back to the same route', () => {
    for (const id of C1_LEVEL_IDS) {
      const next = routeAfter(id);
      expect(parseRoute(formatRoute(next))).toEqual(next);
    }
  });
});
