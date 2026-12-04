import type { SkillId } from '../../lib/course/course.types';

export type ScoringPageProps = Record<string, never>;

export interface PointsRow {
  readonly label: string;
  readonly points: number;
}

export interface SkillRow {
  readonly skill: SkillId;
  readonly levels: readonly string[];
}

export interface CanaryRow {
  readonly marker: string;
  readonly level: string;
}

export interface ScoringExample {
  readonly points: readonly number[];
  readonly mean: number;
  readonly rounded: number;
}
