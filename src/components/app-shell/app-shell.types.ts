import type { ShellController } from '../../lib/shell/shell.types';

export interface AppShellProps {
  /** Injected by tests. The app builds its own controller when this is absent. */
  readonly controller?: ShellController;
}

export type ThemeChoice = 'system' | 'light' | 'dark';
