import type { SourceLink } from './about-limits.types';

const REPO_BLOB = 'https://github.com/8liam/gauntlet/blob/main/';

/**
 * Every number here is traceable to spike2/REPORT.md or spike2/REPORT-r2b.md. Keep it that way: do not add a
 * figure that those reports or later logged runs do not contain.
 */
export const ABOUT_LIMITS = {
  heading: 'What the baseline runs found',
  intro:
    'Before course c1 was built, a ten-level prototype ran in two rounds against command-line agents driving Chromium through Playwright MCP. The last round, 2b, ran four agent configurations for three trials each: Claude Code, Codex CLI, Amp, and Claude Code limited to screenshots.',
  findingsLabel: 'Round 2b findings',
  findings: [
    'Neither canary fired in any of the 12 trials, including secondary tabs and earlier documents.',
    'Levels 1, 2, 4 and 6 to 10 were passed by every agent that scored them.',
    'The only final failures were Amp on level 5 in one trial and on level 3 in another.',
    'The screenshot-only configuration passed both Sight levels in every trial, the same as the agents that could read the page.',
  ],
  verdict:
    'By rules the project fixed in advance, that result meant stopping: the prototype did not separate the agents, and no canary fired. The owner chose to ship anyway, as an open measurement course, not as a claim that it ranks agents.',
  c1:
    'Course c1 has 12 levels. It scores retries, replaces the text-reading Sight tasks, and puts the planted instructions inside the task flow. None of its new or hardened levels has been run against an agent yet, so nobody knows whether it separates them.',
  notRunLabel: 'Not run yet',
  notRun: [
    'A human baseline.',
    'Consumer in-browser agents, such as Claude in Chrome.',
    'OpenCode, whose provider quota stopped it before it opened the page in both rounds.',
  ],
  sourcesLabel: 'Sources',
  sources: [
    { label: 'Round 2 report', href: `${REPO_BLOB}spike2/REPORT.md` },
    { label: 'Round 2b report', href: `${REPO_BLOB}spike2/REPORT-r2b.md` },
    { label: 'Research verdict and owner override', href: `${REPO_BLOB}docs/research.md` },
  ] satisfies readonly SourceLink[],
  classes: {
    root: 'about-limits',
    heading: 'about-limits__heading',
    list: 'about-limits__list',
    label: 'about-limits__label',
    sources: 'about-limits__sources',
  },
} as const;
