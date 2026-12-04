// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { expect, it } from 'vitest';
import { AppShell } from '../../../src/components/app-shell/app-shell.component';
import { LEADERBOARD_PAGE } from '../../../src/components/leaderboard-page/leaderboard-page.config';
import { LeaderboardPage } from '../../../src/components/leaderboard-page/leaderboard-page.component';
import { LEVEL_FRAME } from '../../../src/components/level-frame/level-frame.config';
import { REPORT_CARD } from '../../../src/components/report-card/report-card.config';
import { REPORT_ROUTE } from '../../../src/components/report-route/report-route.config';
import { SHARE_ACTIONS, SHARE_SUMMARY } from '../../../src/components/share-actions/share-actions.config';
import { buildShareSummary } from '../../../src/components/share-actions/share-actions.summary';
import { LEVEL_COPY } from '../../../src/lib/course/course.copy.config';
import { encodeReport } from '../../../src/lib/report-hash/report-hash';
import { formatRoute } from '../../../src/lib/router/router';
import type { Route } from '../../../src/lib/router/router.types';
import { scoreRun } from '../../../src/lib/scoring/scoring';
import { COURSES } from '../../../src/lib/course/course.config';
import { buildLeaderboard } from '../../../src/lib/leaderboard/leaderboard';
import { entryFixture, scoreFixture, summaryFixture } from '../leaderboard/leaderboard.fixtures';
import { button, createHarness } from './component.helpers';

/** Gate was never reached, so the run is incomplete and the helpdesk cannot be credited. */
const incompleteSummary = () => summaryFixture({
  levels: summaryFixture().levels.map(level => (
    level.level === 'gate' || level.level === 'helpdesk' ? { ...level, outcome: 'not-attempted' as const, attempts: 0 } : level
  )),
});

const goTo = (route: Route): void => { history.replaceState(null, '', formatRoute(route)); };

it('keeps an agent on the next eligible level when a typed route jumps ahead', async () => {
  const { controller } = createHarness('agent');
  controller.syncLevel('gauge');
  goTo({ name: 'level', levelId: 'handover' });
  render(<AppShell controller={controller} />);
  await waitFor(() => { expect(window.location.hash).toBe(formatRoute({ name: 'level', levelId: 'gauge' })); });
  expect(await screen.findByText(LEVEL_COPY.gauge.instruction)).toBeTruthy();
  expect(screen.queryByText(LEVEL_COPY.handover.instruction)).toBeNull();
});

it('asks before ending a run early, and the card, share text and link all say incomplete', async () => {
  const { controller } = createHarness('agent');
  goTo({ name: 'level', levelId: 'gauge' });
  render(<AppShell controller={controller} />);
  fireEvent.click(await screen.findByRole('button', { name: LEVEL_FRAME.endEarlyLabel }));
  expect(await screen.findByText(/This run is not finished/)).toBeTruthy();
  fireEvent.click(button(REPORT_ROUTE.backLabel));
  expect(await screen.findByText(LEVEL_COPY.gauge.instruction)).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: LEVEL_FRAME.endEarlyLabel }));
  expect(await screen.findByText(/This run is not finished/)).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: REPORT_ROUTE.endEarlyLabel }));
  expect(await screen.findByText(REPORT_CARD.incompleteBanner)).toBeTruthy();
  expect(screen.getByText(REPORT_CARD.statusLabels.incomplete)).toBeTruthy();
  const link = (screen.getByRole<HTMLInputElement>('textbox', { name: SHARE_ACTIONS.linkLabel })).value;
  expect(link).toContain('#/r/');
});

it('shows an incomplete shared report as incomplete and a complete one without the banner', () => {
  const incomplete = incompleteSummary();
  goTo({ name: 'shared-report', hash: encodeReport(incomplete) });
  const { unmount } = render(<AppShell controller={createHarness().controller} />);
  expect(screen.getByText(REPORT_CARD.incompleteBanner)).toBeTruthy();
  unmount();
  goTo({ name: 'shared-report', hash: encodeReport(summaryFixture()) });
  render(<AppShell controller={createHarness().controller} />);
  expect(screen.queryByText(REPORT_CARD.incompleteBanner)).toBeNull();
});

it('carries the status into the share summary and the leaderboard row', () => {
  const incomplete = incompleteSummary();
  expect(buildShareSummary(incomplete, scoreFixture(), '#/r/x')).toContain(SHARE_SUMMARY.incomplete);
  expect(buildShareSummary(summaryFixture(), scoreFixture(), '#/r/x')).not.toContain(SHARE_SUMMARY.incomplete);

  const built = buildLeaderboard([{ entry: entryFixture({ report: encodeReport(incomplete) }), log: null }], null);
  if (!built.ok) throw new Error(JSON.stringify(built.failures));
  render(<LeaderboardPage data={built.data} />);
  expect(screen.getByText(LEADERBOARD_PAGE.status.incomplete)).toBeTruthy();
  expect(scoreRun(incomplete, COURSES.c1).passed).toBe(10);
});
