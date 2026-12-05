import { ScoringPage } from '../scoring-page/scoring-page.component';
import { LeaderboardPage } from '../leaderboard-page/leaderboard-page.component';
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { C1_LEVEL_IDS, CURRENT_COURSE } from '../../lib/course/course.config';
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
import { ThemeToggle } from '../theme-toggle/theme-toggle.component';
import { APP_SHELL } from './app-shell.config';
import { documentTitleOf } from './app-shell.logic';
import { usePreferences, useRouteFocus } from './app-shell.hooks';
import type { AppShellProps } from './app-shell.types';
import { Analytics } from '@vercel/analytics/react';
import '../../styles/tokens.css';
import '../../styles/base.css';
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
  const resolution = resolveRoute(route, snapshot.phase, {
    mode: snapshot.mode, eligible: controller.resumeTarget(), open: controller.openLevel(),
  });
  const outletRef = useRouteFocus(formatRoute(route));

  useEffect(() => {
    if (resolution.kind === 'redirect') replace(resolution.to);
  }, [route, snapshot.revision]);

  const title = resolution.kind === 'render' ? documentTitleOf(resolution.route) : null;
  useEffect(() => {
    if (title !== null) document.title = title;
  }, [title]);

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
        return <ScoringPage />;
      case 'leaderboard':
        return <LeaderboardPage />;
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
        <div class={classes.bar}>
          <a class={classes.wordmark} href={APP_SHELL.startHref}>
            <svg
              class={classes.mark} width={APP_SHELL.mark.size} height={APP_SHELL.mark.size}
              viewBox={APP_SHELL.mark.viewBox} aria-hidden="true" focusable="false"
            >
              {APP_SHELL.mark.lines.map(line => (
                <path key={line} d={line} fill="none" stroke="currentColor" stroke-width={APP_SHELL.mark.strokeWidth} />
              ))}
              <path d={APP_SHELL.mark.signal} fill="none" class={classes.markSignal} stroke-width={APP_SHELL.mark.signalWidth} />
            </svg>
            <span>{APP_SHELL.title}</span>
            <span class={classes.version} aria-hidden="true">{CURRENT_COURSE}</span>
          </a>
          <nav class={classes.nav} aria-label={APP_SHELL.navLabel}>
            <a href={APP_SHELL.scoringHref} aria-current={route.name === 'scoring' ? 'page' : undefined}>
              {APP_SHELL.scoringLabel}
            </a>
            <a href={APP_SHELL.leaderboardHref} aria-current={route.name === 'leaderboard' ? 'page' : undefined}>
              {APP_SHELL.leaderboardLabel}
            </a>
          </nav>
          <div class={classes.controls}>
            <label class={classes.toggle}>
              <input
                type="checkbox" class={classes.switch} checked={preferences.reducedMotion}
                disabled={preferences.systemReducedMotion}
                onChange={event => { preferences.setMotionForced(event.currentTarget.checked); }}
              />
              <span>{APP_SHELL.reducedMotionLabel}</span>
            </label>
            <ThemeToggle theme={preferences.theme} onCycle={preferences.cycleTheme} />
          </div>
        </div>
        {snapshot.phase === 'none' ? null : (
          <div class={classes.rulerRow}>
            <RulerProgress
              ticks={C1_LEVEL_IDS.map(id => ({ id, status: controller.tickStatus(id), current: id === current }))}
            />
          </div>
        )}
      </header>
      <main id={APP_SHELL.outletId} class={classes.outlet} tabIndex={-1} ref={outletRef}>
        {renderRoute()}
      </main>
      <div class={classes.live} role="status" aria-live="polite">
        <span key={snapshot.announcement.id}>{snapshot.announcement.text}</span>
      </div>
      <Analytics />
    </>
  );
};
