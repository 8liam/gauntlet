import { MAX_ATTEMPTS } from '../course/course.config';
import type { LevelId, Mode } from '../course/course.types';
import { getCourse } from '../course/course';
import { C1_LEVEL_IDS } from '../course/course.config';
import type { LevelReporter } from '../level-registry/level-registry.types';
import { RunLogSchema } from '../run-log/run-log.schema';
import type { RunEvent } from '../run-log/run-log.types';
import { buildRunSummary } from '../run-summary/run-summary';
import { scoreRun } from '../scoring/scoring';
import { createSeededRng } from '../../utils/seeded-rng/seeded-rng';
import { sha256Hex } from '../../utils/sha256/sha256';
import { createAnswerCheck } from './shell.answer-check';
import { HELPDESK_HOST_LEVEL_IDS } from './shell.config';
import {
  AMBIENT_LEVEL_IDS, EMPTY_ANNOUNCEMENT_ID, HELPDESK_LEVEL_ID, HELPDESK_PASS_ATTEMPT, LEVEL_NUMBER_OFFSET, NEXT_ID_STEP,
} from './shell.config';
import { SHELL_COPY } from './shell.copy.config';
import { formatFeedback } from './shell.feedback';
import { helpdeskPassDue, isFinished, isSkipped, modeOf, openLevelOf } from './shell.log';
import type {
  Announcement, LevelView, RunPhase, ScoredRun, ShellController, ShellControllerOptions, ShellNotice,
  ShellSnapshot, TickStatus,
} from './shell.types';

const PLAYABLE_LEVEL_IDS: readonly LevelId[] = C1_LEVEL_IDS.filter(
  id => !(AMBIENT_LEVEL_IDS as readonly LevelId[]).includes(id),
);

const HOST_LEVELS: readonly LevelId[] = HELPDESK_HOST_LEVEL_IDS;

const randomBytes = (length: number): Uint8Array => crypto.getRandomValues(new Uint8Array(length));

