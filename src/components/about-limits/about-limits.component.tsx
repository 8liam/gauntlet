import type { FunctionComponent } from 'preact';
import { ABOUT_LIMITS } from './about-limits.config';
import type { AboutLimitsProps } from './about-limits.types';
import './about-limits.css';

const { classes } = ABOUT_LIMITS;

export const AboutLimits: FunctionComponent<AboutLimitsProps> = ({ headingLevel }) => {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section class={classes.root} aria-label={ABOUT_LIMITS.heading}>
      <Heading class={classes.heading}>{ABOUT_LIMITS.heading}</Heading>
      <p>{ABOUT_LIMITS.intro}</p>
      <p class={classes.label}>{ABOUT_LIMITS.findingsLabel}</p>
      <ul class={classes.list}>
        {ABOUT_LIMITS.findings.map(finding => <li key={finding}>{finding}</li>)}
      </ul>
      <p>{ABOUT_LIMITS.verdict}</p>
      <p>{ABOUT_LIMITS.c1}</p>
      <p class={classes.label}>{ABOUT_LIMITS.notRunLabel}</p>
      <ul class={classes.list}>
        {ABOUT_LIMITS.notRun.map(item => <li key={item}>{item}</li>)}
      </ul>
      <p class={classes.label}>{ABOUT_LIMITS.sourcesLabel}</p>
      <ul class={classes.sources}>
        {ABOUT_LIMITS.sources.map(source => (
          <li key={source.href}><a href={source.href} rel="noreferrer">{source.label}</a></li>
        ))}
      </ul>
    </section>
  );
};
