import type { FunctionComponent } from 'preact';
import { C1_LEVEL_IDS, CURRENT_COURSE, MAX_ATTEMPTS } from '../../lib/course/course.config';
import { SKILL_LABELS } from '../../lib/course/course.copy.config';
import type { Mode } from '../../lib/course/course.types';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { FIRST_LEVEL_ID } from '../../lib/shell/shell.config';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { START_SCREEN } from './start-screen.config';
import { useCopyText } from './start-screen.hooks';
import type { CourseFact, StartScreenProps } from './start-screen.types';
import './start-screen.css';

const { classes, agent, facts, copyIcon, ids } = START_SCREEN;

/** The page address without any route, built at runtime so every deployment points at itself. */
function siteAddress(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

function courseFacts(): readonly CourseFact[] {
  const { tokens } = facts;
  return [
    { term: facts.levels.term, value: facts.levels.value.replace(tokens.levels, String(C1_LEVEL_IDS.length)) },
    { term: facts.skills.term, value: facts.skills.value.replace(tokens.skills, String(Object.keys(SKILL_LABELS).length)) },
    { term: facts.attempts.term, value: facts.attempts.value.replace(tokens.attempts, String(MAX_ATTEMPTS)) },
    facts.time,
    facts.scoring,
  ];
}

export const StartScreen: FunctionComponent<StartScreenProps> = ({ controller, onNavigate }) => {
  const snapshot = useShellSnapshot(controller);
  const copier = useCopyText();
  const instruction = agent.instruction.replace(agent.urlToken, siteAddress());

  const begin = (mode: Mode): void => {
    controller.startRun(mode);
    onNavigate({ name: 'level', levelId: FIRST_LEVEL_ID });
  };
  const resume = (): void => {
    const target = controller.resumeTarget();
    onNavigate(target === null ? { name: 'report' } : { name: 'level', levelId: target });
  };
  const copyStatus = copier.state === 'copied' ? agent.copied : copier.state === 'manual' ? agent.manual : '';

  return (
    <div class={classes.root}>
      <section class={classes.hero}>
        <p class={classes.eyebrow}>{START_SCREEN.eyebrow.replace(START_SCREEN.courseToken, CURRENT_COURSE)}</p>
        <h1 class={classes.title} tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>{START_SCREEN.title}</h1>
        <p class={classes.lead}>{START_SCREEN.lead}</p>
        <p class={classes.rule}>{START_SCREEN.rule}</p>
        {snapshot.notice === 'discarded' ? <p class={classes.notice} role="status">{START_SCREEN.discardedNotice}</p> : null}
        {snapshot.phase === 'none' ? (
          <div class={classes.actions}>
            <button type="button" class={classes.primary} onClick={() => { begin('agent'); }}>
              {START_SCREEN.startLabel}
            </button>
            <p class={classes.human}>
              {START_SCREEN.humanPrompt}{' '}
              <button type="button" class={classes.link} onClick={() => { begin('human'); }}>
                {START_SCREEN.humanLabel}
              </button>
            </p>
          </div>
        ) : (
          <div class={classes.actions}>
            <p class={classes.notice}>
              {snapshot.phase === 'active' ? START_SCREEN.activeNotice : START_SCREEN.finishedNotice}
            </p>
            <div class={classes.human}>
              {snapshot.phase === 'active' ? (
                <button type="button" class={classes.primary} onClick={resume}>{START_SCREEN.resumeLabel}</button>
              ) : (
                <button type="button" class={classes.primary} onClick={() => { onNavigate({ name: 'report' }); }}>
                  {START_SCREEN.reportLabel}
                </button>
              )}
              <button type="button" class={classes.secondary} onClick={() => { controller.resetRun(); }}>
                {START_SCREEN.restartLabel}
              </button>
            </div>
          </div>
        )}
      </section>
      <section class={classes.agent} aria-labelledby={ids.agentHeading}>
        <p class={classes.agentTab} aria-hidden="true">{agent.tab}</p>
        <h2 class={classes.agentHeading} id={ids.agentHeading}>{agent.heading}</h2>
        <p class={classes.agentBody}>{agent.body}</p>
        <p class={classes.agentInstruction} id={ids.instruction} ref={copier.targetRef}>{instruction}</p>
        <div class={classes.agentFooter}>
          <button
            type="button" class={classes.copy} aria-describedby={ids.instruction}
            onClick={() => { copier.copy(instruction); }}
          >
            <svg
              class={classes.copyIcon} width={copyIcon.size} height={copyIcon.size} viewBox={copyIcon.viewBox}
              aria-hidden="true" focusable="false"
            >
              {copyIcon.paths.map(d => (
                <path key={d} d={d} fill="none" stroke="currentColor" stroke-width={copyIcon.strokeWidth} stroke-linejoin="round" />
              ))}
            </svg>
            {agent.copyLabel}
          </button>
          <p class={classes.copyStatus} role="status">{copyStatus}</p>
        </div>
      </section>
      <dl class={classes.facts} aria-label={facts.label}>
        {courseFacts().map(fact => (
          <div key={fact.term} class={classes.fact}>
            <dt class={classes.factTerm}>{fact.term}</dt>
            <dd class={classes.factValue}>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
