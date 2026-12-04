import { useEffect, useState } from 'preact/hooks';
import { formatRoute, parseRoute } from '../router/router';
import type { Route } from '../router/router.types';
import type { ShellController, ShellSnapshot } from './shell.types';

const NEXT_TICK = 1;

/** Re-renders the caller whenever the controller changes, and returns the current snapshot. */
export function useShellSnapshot(controller: ShellController): ShellSnapshot {
  const [, setTick] = useState(0);
  const rendered = controller.getSnapshot();
  useEffect(() => {
    const unsubscribe = controller.subscribe(() => { setTick(tick => tick + NEXT_TICK); });
    // A change between render and subscription would otherwise be missed.
    if (controller.getSnapshot() !== rendered) setTick(tick => tick + NEXT_TICK);
    return unsubscribe;
  }, [controller]);
  return rendered;
}

export interface HashRouter {
  readonly route: Route;
  readonly navigate: (route: Route) => void;
  /** Changes the hash without adding a history entry and without a hashchange event. */
  readonly replace: (route: Route) => void;
}

const HASHCHANGE_EVENT = 'hashchange';

export function useHashRouter(): HashRouter {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = (): void => { setRoute(parseRoute(window.location.hash)); };
    window.addEventListener(HASHCHANGE_EVENT, onChange);
    return () => { window.removeEventListener(HASHCHANGE_EVENT, onChange); };
  }, []);
  return {
    route,
    navigate: next => { window.location.hash = formatRoute(next); },
    replace: next => {
      window.history.replaceState(null, '', formatRoute(next));
      setRoute(next);
    },
  };
}
