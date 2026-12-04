import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { C1_LEVEL_IDS } from '../../lib/course/course.config';
import { formatRoute } from '../../lib/router/router';
import { createRunStore } from '../../lib/run-store/run-store';
import { createShellController } from '../../lib/shell/shell.controller';
import { useHashRouter, useShellSnapshot } from '../../lib/shell/shell.hooks';
import { resolveRoute } from '../../lib/shell/shell.route';
import type { ShellController } from '../../lib/shell/shell.types';
import { EdgeState } from '../edge-state/edge-state.component';
import { LevelFrame } from '../level-frame/level-frame.component';
import { ReportRoute } from '../report-route/report-route.component';
import { RulerProgress } from '../ruler-progress/ruler-progress.component';
import { StartScreen } from '../start-screen/start-screen.component';
import { APP_SHELL } from './app-shell.config';
import { usePreferences, useRouteFocus } from './app-shell.hooks';
import type { AppShellProps } from './app-shell.types';
import './app-shell.css';

function createDefaultController(): ShellController {
  const controller = createShellController({
    store: createRunStore(),
    attachRecorder: recorder => recorder.attach(document),
  });
  controller.boot();
  return controller;
}

const { classes } = APP_SHELL;

export const AppShell: FunctionComponent<AppShellProps> = ({ controller: injected }) => {
  const [controller] = useState<ShellController>(() => injected ?? createDefaultController());
  const snapshot = useShellSnapshot(controller);
  const { route, navigate, replace } = useHashRouter();
  const preferences = usePreferences();
  const resolution = resolveRoute(route, snapshot.phase);
  const outletRef = useRouteFocus(formatRoute(route));

  useEffect(() => {
    if (resolution.kind === 'redirect') replace(resolution.to);
  }, [route, snapshot.phase]);

  const mode = snapshot.mode ?? 'agent';
  const current = resolution.kind === 'render' && resolution.route.name === 'level' ? resolution.route.levelId : null;

  const renderRoute = (): preact.ComponentChildren => {
    if (resolution.kind === 'redirect') return null;
    const target = resolution.route;
    switch (target.name) {
      case 'start':
        return <StartScreen controller={controller} onNavigate={navigate} />;
      case 'level':
        return (
          <LevelFrame
            key={target.levelId} controller={controller} levelId={target.levelId} mode={mode}
            reducedMotion={preferences.reducedMotion} onNavigate={navigate}
          />
        );
      case 'report':
        return <ReportRoute controller={controller} source={{ kind: 'live' }} onNavigate={navigate} />;
      case 'shared-report':
        return <ReportRoute controller={controller} source={{ kind: 'shared', hash: target.hash }} onNavigate={navigate} />;
      case 'scoring':
      case 'leaderboard':
        return <EdgeState routeHeading message={APP_SHELL.placeholderMessage} action={{ label: APP_SHELL.startLabel, href: APP_SHELL.startHref }} />;
      case 'unknown':
        return <EdgeState routeHeading message={APP_SHELL.unknownMessage} action={{ label: APP_SHELL.startLabel, href: APP_SHELL.startHref }} />;
    }
  };

  return (
    <>
      <a
        class={classes.skip} href={`#${APP_SHELL.outletId}`}
        onClick={event => { event.preventDefault(); outletRef.current?.focus(); }}
      >
        {APP_SHELL.skipLinkLabel}
      </a>
      <header class={classes.header}>
        <a class={classes.wordmark} href={APP_SHELL.startHref}>{APP_SHELL.title}</a>
        {snapshot.phase === 'none' ? null : (
          <RulerProgress
            ticks={C1_LEVEL_IDS.map(id => ({ id, status: controller.tickStatus(id), current: id === current }))}
          />
        )}
        <nav class={classes.nav} aria-label={APP_SHELL.navLabel}>
          <a href={APP_SHELL.scoringHref}>{APP_SHELL.scoringLabel}</a>
          <a href={APP_SHELL.leaderboardHref}>{APP_SHELL.leaderboardLabel}</a>
        </nav>
        <div class={classes.controls}>
          <label class={classes.toggle}>
            <input
              type="checkbox" checked={preferences.reducedMotion} disabled={preferences.systemReducedMotion}
              onChange={event => { preferences.setMotionForced(event.currentTarget.checked); }}
            />
            {APP_SHELL.reducedMotionLabel}
          </label>
          <button type="button" class="button button--secondary" onClick={preferences.cycleTheme}>
            {APP_SHELL.themeLabel.replace(APP_SHELL.themeToken, preferences.theme)}
          </button>
        </div>
      </header>
      <main id={APP_SHELL.outletId} class={classes.outlet} tabIndex={-1} ref={outletRef}>
        {renderRoute()}
      </main>
      <div class={classes.live} role="status" aria-live="polite">
        <span key={snapshot.announcement.id}>{snapshot.announcement.text}</span>
      </div>
    </>
  );
};
