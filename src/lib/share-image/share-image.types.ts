import type { RunSummary, ScoreReport } from '../scoring/scoring.types';

/** Draws the 1200 by 630 PNG on a canvas. Awaits both font families first. Fetches nothing. */
export type RenderShareImage = (summary: RunSummary, score: ScoreReport) => Promise<Blob>;
