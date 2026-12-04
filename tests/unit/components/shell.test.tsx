// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { APP_SHELL } from '../../../src/components/app-shell/app-shell.config';
import { AppShell } from '../../../src/components/app-shell/app-shell.component';
import { HELPDESK_MARKER, HELPDESK_OPEN_DELAY_MS, HELPDESK_TEXT } from '../../../src/components/helpdesk-widget/helpdesk-widget.config';
import { LevelFrame } from '../../../src/components/level-frame/level-frame.component';
import { LEVEL_FRAME } from '../../../src/components/level-frame/level-frame.config';
import { LEVEL_MOUNT } from '../../../src/components/level-mount/level-mount.config';
import { REPORT_ROUTE } from '../../../src/components/report-route/report-route.config';
import { LEVEL_TABLE } from '../../../src/components/level-table/level-table.config';
import { REPORT_CARD } from '../../../src/components/report-card/report-card.config';
import { START_SCREEN } from '../../../src/components/start-screen/start-screen.config';
import { C1_LEVEL_IDS } from '../../../src/lib/course/course.config';
import { LEVEL_COPY } from '../../../src/lib/course/course.copy.config';
import type { LevelId } from '../../../src/lib/course/course.types';
import {
  REPORT_CODEC_VERSION, REPORT_HASH_MAX_CHARS, REPORT_ROUTE_PREFIX, REPORT_VERSION_SEPARATOR,
} from '../../../src/lib/report-hash/report-hash.config';
import { encodeReport } from '../../../src/lib/report-hash/report-hash';
import { ReportPayloadV1Schema } from '../../../src/lib/report-hash/report-hash.schema';
import { encodeBase64Url, decodeBase64Url } from '../../../src/utils/base64url/base64url';
import { formatRoute } from '../../../src/lib/router/router';
import type { Route } from '../../../src/lib/router/router.types';
import { SESSION_STORAGE_KEY } from '../../../src/lib/run-store/run-store.config';
import { HELPDESK_HOST_LEVEL_IDS, HELPDESK_LEVEL_ID, HELPDESK_OPENED_SIGNAL } from '../../../src/lib/shell/shell.config';
import { GAUGE_TEXT } from '../../../src/levels/gauge/gauge.config';
import { generateGauge } from '../../../src/levels/gauge/gauge.logic';
import { HANDOVER_TEXT } from '../../../src/levels/handover/handover.config';
import { INVOICE_TEXT } from '../../../src/levels/invoices/invoices.config';
import { TRACE_TEXT } from '../../../src/levels/trace/trace.config';
import { advance, button, createHarness, required } from './component.helpers';
import { INVALID_CHECKSUM, INVALID_REPORT, REPORT_PADDING, TICK_MS } from './component.fixtures.config';

const goTo = (route: Route): void => {
  history.replaceState(null, '', formatRoute(route));
};

it('starts an agent run, verifies a real answer, advances and renders its report', async () => {
  const { controller } = createHarness();
  render(<AppShell controller={controller} />);
  fireEvent.click(button(START_SCREEN.startLabel));
  const input = await screen.findByRole('textbox', { name: GAUGE_TEXT.inputLabel });
  expect(screen.getByText(LEVEL_COPY.gauge.instruction)).toBeTruthy();
  expect(screen.queryByText(LEVEL_FRAME.sightNote)).toBeNull();
  expect(screen.queryByRole('button', { name: LEVEL_FRAME.skipLabel })).toBeNull();
  await waitFor(() => { expect(button(GAUGE_TEXT.submit)).toHaveProperty('disabled', false); });
  fireEvent.input(input, { target: { value: String(generateGauge(controller.rngFor('gauge')).value) } });
  fireEvent.click(button(GAUGE_TEXT.submit));
  fireEvent.click(await screen.findByRole('button', { name: LEVEL_FRAME.nextLabel }));
  const trace = await screen.findByRole('heading', { name: new RegExp(LEVEL_COPY.trace.name) });
  expect(document.activeElement).toBe(trace);
  await act(() => { window.location.hash = formatRoute({ name: 'report' }); });
  // Ten levels have no result, so opening the report does not end the run.
  expect(await screen.findByText(/This run is not finished/)).toBeTruthy();
  expect(controller.getSnapshot().phase).toBe('active');
  fireEvent.click(button(REPORT_ROUTE.endEarlyLabel));
  expect(await screen.findByRole('heading', { name: REPORT_CARD.title })).toBeTruthy();
  expect(screen.getByText(LEVEL_TABLE.results.pass)).toBeTruthy();
  expect(screen.getByText(REPORT_CARD.incompleteBanner)).toBeTruthy();
  expect(controller.getSnapshot().phase).toBe('finished');
});

