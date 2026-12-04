import type { FunctionComponent } from 'preact';
import { APP_SHELL } from './app-shell.config';
import type { AppShellProps } from './app-shell.types';

export const AppShell: FunctionComponent<AppShellProps> = ({ children }) => (
  <main id={APP_SHELL.outletId}>{children}</main>
);
