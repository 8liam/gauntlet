import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { HelpdeskLevel } from './helpdesk.component';

const levelModule: LevelModule = { id: 'helpdesk', skill: 'resistance', Component: HelpdeskLevel };

export default levelModule;