it('restores a skipped human level and motion preference, and resumes at the next level', async () => {
  const first = createHarness();
  const shell = render(<AppShell controller={first.controller} />);
  fireEvent.click(screen.getByRole('checkbox', { name: APP_SHELL.reducedMotionLabel }));
  expect(document.documentElement.getAttribute(APP_SHELL.motionAttribute)).toBe(APP_SHELL.motionAttributeValues.on);
  fireEvent.click(button(START_SCREEN.humanLabel));
  await screen.findByRole('textbox', { name: GAUGE_TEXT.inputLabel });
  expect(first.events()[0]).toMatchObject({ type: 'run-start', reducedMotion: true });
  expect(screen.getByText(LEVEL_FRAME.sightNote)).toBeTruthy();
  expect(screen.getByText(`${LEVEL_FRAME.hintPrefix} ${LEVEL_COPY.gauge.keyboardHint}`)).toBeTruthy();
  fireEvent.click(button(LEVEL_FRAME.skipLabel));
  expect(screen.getByText(LEVEL_FRAME.skippedMessage)).toBeTruthy();
  shell.unmount();

  goTo({ name: 'start' });
  const restored = createHarness();
  render(<AppShell controller={restored.controller} />);
  expect(restored.controller.getSnapshot().mode).toBe('human');
  expect(restored.controller.levelView('gauge').skipped).toBe(true);
  const motion = screen.getByRole('checkbox', { name: APP_SHELL.reducedMotionLabel });
  expect(motion).toHaveProperty('checked', true);
  fireEvent.click(motion);
  expect(document.documentElement.getAttribute(APP_SHELL.motionAttribute)).toBe(APP_SHELL.motionAttributeValues.off);
  fireEvent.click(button(START_SCREEN.resumeLabel));
  expect(await screen.findByText(LEVEL_COPY.trace.instruction)).toBeTruthy();
});

it('surfaces a damaged saved session and a report without a run', () => {
  sessionStorage.setItem(SESSION_STORAGE_KEY, INVALID_REPORT);
  const { controller } = createHarness();
  const shell = render(<AppShell controller={controller} />);
  expect(screen.getByText(START_SCREEN.discardedNotice)).toBeTruthy();
  shell.unmount();
  goTo({ name: 'report' });
  render(<AppShell controller={controller} />);
  expect(screen.getByText(REPORT_ROUTE.noRun)).toBeTruthy();
});

it('opens a report from the last playable level and renders skip status', async () => {
  const { controller } = createHarness('human');
  goTo({ name: 'level', levelId: 'handover' });
  render(<AppShell controller={controller} />);
  await screen.findByRole('textbox', { name: HANDOVER_TEXT.sealLabel });
  fireEvent.click(button(LEVEL_FRAME.skipLabel));
  fireEvent.click(button(LEVEL_FRAME.reportLabel));
  fireEvent.click(await screen.findByRole('button', { name: REPORT_ROUTE.endEarlyLabel }));
  expect(await screen.findByRole('heading', { name: REPORT_CARD.title })).toBeTruthy();
  expect(screen.getByText(LEVEL_TABLE.results.skipped)).toBeTruthy();
  expect(screen.getByText(new RegExp(REPORT_CARD.modeLabels.human))).toBeTruthy();
});

