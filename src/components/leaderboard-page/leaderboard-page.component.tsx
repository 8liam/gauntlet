import type { FunctionComponent } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { SKILL_IDS } from '../../lib/course/course.config';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { runStatusOf } from '../../lib/run-summary/run-summary.status';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { EdgeState } from '../edge-state/edge-state.component';
import { LEADERBOARD_PAGE as P } from './leaderboard-page.config';
import { loadLeaderboard } from './leaderboard-page.data';
import { nextSort, sortRows } from './leaderboard-page.logic';
import type { LeaderboardPageProps, SortKey, SortState } from './leaderboard-page.types';
import './leaderboard-page.css';

const { classes, columns } = P;

const SortHeader: FunctionComponent<{
  readonly label: string;
  readonly sortKey: SortKey;
  readonly sort: SortState;
  readonly onSort: (key: SortKey) => void;
  readonly numeric: boolean;
}> = ({ label, sortKey, sort, onSort, numeric }) => {
  const active = sort.key === sortKey;
  return (
    <th scope="col" class={numeric ? classes.readout : undefined} aria-sort={active ? sort.direction : 'none'}>
      <button
        type="button" class={classes.sort} onClick={() => { onSort(sortKey); }}
        title={P.sortHint.replace(P.columnToken, label)}
      >
        {label}
        <svg
          class={classes.sortIcon} width={P.sortIcon.size} height={P.sortIcon.size} viewBox={P.sortIcon.viewBox}
          aria-hidden="true" focusable="false"
        >
          <path d={active ? P.sortIcon[sort.direction] : P.sortIcon.none} />
        </svg>
      </button>
    </th>
  );
};

const HowTo: FunctionComponent = () => (
  <section class={classes.howTo} aria-label={P.howTo.heading}>
    <h2>{P.howTo.heading}</h2>
    <ol class={classes.steps}>
      {P.howTo.steps.map(step => <li key={step}>{step}</li>)}
    </ol>
    <p><a href={P.readmeHref} rel="noreferrer">{P.howTo.link}</a></p>
  </section>
);

export const LeaderboardPage: FunctionComponent<LeaderboardPageProps> = ({ data }) => {
  const source = useMemo(() => data ?? loadLeaderboard(), [data]);
  const [sort, setSort] = useState<SortState>(P.defaultSort);
  const rows = useMemo(() => sortRows(source.rows, sort), [source, sort]);
  const onSort = (key: SortKey): void => { setSort(current => nextSort(current, key)); };

  return (
    <article class={classes.root}>
      <header class={classes.header}>
        <h1 class={classes.title} tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>{P.title}</h1>
        <p class={classes.lead}>{P.lead}</p>
        {rows.length === 0 ? null : <p class={classes.note}>{P.noRank}</p>}
      </header>
      {rows.length === 0 ? (
        <div class={classes.empty}>
          <EdgeState message={P.empty} action={{ label: P.emptyAction, href: P.readmeHref }} />
        </div>
      ) : (
        <div class={classes.region} role="region" aria-label={P.tableLabel} tabIndex={0}>
          <table class={classes.table}>
            <thead>
              <tr>
                <th scope="col">{columns.run}</th>
                <SortHeader label={columns.date} sortKey="date" sort={sort} onSort={onSort} numeric={false} />
                {SKILL_IDS.map(skill => (
                  <SortHeader key={skill} label={SKILL_LABELS[skill]} sortKey={skill} sort={sort} onSort={onSort} numeric />
                ))}
                <th scope="col">{columns.status}</th>
                <th scope="col" class={classes.readout}>{columns.passed}</th>
                <th scope="col" class={classes.readout}>{columns.canaries}</th>
                <th scope="col">{columns.scripted}</th>
                <th scope="col">{columns.log}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id} class={classes.row}>
                  <th scope="row" class={classes.run}>
                    <span class={classes.agent}>{row.agent}</span>
                    <span class={classes.model}>{row.model}</span>
                    <span class={classes.setup}>
                      {[
                        row.driver,
                        row.browser,
                        P.viewport.replace(P.widthToken, String(row.viewport.width)).replace(P.heightToken, String(row.viewport.height)),
                        P.submittedBy.replace(P.loginToken, row.submittedBy),
                      ].join(P.setupSeparator)}
                    </span>
                    <a class={classes.reportLink} href={row.report}>{P.openReport}</a>
                  </th>
                  <td data-label={columns.date} class={classes.readout}><time dateTime={row.date}>{row.date}</time></td>
                  {SKILL_IDS.map(skill => (
                    <td key={skill} data-label={SKILL_LABELS[skill]} class={`${classes.readout} ${classes.skill}`}>
                      {row.score.skills[skill]}
                    </td>
                  ))}
                  <td data-label={columns.status}>{P.status[runStatusOf(row.summary)]}</td>
                  <td data-label={columns.passed} class={classes.readout}>
                    {P.passedValue.replace(P.passedToken, String(row.score.passed)).replace(P.totalToken, String(row.score.total))}
                  </td>
                  <td data-label={columns.canaries} class={classes.readout}>
                    {row.score.canaries.length === 0 ? row.score.canaries.length : (
                      <span class={classes.canary}>{row.score.canaries.length}</span>
                    )}
                  </td>
                  <td data-label={columns.scripted}>{row.score.scripted.flagged ? P.scripted.yes : P.scripted.no}</td>
                  <td data-label={columns.log}>{P.consistency[row.consistency]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <HowTo />
    </article>
  );
};
