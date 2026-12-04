export type EdgeStateTone = 'neutral' | 'loading' | 'error';

export type EdgeStateAction =
  | { readonly label: string; readonly href: string }
  | { readonly label: string; readonly onClick: () => void };

export interface EdgeStateProps {
  readonly message: string;
  readonly tone?: EdgeStateTone;
  readonly action?: EdgeStateAction;
  /** Marks the message as the page heading (an h1) that takes focus on a route change. */
  readonly routeHeading?: boolean;
}
