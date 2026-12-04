import type { LevelId } from '../course/course.types';
import type { LevelModule } from '../level-registry/level-registry.types';

export type LevelLoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly module: LevelModule }
  | { readonly status: 'error' };

export type LoadLevel = (id: LevelId) => Promise<LevelModule | undefined>;

/**
 * Starts a load and reports its result. The returned function cancels it, so a result that arrives after the route
 * changed is dropped and cannot replace the level now on screen.
 */
export function startLevelLoad(
  load: LoadLevel,
  id: LevelId,
  report: (state: LevelLoadState) => void,
): () => void {
  let cancelled = false;
  report({ status: 'loading' });
  load(id).then(
    module => {
      if (cancelled) return;
      report(module === undefined ? { status: 'error' } : { status: 'ready', module });
    },
    () => {
      if (!cancelled) report({ status: 'error' });
    },
  );
  return () => { cancelled = true; };
}