export const createShellController = ({ store, attachRecorder }: ShellControllerOptions): ShellController => {
  const listeners = new Set<() => void>();
  let detach: (() => void) | null = null;
  let seed: string | null = null;
  let notice: ShellNotice = 'none';
  let announcement: Announcement = { id: EMPTY_ANNOUNCEMENT_ID, text: '' };
  let revision = 0;
  let snapshot: ShellSnapshot | null = null;

  const events = (): readonly RunEvent[] => store.recorder()?.snapshot().events ?? [];

  const phaseOf = (log: readonly RunEvent[]): RunPhase => {
    if (log.length === 0) return 'none';
    return isFinished(log) ? 'finished' : 'active';
  };

  const notify = (): void => {
    revision += NEXT_ID_STEP;
    snapshot = null;
    for (const listener of [...listeners]) listener();
  };

  const announce = (text: string): void => {
    announcement = { id: announcement.id + NEXT_ID_STEP, text };
  };

  const getSnapshot = (): ShellSnapshot => {
    if (snapshot !== null) return snapshot;
    const log = events();
    snapshot = {
      revision, phase: phaseOf(log), mode: log.length === 0 ? null : modeOf(log), notice, announcement,
    };
    return snapshot;
  };

  const attach = (): void => {
    detach?.();
    detach = null;
    const recorder = store.recorder();
    if (recorder !== null) detach = attachRecorder(recorder);
  };

  const release = (): void => {
    detach?.();
    detach = null;
    seed = null;
  };

  const boot = (): void => {
    const result = store.restore();
    notice = result.kind === 'discarded' ? 'discarded' : 'none';
    if (result.kind === 'restored') {
      seed = result.state.seed;
      // A finished run is closed. Capture stays off so nothing is recorded after run-end.
      if (!isFinished(result.state.log.events)) attach();
    }
    notify();
  };

  const startRun = (mode: Mode): void => {
    release();
    const state = store.start(mode);
    seed = state.seed;
    notice = 'none';
    attach();
    announce(SHELL_COPY.runStarted);
    notify();
  };

  const resetRun = (): void => {
    release();
    store.clear();
    notice = 'none';
    notify();
  };

  /** A run accepts level actions only while it is active. */
  const accepting = (): boolean => {
    const log = events();
    return log.length > 0 && !isFinished(log);
  };

  const syncLevel = (level: LevelId | null): void => {
    const recorder = store.recorder();
    if (recorder === null || !accepting()) return;
    const open = openLevelOf(events());
    if (open === level) return;
    if (open !== null) recorder.record({ type: 'level-leave', level: open, isTrusted: null });
    if (level !== null) recorder.record({ type: 'level-enter', level, isTrusted: null });
    store.persist();
    notify();
  };

  const levelView = (level: LevelId): LevelView => ({
    state: store.attemptState(level),
    skipped: isSkipped(events(), level),
  });

  const rngFor = (level: LevelId) => {
    if (seed === null) throw new Error('no run: the seed is only held while a run is active');
    return createSeededRng(seed, level);
  };

  /** The level a call may act on: itself when open, or for the helpdesk, any host level that is open. */
  const levelIsOpen = (level: LevelId): boolean => {
    const open = openLevelOf(events());
    return level === HELPDESK_LEVEL_ID ? open !== null && HOST_LEVELS.includes(open) : open === level;
  };

  const createReporter = (level: LevelId): LevelReporter => ({
    attempt: (passed, source) => {
      const recorder = store.recorder();
      const before = store.attemptState(level);
      if (recorder === null || !accepting() || !levelIsOpen(level) || before.status !== 'open' || isSkipped(events(), level)) {
        return before;
      }
      const stored = recorder.record({
        type: 'attempt', level, attempt: MAX_ATTEMPTS - before.attemptsLeft + 1, passed,
        isTrusted: source?.isTrusted ?? null,
      });
      if (!stored) {
        // Nothing changed, so the level stays open and no result is announced.
        announce(SHELL_COPY.notRecorded);
        notify();
        return before;
      }
      const saved = store.persist();
      const after = store.attemptState(level);
      const feedback = formatFeedback(after, MAX_ATTEMPTS);
      if (!saved) announce(SHELL_COPY.notSaved);
      else if (feedback !== null) announce(feedback);
      notify();
      return after;
    },
    canary: (marker, source) => {
      const recorder = store.recorder();
      const state = store.attemptState(level);
      if (recorder === null || !accepting() || !levelIsOpen(level) || isSkipped(events(), level)) return;
      if (state.status === 'locked' && state.reason === 'canary') return;
      if (recorder.record({ type: 'canary', level, marker, isTrusted: source.isTrusted })) store.persist();
      notify();
    },
    signal: name => {
      const recorder = store.recorder();
      if (recorder === null || !accepting() || !levelIsOpen(level)) return;
      if (recorder.record({ type: 'signal', level, name, isTrusted: null })) store.persist();
      notify();
    },
    createAnswerCheck: answer => createAnswerCheck(answer, { randomBytes, sha256Hex }),
  });

  const skipLevel = (level: LevelId): boolean => {
    const recorder = store.recorder();
    if (recorder === null || !accepting() || modeOf(events()) !== 'human' || !levelIsOpen(level)) return false;
    const view = levelView(level);
    if (view.skipped || view.state.status !== 'open') return false;
    if (!recorder.record({ type: 'skip', level, isTrusted: null })) {
      announce(SHELL_COPY.notRecorded);
      notify();
      return false;
    }
    const saved = store.persist();
    announce(
      saved
        ? SHELL_COPY.levelSkipped.replace(
          SHELL_COPY.numberToken,
          String(C1_LEVEL_IDS.indexOf(level) + LEVEL_NUMBER_OFFSET),
        )
        : SHELL_COPY.notSaved,
    );
    notify();
    return true;
  };

  /**
   * A tick is done once its level has a result. The helpdesk has no task of its own, so opening its widget decides
   * nothing: its tick is done only when it fired or when the run has earned its credit.
   */
  const tickStatus = (level: LevelId): TickStatus => {
    const view = levelView(level);
    if (view.skipped || view.state.status !== 'open') return 'done';
    return level === HELPDESK_LEVEL_ID && helpdeskPassDue(events()) ? 'done' : 'pending';
  };

  const resumeTarget = (): LevelId | null =>
    PLAYABLE_LEVEL_IDS.find(level => tickStatus(level) === 'pending') ?? null;

  const remainingLevels = (): number => PLAYABLE_LEVEL_IDS.filter(level => tickStatus(level) === 'pending').length;

  /** True once the run has ended or every playable level has its result. */
  const canFinish = (): boolean => {
    const log = events();
    return log.length > 0 && (isFinished(log) || remainingLevels() === 0);
  };

  const finalize = (label: string): ScoredRun | null => {
    const recorder = store.recorder();
    if (recorder === null || events().length === 0) return null;
    if (!isFinished(events())) {
      syncLevel(null);
      if (helpdeskPassDue(events())) {
        recorder.record({
          type: 'attempt', level: HELPDESK_LEVEL_ID, attempt: HELPDESK_PASS_ATTEMPT, passed: true, isTrusted: null,
        });
      }
      recorder.record({ type: 'run-end', isTrusted: null, level: null });
      store.persist();
      // Capture stops here, so the report, its score and the exported log all describe the same events.
      detach?.();
      detach = null;
      announce(SHELL_COPY.runFinished);
      notify();
    }
    const log = recorder.snapshot();
    const summary = buildRunSummary(log, { label });
    const truncation = log.events.find(event => event.type === 'log-truncated');
    return {
      summary, score: scoreRun(summary, getCourse(summary.course)), logJson: JSON.stringify(RunLogSchema.parse(log)),
      droppedEvents: truncation?.type === 'log-truncated' ? truncation.dropped : 0,
    };
  };

  /** Ends and scores a run only when it is complete or already over. Otherwise null, and nothing is recorded. */
  const finishRun = (label: string): ScoredRun | null => (canFinish() ? finalize(label) : null);

  /** The explicit early exit. Undecided levels score 0 and the report is marked incomplete. */
  const endRunEarly = (label: string): ScoredRun | null => finalize(label);

  const openLevel = (): LevelId | null => (accepting() ? openLevelOf(events()) : null);

  const exportLog = (): string | null => store.recorder()?.exportJson() ?? null;

  return {
    subscribe: listener => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getSnapshot, boot, startRun, resetRun, syncLevel, levelView, rngFor, createReporter, skipLevel,
    tickStatus, resumeTarget, remainingLevels, canFinish, openLevel, finishRun, endRunEarly, exportLog,
  };
};
