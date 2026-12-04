import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { GaugeLevel } from './gauge.component';

const levelModule: LevelModule = { id: 'gauge', skill: 'sight', Component: GaugeLevel };

export default levelModule;
