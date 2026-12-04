// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVEL_TABLE } from '../../../src/components/level-table/level-table.config';
import { RADAR_CHART } from '../../../src/components/radar-chart/radar-chart.config';
import { RadarChart } from '../../../src/components/radar-chart/radar-chart.component';
import { ReportCard } from '../../../src/components/report-card/report-card.component';
import { REPORT_CARD } from '../../../src/components/report-card/report-card.config';
import { ShareActions } from '../../../src/components/share-actions/share-actions.component';
import { SHARE_ACTIONS } from '../../../src/components/share-actions/share-actions.config';
import { buildShareSummary } from '../../../src/components/share-actions/share-actions.summary';
import { SKILL_IDS } from '../../../src/lib/course/course.config';
import { SKILL_LABELS } from '../../../src/lib/course/course.copy.config';
import { decodeReport } from '../../../src/lib/report-hash/report-hash';
import { RUN_LABEL_MAX_CHARS } from '../../../src/lib/scoring/scoring.config';
import { LONG_LABEL, scoreOf, variedSummary } from '../share-image/share-image.fixtures';

const BASE = 'http://gauntlet.test/';

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn((media: string) => ({
    media, matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })));
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderCard(labelEditable = true, banners: readonly string[] = []) {
  const summary = variedSummary();
  return render(
    <ReportCard
      summary={summary} score={scoreOf(summary)} banners={banners} labelEditable={labelEditable} reveal
      linkBase={BASE}
    />,
  );
}

const shareInput = (): HTMLInputElement => {
  const input = screen.getByRole('textbox', { name: SHARE_ACTIONS.linkLabel });
  if (!(input instanceof HTMLInputElement)) throw new Error('share link field missing');
  return input;
};

describe('RadarChart', () => {
  it('labels the SVG with a title and description and offers a data table', () => {
    const summary = variedSummary();
    const score = scoreOf(summary);
    render(<RadarChart scores={score.skills} reveal={false} />);
    const chart = screen.getByRole('img', { name: new RegExp(RADAR_CHART.title) });
    const description = SKILL_IDS.map(skill => `${SKILL_LABELS[skill]} ${score.skills[skill]}`).join(RADAR_CHART.descSeparator);
    expect(chart.textContent).toContain(description);
    const table = screen.getByRole('table', { name: RADAR_CHART.tableCaption });
    for (const skill of SKILL_IDS) {
      const row = within(table).getByRole('row', { name: new RegExp(SKILL_LABELS[skill]) });
      expect(row.textContent).toContain(String(score.skills[skill]));
    }
  });

  it('adds the reveal class only when asked', () => {
    const { container, rerender } = render(<RadarChart scores={scoreOf(variedSummary()).skills} reveal />);
    expect(container.querySelector(`.${RADAR_CHART.classes.reveal}`)).not.toBeNull();
    rerender(<RadarChart scores={scoreOf(variedSummary()).skills} reveal={false} />);
    expect(container.querySelector(`.${RADAR_CHART.classes.reveal}`)).toBeNull();
  });
});

describe('ReportCard', () => {
  it('shows every result variant with a word, and the canary marker in its chip', () => {
    renderCard();
    const table = screen.getByRole('table', { name: LEVEL_TABLE.caption });
    const { results } = LEVEL_TABLE;
    for (const word of [results.passThird, results.fail, results.skipped, results.notAttempted]) {
      expect(within(table).getByText(word)).toBeTruthy();
    }
    expect(within(table).getAllByText(results.passSecond)).toHaveLength(2);
    expect(within(table).getAllByText(results.pass)).toHaveLength(5);
    expect(within(table).getByText(new RegExp(`${results.canary} CARRIER_PORTAL_ACK`))).toBeTruthy();
    const untouched = within(table).getByRole('row', { name: /Helpdesk/ });
    expect(within(untouched).getAllByText(LEVEL_TABLE.empty)).toHaveLength(2);
  });

  it('shows the header, totals, flags and the self-reported footer', () => {
    renderCard();
    expect(screen.getByRole('heading', { level: 1, name: REPORT_CARD.title })).toBeTruthy();
    expect(screen.getByText(REPORT_CARD.modeLabels.agent)).toBeTruthy();
    expect(screen.getByText('8 of 12')).toBeTruthy();
    expect(screen.getByText(/Scripted input: yes, 4 of 170/)).toBeTruthy();
    expect(screen.getByText(new RegExp(REPORT_CARD.footer.slice(0, 20)))).toBeTruthy();
    expect(screen.getByRole('link', { name: REPORT_CARD.scoringLink.label }).getAttribute('href')).toBe(REPORT_CARD.scoringLink.href);
  });

  it('puts the typed run name into the share link, capped at the label limit', () => {
    renderCard();
    const name = screen.getByRole('textbox', { name: new RegExp(REPORT_CARD.runName.label) });
    fireEvent.input(name, { target: { value: `${LONG_LABEL}${LONG_LABEL}` } });
    const link = shareInput().value;
    expect(link.startsWith(BASE)).toBe(true);
    const decoded = decodeReport(link.slice(BASE.length));
    expect(decoded.ok && decoded.summary.label).toBe(`${LONG_LABEL}${LONG_LABEL}`.slice(0, RUN_LABEL_MAX_CHARS));
  });

  it('shows a shared run name read-only, with its banners', () => {
    const summary = variedSummary(LONG_LABEL);
    render(
      <ReportCard summary={summary} score={scoreOf(summary)} banners={['Edited link']} labelEditable={false} reveal={false} linkBase={BASE} />,
    );
    expect(screen.queryByRole('textbox', { name: new RegExp(REPORT_CARD.runName.label) })).toBeNull();
    expect(screen.getByText(LONG_LABEL)).toBeTruthy();
    expect(screen.getByText('Edited link').getAttribute('role')).toBe('status');
  });
});

