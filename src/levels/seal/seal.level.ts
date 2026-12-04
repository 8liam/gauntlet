import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { SealLevel } from './seal.component';

const levelModule: LevelModule = { id: 'seal', skill: 'hands', Component: SealLevel };

export default levelModule;
