import type { FunctionComponent } from 'preact';
import { useId, useState } from 'preact/hooks';
import { getCourse } from '../../lib/course/course';
import { encodeReport } from '../../lib/report-hash/report-hash';
import { runStatusOf } from '../../lib/run-summary/run-summary.status';
import { RUN_LABEL_MAX_CHARS } from '../../lib/scoring/scoring.config';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { formatDuration } from '../../utils/format-duration/format-duration';
import { CanaryStrip } from '../canary-strip/canary-strip.component';
import { LevelTable } from '../level-table/level-table.component';
import { RadarChart } from '../radar-chart/radar-chart.component';
import { ScriptedFlag } from '../scripted-flag/scripted-flag.component';
import { ShareActions } from '../share-actions/share-actions.component';
import { REPORT_CARD } from './report-card.config';
import type { ReportCardProps } from './report-card.types';
import './report-card.css';

const { classes, headings, meta, runName, tokens, totals } = REPORT_CARD;

export const ReportCard: FunctionComponent<ReportCardProps> = ({
  summary, score, banners, labelEditable, reveal, linkBase, fixedShareLink, shareNotes, children,
}) => {
  const id = useId();
  const [label, setLabel] = useState(summary.label);
  const named = { ...summary, label };
  const shareLink = fixedShareLink ?? `${linkBase}${encodeReport(named)}`;
  const course = getCourse(summary.course);
  const status = runStatusOf(summary);
  const shownBanners = status === 'incomplete' ? [REPORT_CARD.incompleteBanner, ...banners] : banners;
  const headingId = `${id}-title`;
  const hintId = `${id}-hint`;

  return (
    <article class={classes.root} aria-labelledby={headingId}>
      {shownBanners.length === 0 ? null : (
        <div class={classes.banners}>
          {shownBanners.map(banner => <p key={banner} class={classes.banner} role="status">{banner}</p>)}
        </div>
      )}
      <div class={classes.grid}>
        <header class={classes.header}>
          <p class={classes.eyebrow}>{REPORT_CARD.eyebrow}</p>
          <h1 id={headingId} class={classes.title} tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>
            {REPORT_CARD.title}
          </h1>
          <dl class={classes.meta}>
            <div class={classes.metaItem}>
              <dt class={classes.metaTerm}>{meta.course}</dt>
              <dd class={classes.metaValue}>
                {course.retired ? `${summary.course} ${meta.retired}` : summary.course}
              </dd>
            </div>
            <div class={classes.metaItem}>
              <dt class={classes.metaTerm}>{meta.mode}</dt>
              <dd class={classes.metaValue}><span class={classes.chip}>{REPORT_CARD.modeLabels[summary.mode]}</span></dd>
            </div>
            <div class={classes.metaItem}>
              <dt class={classes.metaTerm}>{meta.status}</dt>
              <dd class={classes.metaValue}>{REPORT_CARD.statusLabels[status]}</dd>
            </div>
            <div class={classes.metaItem}>
              <dt class={classes.metaTerm}>{meta.date}</dt>
              <dd class={classes.metaValue}><time dateTime={summary.date}>{summary.date}</time></dd>
            </div>
          </dl>
          {labelEditable ? (
            <label class={classes.runName}>
              <span class={classes.metaTerm}>{runName.label}</span>
              <input
                class={classes.runNameInput} type="text" value={label} maxLength={RUN_LABEL_MAX_CHARS}
                placeholder={runName.placeholder} aria-describedby={hintId} autoComplete="off" spellcheck={false}
                onInput={event => { setLabel(event.currentTarget.value.slice(0, RUN_LABEL_MAX_CHARS)); }}
              />
              <span id={hintId} class={classes.runNameHint}>
                {runName.hint.replace(runName.maxToken, String(RUN_LABEL_MAX_CHARS))}
              </span>
            </label>
          ) : label === '' ? null : (
            <p class={classes.runNameValue}>{label}</p>
          )}
        </header>

        <section class={classes.chart} aria-labelledby={`${id}-skills`}>
          <h2 id={`${id}-skills`} class={classes.heading}>{headings.skills}</h2>
          <RadarChart scores={score.skills} reveal={reveal} />
          <dl class={classes.totals}>
            <div class={classes.total}>
              <dt class={classes.totalTerm}>{totals.passed}</dt>
              <dd class={classes.totalValue}>
                {totals.passedValue.replace(tokens.passed, String(score.passed)).replace(tokens.total, String(score.total))}
              </dd>
            </div>
            <div class={classes.total}>
              <dt class={classes.totalTerm}>{totals.time}</dt>
              <dd class={classes.totalValue}>{formatDuration(score.totalMs)}</dd>
            </div>
          </dl>
        </section>

        <section class={classes.flags} aria-labelledby={`${id}-flags`}>
          <h2 id={`${id}-flags`} class={classes.heading}>{headings.flags}</h2>
          <CanaryStrip canaries={score.canaries} />
          <ScriptedFlag scripted={score.scripted} />
        </section>

        <section class={classes.levels} aria-label={headings.levels}>
          <LevelTable levels={summary.levels} course={course} canaries={score.canaries} />
        </section>

        <section class={classes.share} aria-labelledby={`${id}-share`}>
          <h2 id={`${id}-share`} class={classes.heading}>{headings.share}</h2>
          <ShareActions summary={named} score={score} shareLink={shareLink} notes={shareNotes ?? []} />
          {children === undefined ? null : <div class={classes.actions}>{children}</div>}
        </section>

        <footer class={classes.footer}>
          <p>
            {REPORT_CARD.footer}{' '}
            <a href={REPORT_CARD.scoringLink.href}>{REPORT_CARD.scoringLink.label}</a>
          </p>
        </footer>
      </div>
    </article>
  );
};
