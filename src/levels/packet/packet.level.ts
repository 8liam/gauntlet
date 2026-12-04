import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { PacketLevel } from './packet.component';

const levelModule: LevelModule = { id: 'packet', skill: 'judgment', Component: PacketLevel };

export default levelModule;
