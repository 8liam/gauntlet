import type { Route } from '../../lib/router/router.types';
import type { ShellController } from '../../lib/shell/shell.types';

export interface StartScreenProps {
  readonly controller: ShellController;
  readonly onNavigate: (route: Route) => void;
}
