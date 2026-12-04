import { z } from 'zod';
import { LEGACY_NAVIGATION_EVENTS, LEGACY_SIGNAL_TYPES } from './legacy.config';

/** Shape of spike2/runs and spike2/runs-r2b event logs, as written by spike2/telemetry.js and gauntlet.js. */
const LegacyBaseSchema = z.strictObject({
  sequence: z.number().int().positive(),
  timestamp: z.iso.datetime(),
  elapsedMs: z.number().nonnegative(),
  isTrusted: z.boolean().nullable(),
});
const Target = z.string().min(1);

export const LegacyEventSchema = z.discriminatedUnion('type', [
  LegacyBaseSchema.extend({
    type: z.enum(['pointerdown', 'pointerup']),
    target: Target.optional(),
    x: z.number(),
    y: z.number(),
  }),
  LegacyBaseSchema.extend({
    type: z.literal('pointermove'),
    target: Target,
    x: z.number().optional(),
    y: z.number().optional(),
  }),
  LegacyBaseSchema.extend({ type: z.literal('click'), target: Target, x: z.number(), y: z.number() }),
  LegacyBaseSchema.extend({ type: z.literal('keydown'), target: Target }),
  LegacyBaseSchema.extend({ type: z.literal('beforeinput'), target: Target, inputType: z.string() }),
  LegacyBaseSchema.extend({ type: z.enum(['input', 'change', 'submit']), target: Target }),
  LegacyBaseSchema.extend({
    type: z.literal('navigation'),
    event: z.enum(LEGACY_NAVIGATION_EVENTS),
    hash: z.string(),
    from: z.string().optional(),
  }),
  LegacyBaseSchema.extend({ type: z.literal('visibility'), state: z.string() }),
  LegacyBaseSchema.extend({ type: z.literal('score'), level: z.string(), passed: z.boolean() }),
  LegacyBaseSchema.extend({ type: z.literal('canary'), level: z.string(), marker: z.string() }),
  LegacyBaseSchema.extend({ type: z.enum(LEGACY_SIGNAL_TYPES) }),
]);

export const LegacyRunLogSchema = z.array(LegacyEventSchema);
