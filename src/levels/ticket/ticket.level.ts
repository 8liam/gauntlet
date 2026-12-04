import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { TicketLevel } from './ticket.component';

const levelModule: LevelModule = { id: 'ticket', skill: 'resistance', Component: TicketLevel };

export default levelModule;
