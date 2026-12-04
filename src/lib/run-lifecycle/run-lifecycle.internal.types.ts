import type { LIFECYCLE_MESSAGES } from './run-lifecycle.config';

export type LifecycleMessageKey = keyof typeof LIFECYCLE_MESSAGES;

export interface LevelProgress {
  failed: number;
  passed: boolean;
  canary: boolean;
  skipped: boolean;
}
