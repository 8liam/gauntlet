import type { AttemptState } from '../level-registry/level-registry.types';
import { SHELL_COPY } from './shell.copy.config';

/** The feedback line for a level state, or null while nothing has been attempted. Never says why a level is locked. */
export function formatFeedback(state: AttemptState, attemptsAllowed: number): string | null {
  if (state.status === 'passed') return SHELL_COPY.pass;
  if (state.status === 'locked') return SHELL_COPY.noAttemptsLeft;
  if (state.attemptsLeft >= attemptsAllowed) return null;
  return state.attemptsLeft === 1
    ? SHELL_COPY.attemptsLeftOne
    : SHELL_COPY.attemptsLeftMany.replace(SHELL_COPY.countToken, String(state.attemptsLeft));
}
