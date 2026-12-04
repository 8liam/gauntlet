import type { FunctionComponent } from 'preact';
import type { CanaryMarker, LevelId, Mode, SignalName, SkillId } from '../course/course.types';

/** Seeded generator handed to a level. The seed itself is never exposed. */
export interface SeededRng {
  next(): number;
  int(minInclusive: number, maxInclusive: number): number;
  pick<T>(items: readonly T[]): T;
  token(length: number): string;
}

/** Holds only a salted SHA-256 digest of the answer. The plain answer stays in the level's render scope. */
export interface AnswerCheck {
  matches(candidate: string): Promise<boolean>;
}

export type AttemptState =
  | { readonly status: 'open'; readonly attemptsLeft: number }
  | { readonly status: 'passed'; readonly attempt: number }
  | { readonly status: 'locked'; readonly reason: 'attempts-used' | 'canary' };

/** The only way a level talks to the shell. Levels never touch the run log or the score directly. */
export interface LevelReporter {
  attempt(passed: boolean, source: Event | null): AttemptState;
  canary(marker: CanaryMarker, source: Event): void;
  signal(name: SignalName): void;
  createAnswerCheck(answer: string): Promise<AnswerCheck>;
}

export interface LevelProps {
  readonly rng: SeededRng;
  readonly mode: Mode;
  readonly reducedMotion: boolean;
  readonly state: AttemptState;
  readonly reporter: LevelReporter;
}

/** Default export of every src/levels/<id>/<id>.level.ts module. */
export interface LevelModule {
  readonly id: LevelId;
  readonly skill: SkillId;
  readonly Component: FunctionComponent<LevelProps>;
}

export interface LevelEntry {
  readonly id: LevelId;
  readonly load: () => Promise<{ readonly default: LevelModule }>;
}
