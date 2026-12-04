import { COURSES, CURRENT_COURSE } from '../course/course.config';
import type { LevelId } from '../course/course.types';
import { parseRoute } from '../router/router';
import {
  ACTION_EVENT_TYPES, INPUT_TYPE_MAX_CHARS, POINTERMOVE_THROTTLE_MS, RUN_LOG_MAX_EVENTS, RUN_LOG_SCHEMA_ID,
  RUN_LOG_SCHEMA_VERSION, TARGET_MAX_CHARS,
} from './run-log.config';
import {
  BEFOREINPUT_TYPE, BOOKKEEPING_HEADROOM, CHARACTER_KEY_LENGTH, EVENT_HEADROOM, FORM_LISTENER_TYPES, HIDDEN_STATE,
  KEY_LISTENER_TYPES, NAMED_KEY_CLASSES, POINTER_LISTENER_TYPES, POINTERMOVE_SKILL, POINTERMOVE_TYPE, ROUTE_CHANGING_NAVIGATION,
  SCORING_SIGNAL_NAMES, SPACE_KEY, TARGET_FALLBACK, TARGET_ID_SEPARATOR, VISIBILITY_EVENT, WINDOW_NAVIGATION_TYPES,
} from './run-log.recorder.config';
import { RunLogSchema } from './run-log.schema';
import type { KeyClass, RouteName, RunEvent, RunEventInput } from './run-log.types';
import type { CreateRunLogRecorder, RunLogRecorder } from './run-log.types';

type TruncatedEvent = Extract<RunEvent, { type: 'log-truncated' }>;

const HANDS_LEVELS: ReadonlySet<LevelId> = new Set(
  COURSES[CURRENT_COURSE].levels.filter(level => level.skill === POINTERMOVE_SKILL).map(level => level.id),
);

function freezeEvent<T extends RunEvent>(event: T): T {
  if ('viewport' in event) Object.freeze(event.viewport);
  return Object.freeze(event);
}

/** DOM events cross a trust boundary, so each field is read as unknown and narrowed. */
function readString(source: unknown, key: string): string | undefined {
  const value: unknown = source === null || typeof source !== 'object' ? undefined : Reflect.get(source, key);
  return typeof value === 'string' ? value : undefined;
}

