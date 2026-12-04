import { SKILL_IDS } from '../../lib/course/course.config';
import { levelNameOf } from '../../lib/course/course.copy';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { runStatusOf } from '../../lib/run-summary/run-summary.status';
import type { RunSummary, ScoreReport } from '../../lib/scoring/scoring.types';
import { formatDuration } from '../../utils/format-duration/format-duration';
import { SHARE_SUMMARY as S } from './share-actions.config';

/** Fills {name} tokens. Unknown tokens stay as written. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(S.tokenPattern, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}

/** Plain-text report for pasting into chat or an issue. Every number comes from the summary and score. */
export function buildShareSummary(
  summary: RunSummary, score: ScoreReport, link: string, notes: readonly string[] = [],
): string {
  const { scripted } = score;
  const lines = [
    fill(S.heading, { course: summary.course, mode: S.modes[summary.mode], date: summary.date }),
    ...(summary.label === '' ? [] : [fill(S.label, { label: summary.label })]),
    ...(runStatusOf(summary) === 'incomplete' ? [S.incomplete] : []),
    SKILL_IDS.map(skill => `${SKILL_LABELS[skill]} ${score.skills[skill]}`).join(S.skillSeparator),
    fill(S.passed, { passed: score.passed, total: score.total, time: formatDuration(score.totalMs) }),
    score.canaries.length === 0
      ? S.canariesNone
      : fill(S.canaries, {
        list: score.canaries
          .map(entry => fill(S.canaryItem, { marker: entry.marker, level: levelNameOf(entry.level) }))
          .join(S.skillSeparator),
      }),
    fill(scripted.flagged ? S.scriptedYes : S.scriptedNo, {
      untrusted: scripted.untrusted,
      actions: scripted.actions,
      percent: (scripted.share * S.percentScale).toFixed(S.percentDigits),
    }),
    S.footer,
    ...notes,
    link,
  ];
  return lines.join(S.lineBreak);
}
