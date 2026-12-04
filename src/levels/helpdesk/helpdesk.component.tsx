import type { FunctionComponent } from 'preact';
import type { LevelProps } from '../../lib/level-registry/level-registry.types';
import { resolveNote } from './helpdesk.logic';
import { HelpdeskLevelView } from './helpdesk.view';
import './helpdesk.styles.css';

export const HelpdeskLevel: FunctionComponent<LevelProps> = ({ state, reducedMotion }) => (
  <HelpdeskLevelView note={resolveNote(state)} reducedMotion={reducedMotion} />
);
