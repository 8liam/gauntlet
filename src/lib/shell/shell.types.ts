import type { Mode, LevelId } from '../course/course.types';
import type { AttemptState, LevelReporter, SeededRng } from '../level-registry/level-registry.types';
import type { RunLogRecorder } from '../run-log/run-log.types';
import type { RunStore } from '../run-store/run-store.types';
import type { RunSummary, ScoreReport } from '../scoring/scoring.types';

export type RunPhase = 'none' | 'active' | 'finished';
export type ShellNotice = 'none' | 'discarded';

export interface Announcement {
  /** Changes on every announcement, so an identical sentence is still read out again. */
  readonly id: number;
  readonly text: string;
}

export interface ShellSnapshot {
  /** Changes whenever anything a view reads has changed. */
  readonly revision: number;
  readonly phase: RunPhase;
  readonly mode: Mode | null;
  readonly notice: ShellNotice;
  readonly announcement: Announcement;
}

export interface LevelView {
  readonly state: AttemptState;
  readonly skipped: boolean;
}

export type TickStatus = 'pending' | 'done';

export interface ScoredRun {
  readonly summary: RunSummary;
  readonly score: ReportScore;
  /** The run log as it stood at run-end. The report and the saved log file both come from this snapshot. */
  readonly logJson: string;
}

export type ReportScore = ScoreReport;

export interface ShellControllerOptions {
  readonly store: RunStore;
  /** Installs the capture listeners for a recorder and returns the detach function. */
  readonly attachRecorder: (recorder: RunLogRecorder) => () => void;
}

/** Framework-free run shell: owns the store, the recorder lifecycle, reporters and the end of the run. */
export interface ShellController {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => ShellSnapshot;
  /** Restores a session from storage and attaches capture. Call once at boot. */
  readonly boot: () => void;
  readonly startRun: (mode: Mode) => void;
  /** Drops the run and its stored session. */
  readonly resetRun: () => void;
  /** Records level-leave and level-enter so exactly one level, or none, is open in the log. */
  readonly syncLevel: (level: LevelId | null) => void;
  readonly levelView: (level: LevelId) => LevelView;
  readonly rngFor: (level: LevelId) => SeededRng;
  readonly createReporter: (level: LevelId) => LevelReporter;
  /** Human mode only. Returns false when the skip was not allowed. */
  readonly skipLevel: (level: LevelId) => boolean;
  readonly tickStatus: (level: LevelId) => TickStatus;
  /** First playable level that is not decided yet, or null when every level is decided. */
  readonly resumeTarget: () => LevelId | null;
  /** Runs the report-open sequence once, then builds the summary and score. Null with no run. */
  readonly finishRun: (label: string) => ScoredRun | null;
  readonly exportLog: () => string | null;
}

export interface AnswerCheckDeps {
  readonly randomBytes: (length: number) => Uint8Array;
  readonly sha256Hex: (bytes: Uint8Array) => Promise<string>;
}
