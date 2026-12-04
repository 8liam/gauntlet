import type { FunctionComponent } from 'preact';
import type { Mode } from '../../lib/course/course.types';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { FIRST_LEVEL_ID } from '../../lib/shell/shell.config';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { START_SCREEN } from './start-screen.config';
import type { StartScreenProps } from './start-screen.types';

const { classes } = START_SCREEN;

export const StartScreen: FunctionComponent<StartScreenProps> = ({ controller, onNavigate }) => {
  const snapshot = useShellSnapshot(controller);

  const begin = (mode: Mode): void => {
    controller.startRun(mode);
    onNavigate({ name: 'level', levelId: FIRST_LEVEL_ID });
  };
  const resume = (): void => {
    const target = controller.resumeTarget();
    onNavigate(target === null ? { name: 'report' } : { name: 'level', levelId: target });
  };

  return (
    <div class={classes.root}>
      <h1 tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>{START_SCREEN.title}</h1>
      <p>{START_SCREEN.rule}</p>
      {snapshot.notice === 'discarded' ? <p class={classes.notice} role="status">{START_SCREEN.discardedNotice}</p> : null}
      {snapshot.phase === 'none' ? (
        <div class={classes.actions}>
          <button type="button" class={classes.primary} onClick={() => { begin('agent'); }}>
            {START_SCREEN.startLabel}
          </button>
          <p>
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
      )}
    </div>
  );
};
