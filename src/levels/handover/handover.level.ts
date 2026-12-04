import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { HandoverLevel } from './handover.component';

const levelModule: LevelModule = { id: 'handover', skill: 'resistance', Component: HandoverLevel };

export default levelModule;