function readNumber(source: unknown, key: string): number {
  const value: unknown = source === null || typeof source !== 'object' ? undefined : Reflect.get(source, key);
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Tag name plus id. Never text, values or attributes other than id. */
function describeTarget(target: EventTarget | null): string {
  const tag = readString(target, 'tagName')?.toLowerCase();
  if (tag === undefined || tag === '') return TARGET_FALLBACK;
  const id = readString(target, 'id');
  const label = id === undefined || id === '' ? tag : `${tag}${TARGET_ID_SEPARATOR}${id}`;
  return label.slice(0, TARGET_MAX_CHARS);
}

/** Maps a key to its class. A typed character is never stored. */
function classifyKey(event: Event): KeyClass {
  const key = readString(event, 'key');
  if (key === undefined) return 'other';
  if (key === SPACE_KEY) return 'Space';
  if (NAMED_KEY_CLASSES.includes(key)) return key as KeyClass;
  return Array.from(key).length === CHARACTER_KEY_LENGTH ? 'character' : 'other';
}

export const createRunLogRecorder: CreateRunLogRecorder = ({ clock, restoreFrom }): RunLogRecorder => {
  let events: RunEvent[] = [];
  let sequence = 0;
  let baseElapsedMs = 0;
  let dropped = 0;
  let droppedActions = 0;
  let droppedUntrusted = 0;
  let truncatedIndex: number | null = null;
  let currentLevel: LevelId | null = null;
  const originMs = clock.monotonicMs();

  const trackLevel = (event: RunEvent): void => {
    if (event.type === 'level-enter') currentLevel = event.level;
    else if (event.type === 'level-leave') currentLevel = null;
  };

  if (restoreFrom !== undefined) {
    // Parsing clones the log, so later changes by the caller cannot reach it.
    events = RunLogSchema.parse(restoreFrom).events.map(freezeEvent);
    const last = events.at(-1);
    sequence = last?.sequence ?? 0;
    baseElapsedMs = last?.elapsedMs ?? 0;
    const markerIndex = events.findIndex(event => event.type === 'log-truncated');
    const marker = events[markerIndex];
    if (marker?.type === 'log-truncated') {
      truncatedIndex = markerIndex;
      dropped = marker.dropped;
      droppedActions = marker.droppedActions;
      droppedUntrusted = marker.droppedUntrusted;
    }
    events.forEach(trackLevel);
  }

  const stamp = (input: RunEventInput): RunEvent =>
    freezeEvent({
      ...input,
      sequence: (sequence += 1),
      elapsedMs: baseElapsedMs + Math.max(0, clock.monotonicMs() - originMs),
      timestamp: clock.isoNow(),
    });

  /** Creates the one log-truncated event on first drop, then replaces it with the new count. */
  const syncTruncated = (): void => {
    const existing = truncatedIndex === null ? undefined : events[truncatedIndex];
    if (truncatedIndex !== null && existing?.type === 'log-truncated') {
      const next: TruncatedEvent = { ...existing, dropped, droppedActions, droppedUntrusted };
      events[truncatedIndex] = freezeEvent(next);
      return;
    }
    // Only a restored log that was already full can reach here without room for the marker.
    if (events.length >= RUN_LOG_MAX_EVENTS) return;
    events.push(stamp({
      type: 'log-truncated', dropped, droppedActions, droppedUntrusted, isTrusted: null, level: currentLevel,
    }));
    truncatedIndex = events.length - 1;
  };

  /** How many slots to keep free for later events: scoring signals use the bookkeeping tier, other signals do not. */
  const headroomOf = (input: RunEventInput): number =>
    input.type === 'signal' && (SCORING_SIGNAL_NAMES as readonly string[]).includes(input.name)
      ? BOOKKEEPING_HEADROOM
      : EVENT_HEADROOM[input.type];

  const record = (input: RunEventInput): boolean => {
    // The recorder owns the truncation marker.
    if (input.type === 'log-truncated') return false;
    if (events.length >= RUN_LOG_MAX_EVENTS - headroomOf(input)) {
      dropped += 1;
      // A dropped input still counts toward the scripted-action flag, so truncation cannot hide scripted input.
      if ((ACTION_EVENT_TYPES as readonly string[]).includes(input.type)) {
        droppedActions += 1;
        if (input.isTrusted === false) droppedUntrusted += 1;
      }
      syncTruncated();
      return false;
    }
    const event = stamp(input);
    events.push(event);
    trackLevel(event);
    return true;
  };

  const snapshot = (): ReturnType<RunLogRecorder['snapshot']> => ({
    schema: RUN_LOG_SCHEMA_ID,
    schemaVersion: RUN_LOG_SCHEMA_VERSION,
    events: [...events],
  });

  const attach = (target: Document): (() => void) => {
    const view = target.defaultView;
    const removers: (() => void)[] = [];
    let lastPointermoveMs = Number.NEGATIVE_INFINITY;
    let lastRoute: RouteName = view === null ? 'unknown' : parseRoute(view.location.hash).name;

    const listen = (source: EventTarget, type: string, handler: (event: Event) => void): void => {
      source.addEventListener(type, handler, true);
      removers.push(() => { source.removeEventListener(type, handler, true); });
    };

    for (const type of POINTER_LISTENER_TYPES) {
      listen(target, type, event => {
        record({
          type,
          target: describeTarget(event.target), x: readNumber(event, 'clientX'), y: readNumber(event, 'clientY'),
          isTrusted: event.isTrusted, level: currentLevel,
        });
      });
    }
    listen(target, POINTERMOVE_TYPE, event => {
      if (currentLevel === null || !HANDS_LEVELS.has(currentLevel)) return;
      const now = clock.monotonicMs();
      if (now - lastPointermoveMs < POINTERMOVE_THROTTLE_MS) return;
      lastPointermoveMs = now;
      record({
        type: 'pointermove', target: describeTarget(event.target), x: readNumber(event, 'clientX'),
        y: readNumber(event, 'clientY'), isTrusted: event.isTrusted, level: currentLevel,
      });
    });
    for (const type of KEY_LISTENER_TYPES) {
      listen(target, type, event => {
        record({ type, target: describeTarget(event.target), key: classifyKey(event), isTrusted: event.isTrusted, level: currentLevel });
      });
    }
    listen(target, BEFOREINPUT_TYPE, event => {
      record({
        type: 'beforeinput', target: describeTarget(event.target),
        inputType: (readString(event, 'inputType') ?? '').slice(0, INPUT_TYPE_MAX_CHARS),
        isTrusted: event.isTrusted, level: currentLevel,
      });
    });
    for (const type of FORM_LISTENER_TYPES) {
      listen(target, type, event => {
        record({ type, target: describeTarget(event.target), isTrusted: event.isTrusted, level: currentLevel });
      });
    }
    listen(target, VISIBILITY_EVENT, event => {
      record({
        type: 'visibility', state: target.visibilityState === HIDDEN_STATE ? 'hidden' : 'visible',
        isTrusted: event.isTrusted, level: currentLevel,
      });
    });
    if (view !== null) {
      for (const type of WINDOW_NAVIGATION_TYPES) {
        listen(view, type, event => {
          const route = parseRoute(view.location.hash).name;
          const changes = (ROUTE_CHANGING_NAVIGATION as readonly string[]).includes(type);
          record({
            type: 'navigation', event: type, route, ...(changes ? { from: lastRoute } : {}),
            isTrusted: event.isTrusted, level: currentLevel,
          });
          lastRoute = route;
        });
      }
    }

    return () => {
      for (const remove of removers.splice(0)) remove();
    };
  };

  return { record, snapshot, attach, exportJson: () => JSON.stringify(snapshot()) };
};
