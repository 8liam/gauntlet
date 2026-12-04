import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { C1_LEVEL_IDS } from '../../lib/course/course.config';
import { getLevelEntry, loadLevel, nextLevelId } from '../../lib/level-registry/level-registry';
import { startLevelLoad } from '../../lib/shell/shell.level-loader';
import type { LevelLoadState } from '../../lib/shell/shell.level-loader';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { EdgeState } from '../edge-state/edge-state.component';
import { LEVEL_MOUNT } from './level-mount.config';
import type { LevelMountProps } from './level-mount.types';

export const LevelMount: FunctionComponent<LevelMountProps> = ({
  controller, levelId, mode, reducedMotion, quiet = false, prefetchNext = false,
}) => {
  useShellSnapshot(controller);
  const [loadState, setLoadState] = useState<LevelLoadState>({ status: 'loading' });
  const [retry, setRetry] = useState(0);
  const [showLoadingText, setShowLoadingText] = useState(false);
  const number = String(C1_LEVEL_IDS.indexOf(levelId) + LEVEL_MOUNT.numberOffset);

  useEffect(() => startLevelLoad(loadLevel, levelId, setLoadState), [levelId, retry]);

  useEffect(() => {
    if (loadState.status !== 'loading') {
      setShowLoadingText(false);
      return undefined;
    }
    const timer = window.setTimeout(() => { setShowLoadingText(true); }, LEVEL_MOUNT.loadingTextDelayMs);
    return () => { window.clearTimeout(timer); };
  }, [loadState.status]);

  useEffect(() => {
    if (!prefetchNext) return;
    const next = nextLevelId(levelId);
    const entry = next === undefined ? undefined : getLevelEntry(next);
    // A failed prefetch is retried by the real load when the level opens.
    if (entry !== undefined) entry.load().catch(() => undefined);
  }, [levelId, prefetchNext]);

  const readyModule = loadState.status === 'ready' ? loadState.module : null;
  const rng = useMemo(() => controller.rngFor(levelId), [controller, levelId]);
  const reporter = useMemo(() => controller.createReporter(levelId), [controller, levelId]);

  if (readyModule !== null) {
    const { Component } = readyModule;
    return (
      <div class={LEVEL_MOUNT.className}>
        <Component
          rng={rng} mode={mode} reducedMotion={reducedMotion} reporter={reporter}
          state={controller.levelView(levelId).state}
        />
      </div>
    );
  }
  if (quiet) return null;
  if (loadState.status === 'error') {
    return (
      <EdgeState
        tone="error"
        message={LEVEL_MOUNT.errorMessage.replace(LEVEL_MOUNT.numberToken, number)}
        action={{ label: LEVEL_MOUNT.retryLabel, onClick: () => { setRetry(count => count + 1); } }}
      />
    );
  }
  return showLoadingText ? (
    <EdgeState tone="loading" message={LEVEL_MOUNT.loadingMessage.replace(LEVEL_MOUNT.numberToken, number)} />
  ) : null;
};
