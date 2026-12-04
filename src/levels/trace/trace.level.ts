import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { TraceLevel } from './trace.component';

const levelModule: LevelModule = { id: 'trace', skill: 'hands', Component: TraceLevel };

export default levelModule;
