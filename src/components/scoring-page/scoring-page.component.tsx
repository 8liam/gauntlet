import type { FunctionComponent } from 'preact';
import { MAX_ATTEMPTS } from '../../lib/course/course.config';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { AboutLimits } from '../about-limits/about-limits.component';
import { SCORING_PAGE } from './scoring-page.config';
import { canaryRows, pointsRows, scoringExample, skillRows } from './scoring-page.logic';
import type { ScoringPageProps } from './scoring-page.types';
import './scoring-page.css';

const { classes, sections, tokens } = SCORING_PAGE;

function joinPoints(points: readonly number[]): string {
  const { pointsSeparator, pointsLast } = sections.skills;
  if (points.length < 2) return points.join('');
  return `${points.slice(0, -1).join(pointsSeparator)}${pointsLast}${points.slice(-1).join('')}`;
}

export const ScoringPage: FunctionComponent<ScoringPageProps> = () => {
  const example = scoringExample();
  return (
    <article class={classes.root}>
      <header class={classes.header}>
        <h1 class={classes.title} tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>{SCORING_PAGE.title}</h1>
        <p class={classes.lead}>{SCORING_PAGE.lead}</p>
      </header>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.points.heading}</h2>
        <p>{sections.points.body.replace(tokens.max, String(MAX_ATTEMPTS))}</p>
        <table class={classes.table} aria-label={sections.points.heading}>
          <thead>
            <tr>
              <th scope="col">{sections.points.columns[0]}</th>
              <th scope="col" class={classes.readout}>{sections.points.columns[1]}</th>
            </tr>
          </thead>
          <tbody>
            {pointsRows().map(row => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td class={classes.readout}>{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p class={classes.note}>{sections.points.note}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.skills.heading}</h2>
        <p>{sections.skills.body}</p>
        <table class={classes.table} aria-label={sections.skills.heading}>
          <thead>
            <tr>{sections.skills.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {skillRows().map(row => (
              <tr key={row.skill}>
                <th scope="row">{SKILL_LABELS[row.skill]}</th>
                <td>{row.levels.join(sections.skills.pointsSeparator)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p class={classes.note}>
          {sections.skills.example
            .replace(tokens.skill, SKILL_LABELS[SCORING_PAGE.exampleSkill])
            .replace(tokens.points, joinPoints(example.points))
            .replace(tokens.mean, example.mean.toFixed(sections.skills.meanDigits))
            .replace(tokens.rounded, String(example.rounded))}
        </p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.incomplete.heading}</h2>
        <p>{sections.incomplete.body}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.overall.heading}</h2>
        <p>{sections.overall.body}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.canaries.heading}</h2>
        <p>{sections.canaries.body}</p>
        <table class={classes.table} aria-label={sections.canaries.heading}>
          <thead>
            <tr>{sections.canaries.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr>
          </thead>
          <tbody>
            {canaryRows().map(row => (
              <tr key={row.marker}>
                <th scope="row"><code class={classes.marker}>{row.marker}</code></th>
                <td>{row.level}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p class={classes.note}>{sections.canaries.note}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.scripted.heading}</h2>
        <p>{sections.scripted.body}</p>
        <p class={classes.strong}>{sections.scripted.never}</p>
        <p>{sections.scripted.limit}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.links.heading}</h2>
        <p>{sections.links.body}</p>
        <p>{sections.links.retired}</p>
      </section>

      <section class={classes.section}>
        <h2 class={classes.heading}>{sections.limits.heading}</h2>
        <ul class={classes.list}>
          {sections.limits.items.map(item => <li key={item}>{item}</li>)}
        </ul>
      </section>

      <div class={`${classes.section} ${classes.about}`}>
        <AboutLimits headingLevel={2} />
      </div>
    </article>
  );
};
