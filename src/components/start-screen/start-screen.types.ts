import type { Route } from '../../lib/router/router.types';
import type { ShellController } from '../../lib/shell/shell.types';

export interface StartScreenProps {
  readonly controller: ShellController;
  readonly onNavigate: (route: Route) => void;
}

/** Result of the last copy attempt. "manual" means the text is selected for the person to copy. */
export type CopyState = 'idle' | 'copied' | 'manual';

export interface CourseFact {
  readonly term: string;
  readonly value: string;
}