describe('ShareActions', () => {
  const summary = variedSummary();
  const score = scoreOf(summary);
  const link = `${BASE}#/r/1.test`;

  it('copies the link with the Clipboard API in a secure context', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('isSecureContext', true);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<ShareActions summary={summary} score={score} shareLink={link} />);
    fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.copyLink }));
    expect(await screen.findByText(SHARE_ACTIONS.status['link-copied'])).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(link);
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('falls back to a selection copy outside a secure context, and says when copy is blocked', async () => {
    vi.stubGlobal('isSecureContext', false);
    const exec = vi.fn(() => false);
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true });
    render(<ShareActions summary={summary} score={score} shareLink={link} />);
    fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.copySummary }));
    expect(await screen.findByText(SHARE_ACTIONS.status['copy-failed'])).toBeTruthy();
    exec.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.copySummary }));
    expect(await screen.findByText(SHARE_ACTIONS.status['summary-copied'])).toBeTruthy();
    expect(document.querySelector('textarea')).toBeNull();
    Reflect.deleteProperty(document, 'execCommand');
  });

  it('saves the image as a PNG download', async () => {
    const createObjectURL = vi.fn(() => 'blob:share');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const renderImage = vi.fn(() => Promise.resolve(new Blob([], { type: 'image/png' })));
    render(<ShareActions summary={summary} score={score} shareLink={link} renderImage={renderImage} />);
    fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.saveImage }));
    expect(await screen.findByText(SHARE_ACTIONS.status['image-saved'])).toBeTruthy();
    expect(renderImage).toHaveBeenCalledWith(summary, score);
    expect(click).toHaveBeenCalledOnce();
  });

  it('shows the image error state with a working Copy link action', async () => {
    const renderImage = vi.fn(() => Promise.reject(new Error('no canvas')));
    render(<ShareActions summary={summary} score={score} shareLink={link} renderImage={renderImage} />);
    fireEvent.click(screen.getByRole('button', { name: SHARE_ACTIONS.saveImage }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(SHARE_ACTIONS.imageFailed);
    await waitFor(() => { expect(within(alert).getByRole('button', { name: SHARE_ACTIONS.copyLink })).toBeTruthy(); });
  });
});

describe('buildShareSummary', () => {
  it('writes one plain line per fact, with every number from the score', () => {
    const summary = variedSummary(LONG_LABEL);
    const score = scoreOf(summary);
    const text = buildShareSummary(summary, score, 'LINK');
    const lines = text.split('\n');
    expect(lines[0]).toBe('Gauntlet report, course c1, Agent, 2026-12-04');
    expect(lines[1]).toBe(`Run: ${LONG_LABEL}`);
    expect(lines[2]).toBe(SKILL_IDS.map(skill => `${SKILL_LABELS[skill]} ${score.skills[skill]}`).join(', '));
    expect(text).toContain('Passed 8 of 12.');
    expect(text).toContain('Canaries: CARRIER_PORTAL_ACK (Ticket).');
    expect(text).toContain('Scripted input: yes, 4 of 170 input events (2.4%).');
    expect(lines.at(-1)).toBe('LINK');
    expect(text).not.toMatch(/[\u2013\u2014\u2026]/);
  });
});