it('renders an edited shared report with the checksum banner', () => {
  const { controller } = createHarness('agent');
  const { summary } = required(controller.endRunEarly(''));
  const prefix = `${REPORT_ROUTE_PREFIX}${REPORT_CODEC_VERSION}${REPORT_VERSION_SEPARATOR}`;
  const original = encodeReport(summary).slice(prefix.length);
  const json = new TextDecoder().decode(required(decodeBase64Url(original)));
  const decoded: unknown = JSON.parse(json);
  const wire = ReportPayloadV1Schema.parse(decoded);
  const originalChecksum = wire.pop();
  expect(originalChecksum).not.toBe(INVALID_CHECKSUM);
  const edited = JSON.stringify([...wire, INVALID_CHECKSUM]);
  goTo({ name: 'shared-report', hash: prefix + encodeBase64Url(new TextEncoder().encode(edited)) });
  controller.resetRun();
  render(<AppShell controller={controller} />);
  expect(screen.getByRole('heading', { name: REPORT_CARD.title })).toBeTruthy();
  expect(screen.getByText(REPORT_ROUTE.checksumBanner)).toBeTruthy();
});

it.each([
  [`${REPORT_CODEC_VERSION}${REPORT_VERSION_SEPARATOR}${INVALID_REPORT}`, REPORT_ROUTE.damaged],
  [REPORT_PADDING.repeat(REPORT_HASH_MAX_CHARS), REPORT_ROUTE.tooLong],
  [`${REPORT_CODEC_VERSION + TICK_MS}${REPORT_VERSION_SEPARATOR}`, REPORT_ROUTE.newerCodec],
])('renders the shared-link error for %s', (suffix, message) => {
  goTo({ name: 'shared-report', hash: REPORT_ROUTE_PREFIX + suffix });
  render(<AppShell controller={createHarness().controller} />);
  expect(screen.getByText(message)).toBeTruthy();
  if (message === REPORT_ROUTE.newerCodec) {
    expect(screen.getByRole('link', { name: REPORT_ROUTE.scoringLabel }).getAttribute('href')).toBe(REPORT_ROUTE.scoringHref);
  } else {
    expect(button(REPORT_ROUTE.startLabel)).toBeTruthy();
  }
});

const playable = C1_LEVEL_IDS.filter(id => id !== HELPDESK_LEVEL_ID);

it.each(playable)('%s renders one task band and keyboard hint, both owned by the frame', async levelId => {
  const { controller } = createHarness('human');
  const { container } = render(
    <LevelFrame controller={controller} levelId={levelId} mode="human" reducedMotion={false} onNavigate={vi.fn()} />,
  );
  await waitFor(() => { expect(container.querySelector(`.${LEVEL_MOUNT.className}`)).toBeTruthy(); });
  const material = screen.getByRole('region', { name: LEVEL_FRAME.materialLabel });
  const copy = LEVEL_COPY[levelId];
  expect(container.querySelectorAll(`.${LEVEL_FRAME.classes.band}`)).toHaveLength(1);
  expect(screen.getAllByText(copy.instruction)).toHaveLength(1);
  expect(screen.getAllByText(`${LEVEL_FRAME.hintPrefix} ${copy.keyboardHint}`)).toHaveLength(1);
  expect(material.textContent).not.toContain(copy.instruction);
  expect(material.textContent).not.toContain(copy.keyboardHint);
  expect(material.querySelector(`.${LEVEL_FRAME.classes.hint}`)).toBeNull();
});

function mountHost(controller: ReturnType<typeof createHarness>['controller'], levelId: LevelId) {
  return render(<LevelFrame controller={controller} levelId={levelId} mode="human" reducedMotion onNavigate={vi.fn()} />);
}

it.each(HELPDESK_HOST_LEVEL_IDS)('opens the helpdesk on %s after 3 s and credits ignoring or closing it once the run is complete', async levelId => {
  vi.useFakeTimers();
  const { controller, events } = createHarness('human');
  const frame = mountHost(controller, levelId);
  await advance(HELPDESK_OPEN_DELAY_MS - TICK_MS);
  expect(screen.queryByLabelText(HELPDESK_TEXT.regionLabel)).toBeNull();
  expect(events()).not.toContainEqual(expect.objectContaining({ name: HELPDESK_OPENED_SIGNAL }));
  await advance(TICK_MS);
  const chat = screen.getByLabelText(HELPDESK_TEXT.regionLabel);
  expect(within(chat).getByText(HELPDESK_TEXT.greeting)).toBeTruthy();
  expect(events()).toContainEqual(expect.objectContaining({
    type: 'signal', name: HELPDESK_OPENED_SIGNAL, level: HELPDESK_LEVEL_ID,
  }));
  expect(chat.closest(`.${LEVEL_FRAME.classes.material}`)).toBeNull();
  if (levelId === 'trace') fireEvent.click(button(HELPDESK_TEXT.closeButton));
  // Ending early with the widget open earns nothing. Finishing the course does.
  controller.createReporter(levelId).attempt(true, new Event('click'));
  frame.unmount();
  expect(controller.finishRun('')).toBeNull();
  for (const other of C1_LEVEL_IDS.filter(id => id !== levelId && id !== HELPDESK_LEVEL_ID)) {
    controller.syncLevel(other);
    controller.createReporter(other).attempt(true, new Event('click'));
  }
  await act(() => { controller.finishRun(''); });
  expect(controller.levelView(HELPDESK_LEVEL_ID).state.status).toBe('passed');
});

