import type { RUN_STATUSES } from './run-summary.status.config';

export type RunStatus = (typeof RUN_STATUSES)[number];
