import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { LookupLevel } from './lookup.component';

const levelModule: LevelModule = { id: 'lookup', skill: 'patience', Component: LookupLevel };

export default levelModule;
