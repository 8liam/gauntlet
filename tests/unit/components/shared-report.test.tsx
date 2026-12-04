// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { AppShell } from '../../../src/components/app-shell/app-shell.component';
import { REPORT_ROUTE } from '../../../src/components/report-route/report-route.config';
import { SHARE_ACTIONS } from '../../../src/components/share-actions/share-actions.config';
import { decodeReport, encodeReport } from '../../../src/lib/report-hash/report-hash';
import { REPORT_ROUTE_PREFIX, REPORT_CODEC_VERSION, REPORT_VERSION_SEPARATOR } from '../../../src/lib/report-hash/report-hash.config';
import { ReportPayloadV1Schema } from '../../../src/lib/report-hash/report-hash.schema';
import { formatRoute } from '../../../src/lib/router/router';
import { decodeBase64Url, encodeBase64Url } from '../../../src/utils/base64url/base64url';
import { summaryFixture } from '../leaderboard/leaderboard.fixtures';
import { createHarness, required } from './component.helpers';

const PREFIX = `${REPORT_ROUTE_PREFIX}${REPORT_CODEC_VERSION}${REPORT_VERSION_SEPARATOR}`;

/** A valid link with its checksum replaced, so the codec reports a mismatch. */
function damagedLink(): string {
  const original = encodeReport(summaryFixture()).slice(PREFIX.length);
  const wire = ReportPayloadV1Schema.parse(JSON.parse(new TextDecoder().decode(required(decodeBase64Url(original)))));
  wire.pop();
  return PREFIX + encodeBase64Url(new TextEncoder().encode(JSON.stringify([...wire, '00000000'])));
}

const shareInput = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox', { name: SHARE_ACTIONS.linkLabel });

it('keeps the original link and both warnings when a damaged import is shared again', async () => {
  const hash = damagedLink();
  expect(decodeReport(hash)).toMatchObject({ ok: true, checksumValid: false });
  history.replaceState(null, '', formatRoute({ name: 'shared-report', hash }));
  const writeText = vi.fn(() => Promise.resolve());
  vi.stubGlobal('isSecureContext', true);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

  render(<AppShell controller={createHarness().controller} />);
  expect(shareInput().value).toBe(`${window.location.href.split('#')[0] ?? ''}${hash}`);
  expect(decodeReport(shareInput().value.slice(shareInput().value.indexOf(REPORT_ROUTE_PREFIX)))).toMatchObject({ checksumValid: false });
  expect(screen.getByText(REPORT_ROUTE.checksumBanner)).toBeTruthy();
  expect(screen.getByText(REPORT_ROUTE.importedBanner)).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.copyLink }));
  await screen.findByText(SHARE_ACTIONS.status['link-copied']);
  expect(writeText).toHaveBeenLastCalledWith(shareInput().value);

  fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.copySummary }));
  await screen.findByText(SHARE_ACTIONS.status['summary-copied']);
  const copied = (writeText.mock.lastCall as unknown as [string])[0];
  expect(copied).toContain(REPORT_ROUTE.checksumBanner);
  expect(copied).toContain(REPORT_ROUTE.importedBanner);
  expect(copied.endsWith(shareInput().value)).toBe(true);
  Reflect.deleteProperty(navigator, 'clipboard');
});

it('marks every imported report as unverified and re-shares the link it was opened from', () => {
  const hash = encodeReport(summaryFixture());
  history.replaceState(null, '', formatRoute({ name: 'shared-report', hash }));
  render(<AppShell controller={createHarness().controller} />);
  expect(screen.getByText(REPORT_ROUTE.importedBanner)).toBeTruthy();
  expect(screen.queryByText(REPORT_ROUTE.checksumBanner)).toBeNull();
  expect(shareInput().value.endsWith(hash)).toBe(true);
});
