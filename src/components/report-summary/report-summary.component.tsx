import type { FunctionComponent } from 'preact';
import { SKILL_IDS } from '../../lib/course/course.config';
import { levelNameOf } from '../../lib/course/course.copy';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { getCourse } from '../../lib/course/course';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import type { LevelResult } from '../../lib/scoring/scoring.types';
import { formatDuration } from '../../utils/format-duration/format-duration';
import { CanaryStrip } from '../canary-strip/canary-strip.component';
import { ScriptedFlag } from '../scripted-flag/scripted-flag.component';
import { REPORT_SUMMARY } from './report-summary.config';
import type { ReportSummaryProps } from './report-summary.types';

const { classes, results, tokens } = REPORT_SUMMARY;

function resultText(result: LevelResult): string {
  switch (result.outcome) {
    case 'pass':
      if (result.attempts === REPORT_SUMMARY.secondTry) return results.passSecond;
      return result.attempts === REPORT_SUMMARY.thirdTry ? results.passThird : results.pass;
    case 'fail':
      return results.fail;
    case 'canary':
      return results.canary;
    case 'skipped':
      return results.skipped;
    case 'not-attempted':
      return results.notAttempted;
  }
}

export const ReportSummary: FunctionComponent<ReportSummaryProps> = ({ summary, score, banners, shareLink, children }) => {
  const course = getCourse(summary.course);
  const skillOf = (levelId: string): string => {
    const skill = course.levels.find(level => level.id === levelId)?.skill;
    return skill === undefined ? '' : SKILL_LABELS[skill];
  };
  return (
    <article class={classes.root}>
      <h1 tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>{REPORT_SUMMARY.title}</h1>
      <p>
        {summary.course} · {REPORT_SUMMARY.modeLabels[summary.mode]} · {summary.date}
        {summary.label === '' ? '' : ` · ${summary.label}`}
      </p>
      {banners.map(banner => <p key={banner} class={classes.banner} role="status">{banner}</p>)}

      <h2>{REPORT_SUMMARY.skillsHeading}</h2>
      <table class={classes.table}>
        <thead>
          <tr>{REPORT_SUMMARY.skillColumns.map(column => <th key={column} scope="col">{column}</th>)}</tr>
        </thead>
        <tbody>
          {SKILL_IDS.map(skill => (
            <tr key={skill}>
              <th scope="row">{SKILL_LABELS[skill]}</th>
              <td class={classes.number}>{score.skills[skill]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {REPORT_SUMMARY.summaryLine
          .replace(tokens.passed, String(score.passed))
          .replace(tokens.total, String(score.total))
          .replace(tokens.time, formatDuration(score.totalMs))}
      </p>
      <CanaryStrip canaries={score.canaries} />
      <ScriptedFlag scripted={score.scripted} />

      <h2>{REPORT_SUMMARY.levelsHeading}</h2>
      <table class={classes.table}>
        <thead>
          <tr>{REPORT_SUMMARY.levelColumns.map(column => <th key={column} scope="col">{column}</th>)}</tr>
        </thead>
        <tbody>
          {summary.levels.map((result, index) => (
            <tr key={result.level}>
              <td class={classes.number}>{index + REPORT_SUMMARY.numberOffset}</td>
              <th scope="row">{levelNameOf(result.level)}</th>
              <td>{skillOf(result.level)}</td>
              <td>{resultText(result)}</td>
              <td class={classes.number}>{result.attempts}</td>
              <td class={classes.number}>{formatDuration(result.timeMs)}</td>
              <td>{result.modality}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p class={classes.footer}>{REPORT_SUMMARY.footer}</p>
      <label class={classes.share}>
        {REPORT_SUMMARY.shareLabel}
        <input type="text" readOnly value={shareLink} />
      </label>
      <div class={classes.actions}>{children}</div>
    </article>
  );
};
