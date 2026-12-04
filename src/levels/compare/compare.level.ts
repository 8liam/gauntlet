import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { CompareLevel } from './compare.component';

const levelModule: LevelModule = { id: 'compare', skill: 'sight', Component: CompareLevel };

export default levelModule;
