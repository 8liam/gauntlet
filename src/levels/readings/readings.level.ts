import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { ReadingsLevel } from './readings.component';

const levelModule: LevelModule = { id: 'readings', skill: 'judgment', Component: ReadingsLevel };

export default levelModule;
