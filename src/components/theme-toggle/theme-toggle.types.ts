import type { ThemeChoice } from '../app-shell/app-shell.types';

export interface ThemeToggleProps {
  readonly theme: ThemeChoice;
  readonly onCycle: () => void;
}

export interface ThemeIcon {
  /** SVG path data, drawn as 1.5 px hairline strokes in a 20 by 20 box. */
  readonly paths: readonly string[];
  /** Optional filled path, for the half disc of the system icon. */
  readonly fill?: string;
}
