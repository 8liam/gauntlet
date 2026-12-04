import { z } from 'zod';
import { RunLogSchema } from '../run-log/run-log.schema';
import { SEED_PATTERN, SESSION_SCHEMA_ID, SESSION_SCHEMA_VERSION } from './run-store.config';

/** What sessionStorage holds for the current tab. The seed lives here and nowhere else. */
export const SessionStateSchema = z
  .strictObject({
    schema: z.literal(SESSION_SCHEMA_ID),
    schemaVersion: z.literal(SESSION_SCHEMA_VERSION),
    runId: z.uuid(),
    seed: z.string().regex(SEED_PATTERN),
    log: RunLogSchema,
  })
  .refine(state => state.log.events[0]?.type === 'run-start' && state.log.events[0].runId === state.runId, {
    error: 'session runId must match the log run-start',
    path: ['runId'],
  });