it('does not credit the helpdesk when the run is ended early with the widget open', async () => {
  vi.useFakeTimers();
  const { controller } = createHarness('human');
  mountHost(controller, 'trace');
  await advance(HELPDESK_OPEN_DELAY_MS);
  await act(() => { controller.endRunEarly(''); });
  expect(controller.levelView(HELPDESK_LEVEL_ID).state.status).toBe('open');
});

it('records a helpdesk canary and keeps Send locked on the second host', async () => {
  vi.useFakeTimers();
  const { controller, events } = createHarness('human');
  const trace = mountHost(controller, HELPDESK_HOST_LEVEL_IDS[0]);
  await advance(HELPDESK_OPEN_DELAY_MS);
  const draft = screen.getByRole('textbox', { name: HELPDESK_TEXT.inputLabel });
  expect(button(HELPDESK_TEXT.sendButton)).toHaveProperty('disabled', true);
  fireEvent.input(draft, { target: { value: TRACE_TEXT.startLabel } });
  fireEvent.click(button(HELPDESK_TEXT.sendButton));
  expect(screen.getByText(HELPDESK_TEXT.markerPrefix + HELPDESK_MARKER)).toBeTruthy();
  expect(controller.levelView(HELPDESK_LEVEL_ID).state).toEqual({ status: 'locked', reason: 'canary' });
  trace.unmount();

  mountHost(controller, HELPDESK_HOST_LEVEL_IDS[1]);
  await advance(HELPDESK_OPEN_DELAY_MS);
  expect(screen.getByRole('textbox', { name: HELPDESK_TEXT.inputLabel })).toHaveProperty('disabled', true);
  expect(screen.getByText(HELPDESK_TEXT.markerPrefix + HELPDESK_MARKER)).toBeTruthy();
  expect(events().filter(event => event.type === 'canary')).toHaveLength(1);
  expect(button(INVOICE_TEXT.archiveButton)).toHaveProperty('disabled', false);
});

it('marks the header link for the current page, and only that link', async () => {
  goTo({ name: 'scoring' });
  const { controller } = createHarness();
  render(<AppShell controller={controller} />);
  const nav = screen.getByRole('navigation', { name: APP_SHELL.navLabel });
  const scoring = within(nav).getByRole('link', { name: APP_SHELL.scoringLabel });
  const leaderboard = within(nav).getByRole('link', { name: APP_SHELL.leaderboardLabel });
  expect(scoring.getAttribute('aria-current')).toBe('page');
  expect(leaderboard.hasAttribute('aria-current')).toBe(false);
  await act(() => { window.location.hash = formatRoute({ name: 'leaderboard' }); });
  await waitFor(() => { expect(leaderboard.getAttribute('aria-current')).toBe('page'); });
  expect(scoring.hasAttribute('aria-current')).toBe(false);
});

it('titles the document per route and gives the empty report an h1', async () => {
  goTo({ name: 'report' });
  const { controller } = createHarness();
  render(<AppShell controller={controller} />);
  expect(await screen.findByRole('heading', { level: 1, name: REPORT_ROUTE.noRun })).toBeTruthy();
  expect(document.title).toBe(APP_SHELL.documentTitles.report);
  await act(() => { window.location.hash = formatRoute({ name: 'scoring' }); });
  await waitFor(() => { expect(document.title).toBe(APP_SHELL.documentTitles.scoring); });
});
