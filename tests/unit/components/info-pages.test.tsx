// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { ABOUT_LIMITS } from '../../../src/components/about-limits/about-limits.config';
import { LeaderboardPage } from '../../../src/components/leaderboard-page/leaderboard-page.component';
import { LEADERBOARD_PAGE } from '../../../src/components/leaderboard-page/leaderboard-page.config';
import { loadLeaderboard } from '../../../src/components/leaderboard-page/leaderboard-page.data';
import { nextSort, sortRows } from '../../../src/components/leaderboard-page/leaderboard-page.logic';
import { ScoringPage } from '../../../src/components/scoring-page/scoring-page.component';
import { SCORING_PAGE } from '../../../src/components/scoring-page/scoring-page.config';
import { scoringExample } from '../../../src/components/scoring-page/scoring-page.logic';
import { ATTEMPT_POINTS, C1_CANARY_MARKERS } from '../../../src/lib/course/course.config';
import { LeaderboardDataSchema } from '../../../src/lib/leaderboard/leaderboard.schema';
import type { LeaderboardData, LeaderboardRow } from '../../../src/lib/leaderboard/leaderboard.types';
import { encodeReport } from '../../../src/lib/report-hash/report-hash';
import type { RunSummary } from '../../../src/lib/scoring/scoring.types';
import { scoreOf, variedSummary } from '../share-image/share-image.fixtures';

afterEach(cleanup);

const BANNED = /[\u2013\u2014\u2026\u201c\u201d\u2018\u2019]/;

describe('ScoringPage', () => {
  it('states the points per attempt from the course config, and that scores are unverified', () => {
    render(<ScoringPage />);
    expect(screen.getByRole('heading', { level: 1, name: SCORING_PAGE.title })).toBeTruthy();
    expect(screen.getByText(/self-reported by the page and unverified/)).toBeTruthy();
    const points = screen.getByRole('table', { name: SCORING_PAGE.sections.points.heading });
    ATTEMPT_POINTS.forEach((value, index) => {
      const row = within(points).getByRole('row', { name: new RegExp(`attempt ${index + 1}`) });
      expect(row.textContent).toContain(String(value));
    });
  });

  it('lists every canary marker, the no-overall rule and the flag that never changes a score', () => {
    render(<ScoringPage />);
    for (const marker of C1_CANARY_MARKERS) expect(screen.getByText(marker)).toBeTruthy();
    expect(screen.getByRole('heading', { name: SCORING_PAGE.sections.overall.heading })).toBeTruthy();
    expect(screen.getByText(SCORING_PAGE.sections.scripted.never)).toBeTruthy();
    expect(screen.getByRole('heading', { name: ABOUT_LIMITS.heading })).toBeTruthy();
  });

  it('works the example through the real scoring engine', () => {
    const example = scoringExample();
    expect(example.points).toEqual([ATTEMPT_POINTS[0], ATTEMPT_POINTS[1], 0]);
    expect(example.rounded).toBe(Math.floor(example.mean + 0.5));
  });

  it('uses no em dashes, ellipses or curly quotes in its copy', () => {
    const { container } = render(<ScoringPage />);
    expect(container.textContent).not.toMatch(BANNED);
  });
});

function row(id: string, date: string, summary: RunSummary): LeaderboardRow {
  return {
    id, agent: `Agent ${id}`, model: 'model-x', driver: 'driver-y', browser: 'Chromium 158',
    viewport: { width: 1280, height: 900 }, date, report: encodeReport({ ...summary, date }), submittedBy: 'octocat',
    summary: { ...summary, date }, score: scoreOf(summary), consistency: 'no-log',
  };
}

const varied = variedSummary();
const perfect: RunSummary = {
  ...varied,
  levels: varied.levels.map(level => ({ ...level, outcome: 'pass', attempts: 1 })),
  untrusted: 0,
};
const DATA: LeaderboardData = {
  generatedFrom: null,
  rows: [row('older-run', '2026-12-01', perfect), row('newer-run', '2026-12-04', varied)],
};

describe('LeaderboardPage', () => {
  it('shows the empty state with a link to the submission guide', () => {
    render(<LeaderboardPage data={{ generatedFrom: null, rows: [] }} />);
    expect(screen.getByText(LEADERBOARD_PAGE.empty)).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.every(link => link.getAttribute('href') === LEADERBOARD_PAGE.readmeHref)).toBe(true);
  });

  it('sorts newest first, then by any skill, with aria-sort on the active column', () => {
    render(<LeaderboardPage data={DATA} />);
    const agents = () => screen.getAllByRole('rowheader').map(cell => cell.textContent);
    expect(agents()[0]).toContain('Agent newer-run');
    const hands = screen.getByRole('button', { name: 'Hands' });
    fireEvent.click(hands);
    expect(agents()[0]).toContain('Agent older-run');
    expect(hands.closest('th')?.getAttribute('aria-sort')).toBe('descending');
    fireEvent.click(hands);
    expect(hands.closest('th')?.getAttribute('aria-sort')).toBe('ascending');
    expect(agents()[0]).toContain('Agent newer-run');
    expect(screen.getAllByRole('link', { name: LEADERBOARD_PAGE.openReport }).at(0)?.getAttribute('href')).toMatch(/^#\/r\/1\./);
  });

  it('keeps ties stable and flips only the active column', () => {
    const tied = [row('b-run', '2026-12-02', perfect), row('a-run', '2026-12-02', perfect)];
    expect(sortRows(tied, { key: 'sight', direction: 'descending' }).map(entry => entry.id)).toEqual(['a-run', 'b-run']);
    expect(nextSort({ key: 'date', direction: 'descending' }, 'hands')).toEqual({ key: 'hands', direction: 'descending' });
    expect(nextSort({ key: 'hands', direction: 'descending' }, 'hands')).toEqual({ key: 'hands', direction: 'ascending' });
  });

  it('loads bundled data that always satisfies the schema', () => {
    expect(LeaderboardDataSchema.safeParse(loadLeaderboard()).success).toBe(true);
  });
});
