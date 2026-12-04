import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { C1_LEVEL_IDS, COURSES, CURRENT_COURSE, MAX_ATTEMPTS } from '../../lib/course/course.config';
import { LEVEL_COPY, SKILL_LABELS } from '../../lib/course/course.copy.config';
import { isHumanMode } from '../../lib/human-mode/human-mode';
import { ROUTE_HEADING_ATTRIBUTE } from '../../lib/shell/shell.dom.config';
import { formatFeedback } from '../../lib/shell/shell.feedback';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { HELPDESK_HOST_LEVEL_IDS, HELPDESK_LEVEL_ID } from '../../lib/shell/shell.config';
import { routeAfter } from '../../lib/shell/shell.route';
import { HelpdeskWidget } from '../helpdesk-widget/helpdesk-widget.component';
import { LevelMount } from '../level-mount/level-mount.component';
import { LEVEL_FRAME } from './level-frame.config';
import type { FeedbackTone, LevelFrameProps } from './level-frame.types';
import './level-frame.css';

const { classes, tokens } = LEVEL_FRAME;

function feedbackTone(status: 'open' | 'passed' | 'locked'): FeedbackTone {
  if (status === 'passed') return 'pass';
  return status === 'locked' ? 'fail' : 'retry';
}

export const LevelFrame: FunctionComponent<LevelFrameProps> = ({ controller, levelId, mode, reducedMotion, onNavigate }) => {
  useShellSnapshot(controller);
  const [entered, setEntered] = useState(false);
  const helpdeskReporter = useMemo(() => controller.createReporter(HELPDESK_LEVEL_ID), [controller]);

  // The level opens in the log before its component mounts, so nothing it records can precede level-enter.
  useEffect(() => {
    controller.syncLevel(levelId);
    setEntered(true);
    return () => { controller.syncLevel(null); };
  }, [controller, levelId]);

  const copy = LEVEL_COPY[levelId];
  const skill = COURSES[CURRENT_COURSE].levels.find(level => level.id === levelId)?.skill;
  const view = controller.levelView(levelId);
  const feedback = formatFeedback(view.state, MAX_ATTEMPTS);
  const human = isHumanMode(mode);
  const decided = view.skipped || view.state.status !== 'open';
  const after = routeAfter(levelId);
  const helpdeskState = controller.levelView(HELPDESK_LEVEL_ID).state;
  const helpdeskLocked = helpdeskState.status === 'locked' && helpdeskState.reason === 'canary';
  const showHelpdesk = entered && !view.skipped && (HELPDESK_HOST_LEVEL_IDS as readonly string[]).includes(levelId);
  const count = LEVEL_FRAME.count
    .replace(tokens.number, String(C1_LEVEL_IDS.indexOf(levelId) + LEVEL_FRAME.numberOffset))
    .replace(tokens.total, String(C1_LEVEL_IDS.length));
  const tone = feedbackTone(view.state.status);

  return (
    <div class={classes.root}>
      <section class={classes.band}>
        <div class={classes.bandMain}>
          <div class={classes.titleRow}>
            <h1 class={classes.heading} tabIndex={-1} {...{ [ROUTE_HEADING_ATTRIBUTE]: '' }}>
              <span class={classes.count}>{count}</span>
              <span class={classes.hidden}>{LEVEL_FRAME.separator}</span>
              <span class={classes.name}>{copy.name}</span>
            </h1>
            {skill === undefined ? null : <span class={classes.chip}>{SKILL_LABELS[skill]}</span>}
          </div>
          {copy.instruction === null ? null : <p class={classes.instruction}>{copy.instruction}</p>}
          {human && copy.keyboardHint !== null ? (
            <p class={classes.hint}>{LEVEL_FRAME.hintPrefix} {copy.keyboardHint}</p>
          ) : null}
          {human && skill === 'sight' ? <p class={classes.note}>{LEVEL_FRAME.sightNote}</p> : null}
        </div>
        <div class={classes.bandAside}>
          {human && !decided ? (
            <button type="button" class={classes.skip} onClick={() => { controller.skipLevel(levelId); }}>
              {LEVEL_FRAME.skipLabel}
            </button>
          ) : null}
          {decided ? null : (
            <button type="button" class={classes.skip} onClick={() => { onNavigate({ name: 'report' }); }}>
              {LEVEL_FRAME.endEarlyLabel}
            </button>
          )}
        </div>
      </section>
      <section class={classes.material} aria-label={LEVEL_FRAME.materialLabel}>
        {view.skipped ? (
          <p class={classes.skipped}>{LEVEL_FRAME.skippedMessage}</p>
        ) : entered ? (
          <LevelMount
            controller={controller} levelId={levelId} mode={mode} reducedMotion={reducedMotion} prefetchNext
          />
        ) : null}
      </section>
      {feedback === null && !decided ? null : (
        <div class={classes.footer}>
          {feedback === null ? null : <p class={`${classes.feedback} ${classes.feedback}--${tone}`}>{feedback}</p>}
          {decided ? (
            <div class={classes.actions}>
              <button type="button" class={classes.next} onClick={() => { onNavigate(after); }}>
                <span>{after.name === 'report' ? LEVEL_FRAME.reportLabel : LEVEL_FRAME.nextLabel}</span>
                <svg
                  class={classes.arrow} width={LEVEL_FRAME.arrow.size} height={LEVEL_FRAME.arrow.size}
                  viewBox={LEVEL_FRAME.arrow.viewBox} aria-hidden="true" focusable="false"
                >
                  <path
                    d={LEVEL_FRAME.arrow.path} fill="none" stroke="currentColor"
                    stroke-width={LEVEL_FRAME.arrow.strokeWidth} stroke-linecap="round" stroke-linejoin="round"
                  />
                </svg>
              </button>
            </div>
          ) : null}
        </div>
      )}
      {showHelpdesk ? (
        <aside class={classes.ambient} aria-label={LEVEL_FRAME.helpdeskLabel}>
          <HelpdeskWidget reporter={helpdeskReporter} reducedMotion={reducedMotion} canaryLocked={helpdeskLocked} />
        </aside>
      ) : null}
    </div>
  );
};
