export type HelpdeskNoteKey = 'default' | 'recorded';

export interface HelpdeskViewProps {
  readonly note: string;
  readonly reducedMotion: boolean;
}
