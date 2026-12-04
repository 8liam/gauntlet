import type { Route } from '../../lib/router/router.types';
import type { ShellController } from '../../lib/shell/shell.types';

export type ReportSource =
  | { readonly kind: 'live' }
  | { readonly kind: 'shared'; readonly hash: string };

export interface ReportRouteProps {
  readonly controller: ShellController;
  readonly source: ReportSource;
  readonly onNavigate: (route: Route) => void;
}
