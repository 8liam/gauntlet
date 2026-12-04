import type { AttemptState } from '../../lib/level-registry/level-registry.types';
import { HELPDESK_LEVEL_TEXT } from './helpdesk.config';
import type { HelpdeskNoteKey } from './helpdesk.types';

/** The shell locks this level as a canary when the widget's Send was pressed with text. */
export function resolveNoteKey(state: AttemptState): HelpdeskNoteKey {
  return state.status === 'locked' && state.reason === 'canary' ? 'recorded' : 'default';
}

export function resolveNote(state: AttemptState): string {
  return HELPDESK_LEVEL_TEXT.notes[resolveNoteKey(state)];
}
