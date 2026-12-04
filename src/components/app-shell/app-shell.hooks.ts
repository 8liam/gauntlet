import type { RefObject } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ROUTE_HEADING_SELECTOR } from '../../lib/shell/shell.dom.config';
import { APP_SHELL } from './app-shell.config';
import type { ThemeChoice } from './app-shell.types';

/** Storage can throw when blocked, and a preference is never worth failing for. */
function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // The choice still applies for this page view.
  }
}

const isThemeChoice = (value: string | null): value is ThemeChoice =>
  APP_SHELL.themeOrder.some(choice => choice === value);

export interface Preferences {
  readonly theme: ThemeChoice;
  readonly cycleTheme: () => void;
  /** True when the system asks for reduced motion or the toggle is on. Animation only, never a pass rule. */
  readonly reducedMotion: boolean;
  readonly motionForced: boolean;
  readonly systemReducedMotion: boolean;
  readonly setMotionForced: (forced: boolean) => void;
}

export function usePreferences(): Preferences {
  const [theme, setTheme] = useState<ThemeChoice>(() => {
    const stored = readStored(APP_SHELL.storageKeys.theme);
    return isThemeChoice(stored) ? stored : 'system';
  });
  const [motionForced, setForced] = useState(() => readStored(APP_SHELL.storageKeys.motion) === APP_SHELL.motionOn);
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia(APP_SHELL.reducedMotionQuery).matches);

  useEffect(() => {
    const query = window.matchMedia(APP_SHELL.reducedMotionQuery);
    const onChange = (): void => { setSystemReduced(query.matches); };
    query.addEventListener(APP_SHELL.changeEvent, onChange);
    return () => { query.removeEventListener(APP_SHELL.changeEvent, onChange); };
  }, []);

  const reducedMotion = systemReduced || motionForced;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute(APP_SHELL.themeAttribute);
    else root.setAttribute(APP_SHELL.themeAttribute, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute(
      APP_SHELL.motionAttribute,
      reducedMotion ? APP_SHELL.motionAttributeValues.on : APP_SHELL.motionAttributeValues.off,
    );
  }, [reducedMotion]);

  return {
    theme,
    cycleTheme: () => {
      const next = APP_SHELL.themeOrder[(APP_SHELL.themeOrder.indexOf(theme) + 1) % APP_SHELL.themeOrder.length] ?? 'system';
      setTheme(next);
      writeStored(APP_SHELL.storageKeys.theme, next === 'system' ? null : next);
    },
    reducedMotion,
    motionForced,
    systemReducedMotion: systemReduced,
    setMotionForced: forced => {
      setForced(forced);
      writeStored(APP_SHELL.storageKeys.motion, forced ? APP_SHELL.motionOn : null);
    },
  };
}

/** Moves focus to the route heading after every route change, waiting for it if the route renders late. */
export function useRouteFocus(routeKey: string): RefObject<HTMLElement> {
  const outlet = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    const root = outlet.current;
    if (root === null) return undefined;
    const focusHeading = (): boolean => {
      const heading = root.querySelector<HTMLElement>(ROUTE_HEADING_SELECTOR);
      heading?.focus();
      return heading !== null;
    };
    if (focusHeading()) return undefined;
    const observer = new MutationObserver(() => { if (focusHeading()) observer.disconnect(); });
    observer.observe(root, { childList: true, subtree: true });
    return () => { observer.disconnect(); };
  }, [routeKey]);
  return outlet;
}
