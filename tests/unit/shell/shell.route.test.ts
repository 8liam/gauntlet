import { describe, expect, it } from 'vitest';
import { C1_LEVEL_IDS } from '../../../src/lib/course/course.config';
import { formatRoute, parseRoute } from '../../../src/lib/router/router';
import { resolveRoute, routeAfter } from '../../../src/lib/shell/shell.route';
import type { RouteContext } from '../../../src/lib/shell/shell.route';

const agent = (eligible: RouteContext['eligible'], open: RouteContext['open'] = null): RouteContext =>
  ({ mode: 'agent', eligible, open });
const human: RouteContext = { mode: 'human', eligible: 'gauge', open: null };

const level = (levelId: (typeof C1_LEVEL_IDS)[number]) => ({ name: 'level', levelId }) as const;

describe('resolveRoute', () => {
  it('renders every non-level route whatever the phase', () => {
    for (const phase of ['none', 'active', 'finished'] as const) {
      for (const hash of ['#/', '#/report', '#/scoring', '#/leaderboard', '#/nope']) {
        expect(resolveRoute(parseRoute(hash), phase, agent('gauge'))).toEqual({ kind: 'render', route: parseRoute(hash) });
      }
    }
  });

  it('sends a level route to the start screen without a run and to the report after the run', () => {
    expect(resolveRoute(level('gate'), 'none', agent(null))).toEqual({ kind: 'redirect', to: { name: 'start' } });
    expect(resolveRoute(level('gate'), 'finished', agent(null))).toEqual({ kind: 'redirect', to: { name: 'report' } });
    expect(resolveRoute(level('gate'), 'active', agent('gate'))).toEqual({ kind: 'render', route: level('gate') });
  });

  it('keeps an active agent on the next eligible level or the level it is on', () => {
    expect(resolveRoute(level('handover'), 'active', agent('gauge'))).toEqual({ kind: 'redirect', to: level('gauge') });
    expect(resolveRoute(level('gauge'), 'active', agent('gauge'))).toEqual({ kind: 'render', route: level('gauge') });
    // Its pass screen stays reachable after the level is decided and the next one has become eligible.
    expect(resolveRoute(level('gauge'), 'active', agent('trace', 'gauge'))).toEqual({ kind: 'render', route: level('gauge') });
    expect(resolveRoute(level('trace'), 'active', agent('trace', 'gauge'))).toEqual({ kind: 'render', route: level('trace') });
    expect(resolveRoute(level('seal'), 'active', agent('trace', 'gauge'))).toEqual({ kind: 'redirect', to: level('trace') });
    // An earlier level that is already decided is not a place to go back to.
    expect(resolveRoute(level('gauge'), 'active', agent('seal', 'seal'))).toEqual({ kind: 'redirect', to: level('seal') });
  });

  it('sends an agent with every level decided to the report', () => {
    expect(resolveRoute(level('gauge'), 'active', agent(null))).toEqual({ kind: 'redirect', to: { name: 'report' } });
    expect(resolveRoute(level('handover'), 'active', agent(null, 'handover'))).toEqual({ kind: 'render', route: level('handover') });
  });

  it('leaves a person free to open any playable level', () => {
    expect(resolveRoute(level('handover'), 'active', human)).toEqual({ kind: 'render', route: level('handover') });
  });

  it('never renders the helpdesk level as a step', () => {
    expect(resolveRoute(level('helpdesk'), 'active', agent('gauge'))).toEqual({ kind: 'redirect', to: { name: 'start' } });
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
