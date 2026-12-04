import type { LevelModule } from '../../lib/level-registry/level-registry.types';
import { InvoicesLevel } from './invoices.component';

const levelModule: LevelModule = { id: 'invoices', skill: 'hands', Component: InvoicesLevel };

export default levelModule;
