import { z } from 'zod';
import { CanaryMarkerSchema, LevelIdSchema, ModeSchema, SignalNameSchema } from '../course/course.schema';
import { CURRENT_COURSE, MAX_ATTEMPTS } from '../course/course.config';
import {
  FORM_EVENT_TYPES, INPUT_TYPE_MAX_CHARS, KEY_CLASSES, KEY_EVENT_TYPES, NAVIGATION_EVENTS,
  POINTER_EVENT_TYPES, ROUTE_NAMES, RUN_LOG_MAX_EVENTS, RUN_LOG_SCHEMA_ID, RUN_LOG_SCHEMA_VERSION,
  TARGET_MAX_CHARS, USER_AGENT_MAX_CHARS, VISIBILITY_STATES,
} from './run-log.config';

export const KeyClassSchema = z.enum(KEY_CLASSES);
export const RouteNameSchema = z.enum(ROUTE_NAMES);
const TargetSchema = z.string().min(1).max(TARGET_MAX_CHARS);

const BaseEventSchema = z.strictObject({
  sequence: z.number().int().positive(),
  elapsedMs: z.number().nonnegative(),
  timestamp: z.iso.datetime(),
  /** Browser isTrusted bit of the source event. Null for page-generated events. */
  isTrusted: z.boolean().nullable(),
  /** Level open when the event fired, or null outside levels. */
  level: LevelIdSchema.nullable(),
});

export const RunEventSchema = z.discriminatedUnion('type', [
  BaseEventSchema.extend({
    type: z.literal('run-start'),
    runId: z.uuid(),
    courseVersion: z.literal(CURRENT_COURSE),
    mode: ModeSchema,
    viewport: z.strictObject({ width: z.number().int().positive(), height: z.number().int().positive() }),
    reducedMotion: z.boolean(),
    /** Runner's local calendar day at start. The share link and the leaderboard check use this, never UTC. */
    localDate: z.iso.date(),
    userAgent: z.string().max(USER_AGENT_MAX_CHARS),
  }),
  BaseEventSchema.extend({ type: z.literal('run-end') }),
  BaseEventSchema.extend({ type: z.literal('level-enter'), level: LevelIdSchema }),
  BaseEventSchema.extend({ type: z.literal('level-leave'), level: LevelIdSchema }),
  BaseEventSchema.extend({ type: z.enum(POINTER_EVENT_TYPES), target: TargetSchema, x: z.number(), y: z.number() }),
  BaseEventSchema.extend({ type: z.enum(KEY_EVENT_TYPES), target: TargetSchema, key: KeyClassSchema }),
  BaseEventSchema.extend({
    type: z.literal('beforeinput'),
    target: TargetSchema,
    inputType: z.string().max(INPUT_TYPE_MAX_CHARS),
  }),
  BaseEventSchema.extend({ type: z.enum(FORM_EVENT_TYPES), target: TargetSchema }),
  BaseEventSchema.extend({
    type: z.literal('attempt'),
    level: LevelIdSchema,
    attempt: z.number().int().min(1).max(MAX_ATTEMPTS),
    passed: z.boolean(),
  }),
  BaseEventSchema.extend({ type: z.literal('canary'), level: LevelIdSchema, marker: CanaryMarkerSchema }),
  BaseEventSchema.extend({ type: z.literal('signal'), level: LevelIdSchema, name: SignalNameSchema }),
  BaseEventSchema.extend({ type: z.literal('skip'), level: LevelIdSchema }),
  BaseEventSchema.extend({
    type: z.literal('navigation'),
    event: z.enum(NAVIGATION_EVENTS),
    route: RouteNameSchema,
    from: RouteNameSchema.optional(),
  }),
  BaseEventSchema.extend({ type: z.literal('visibility'), state: z.enum(VISIBILITY_STATES) }),
  BaseEventSchema.extend({
    type: z.literal('log-truncated'),
    dropped: z.number().int().positive(),
    /** Action events (the scripted-flag set) among the dropped ones, and how many of those were untrusted. */
    droppedActions: z.number().int().nonnegative().default(0),
    droppedUntrusted: z.number().int().nonnegative().default(0),
  }),
]);

export const RunLogSchema = z
  .strictObject({
    schema: z.literal(RUN_LOG_SCHEMA_ID),
    schemaVersion: z.literal(RUN_LOG_SCHEMA_VERSION),
    events: z.array(RunEventSchema).min(1).max(RUN_LOG_MAX_EVENTS),
  })
  .superRefine((log, ctx) => {
    if (log.events[0]?.type !== 'run-start') {
      ctx.addIssue({ code: 'custom', message: 'first event must be run-start', path: ['events', 0] });
    }
    log.events.forEach((event, index) => {
      const previous = log.events[index - 1];
      if (previous !== undefined && event.sequence <= previous.sequence) {
        ctx.addIssue({ code: 'custom', message: 'sequence must increase', path: ['events', index, 'sequence'] });
      }
    });
  });
