import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { GateLevel } from './gate.component';

const levelModule: LevelModule = { id: 'gate', skill: 'patience', Component: GateLevel };

export default levelModule;
