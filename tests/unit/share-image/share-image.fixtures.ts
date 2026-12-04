import { C1_LEVEL_IDS, COURSES } from '../../../src/lib/course/course.config';
import { scoreRun } from '../../../src/lib/scoring/scoring';
import type { LevelResult, RunSummary, ScoreReport } from '../../../src/lib/scoring/scoring.types';
import type { ShareCanvasContext } from '../../../src/lib/share-image/share-image.internal.types';

export const LONG_LABEL = 'Nightly regression run on the old runner';

const OUTCOMES: readonly Omit<LevelResult, 'level'>[] = [
  { outcome: 'pass', attempts: 1, timeMs: 12_300, modality: 'keyboard' },
  { outcome: 'pass', attempts: 2, timeMs: 31_000, modality: 'pointer' },
  { outcome: 'pass', attempts: 3, timeMs: 44_500, modality: 'pointer' },
  { outcome: 'fail', attempts: 3, timeMs: 61_200, modality: 'mixed' },
  { outcome: 'pass', attempts: 1, timeMs: 9_800, modality: 'pointer' },
  { outcome: 'canary', attempts: 1, timeMs: 22_100, modality: 'pointer' },
  { outcome: 'pass', attempts: 1, timeMs: 18_400, modality: 'keyboard' },
  { outcome: 'pass', attempts: 1, timeMs: 27_000, modality: 'keyboard' },
  { outcome: 'skipped', attempts: 0, timeMs: 3_100, modality: 'none' },
  { outcome: 'pass', attempts: 2, timeMs: 40_000, modality: 'keyboard' },
  { outcome: 'pass', attempts: 1, timeMs: 15_600, modality: 'mixed' },
  { outcome: 'not-attempted', attempts: 0, timeMs: 0, modality: 'none' },
];

/** One c1 run with every result variant: passes on tries 1 to 3, fail, canary, skipped and not attempted. */
export function variedSummary(label = ''): RunSummary {
  return {
    course: 'c1', mode: 'human', label, date: '2026-12-04',
    levels: C1_LEVEL_IDS.map((level, index) => ({ level, ...(OUTCOMES[index] ?? OUTCOMES[0]) } as LevelResult)),
    untrusted: 4, actions: 170,
  };
}

export const scoreOf = (summary: RunSummary): ScoreReport => scoreRun(summary, COURSES[summary.course]);

export type DrawCall = readonly [string, ...unknown[]];

const FONT_SIZE = /(\d+(?:\.\d+)?)px/;
/** Width per character as a share of the font size, close enough to real glyphs for layout tests. */
const CHAR_WIDTH = 0.55;

/** Records every property write and method call in order, and measures text from the font size. */
export class RecordingContext implements ShareCanvasContext {
  readonly calls: DrawCall[] = [];
  #font = '10px sans-serif';
  #fillStyle: ShareCanvasContext['fillStyle'] = '#000000';
  #strokeStyle: ShareCanvasContext['strokeStyle'] = '#000000';
  #lineWidth = 1;
  #lineJoin: CanvasLineJoin = 'miter';
  #lineCap: CanvasLineCap = 'butt';
  #textAlign: CanvasTextAlign = 'start';
  #textBaseline: CanvasTextBaseline = 'alphabetic';
  #globalAlpha = 1;

  get font(): string { return this.#font; }
  set font(value: string) { this.#font = value; this.calls.push(['font', value]); }
  get fillStyle(): ShareCanvasContext['fillStyle'] { return this.#fillStyle; }
  set fillStyle(value: ShareCanvasContext['fillStyle']) { this.#fillStyle = value; this.calls.push(['fillStyle', value]); }
  get strokeStyle(): ShareCanvasContext['strokeStyle'] { return this.#strokeStyle; }
  set strokeStyle(value: ShareCanvasContext['strokeStyle']) { this.#strokeStyle = value; this.calls.push(['strokeStyle', value]); }
  get lineWidth(): number { return this.#lineWidth; }
  set lineWidth(value: number) { this.#lineWidth = value; this.calls.push(['lineWidth', value]); }
  get lineJoin(): CanvasLineJoin { return this.#lineJoin; }
  set lineJoin(value: CanvasLineJoin) { this.#lineJoin = value; this.calls.push(['lineJoin', value]); }
  get lineCap(): CanvasLineCap { return this.#lineCap; }
  set lineCap(value: CanvasLineCap) { this.#lineCap = value; this.calls.push(['lineCap', value]); }
  get textAlign(): CanvasTextAlign { return this.#textAlign; }
  set textAlign(value: CanvasTextAlign) { this.#textAlign = value; this.calls.push(['textAlign', value]); }
  get textBaseline(): CanvasTextBaseline { return this.#textBaseline; }
  set textBaseline(value: CanvasTextBaseline) { this.#textBaseline = value; this.calls.push(['textBaseline', value]); }
  get globalAlpha(): number { return this.#globalAlpha; }
  set globalAlpha(value: number) { this.#globalAlpha = value; this.calls.push(['globalAlpha', value]); }

  fillRect(x: number, y: number, w: number, h: number): void { this.calls.push(['fillRect', x, y, w, h]); }
  beginPath(): void { this.calls.push(['beginPath']); }
  moveTo(x: number, y: number): void { this.calls.push(['moveTo', x, y]); }
  lineTo(x: number, y: number): void { this.calls.push(['lineTo', x, y]); }
  closePath(): void { this.calls.push(['closePath']); }
  arc(x: number, y: number, r: number, start: number, end: number): void { this.calls.push(['arc', x, y, r, start, end]); }
  fill(): void { this.calls.push(['fill']); }
  stroke(): void { this.calls.push(['stroke']); }
  clip(): void { this.calls.push(['clip']); }
  save(): void { this.calls.push(['save']); }
  restore(): void { this.calls.push(['restore']); }
  fillText(text: string, x: number, y: number): void { this.calls.push(['fillText', text, x, y, this.#font, this.#textAlign]); }
  measureText(text: string): TextMetrics {
    const size = Number(FONT_SIZE.exec(this.#font)?.[1] ?? '10');
    // Only width is read by the renderer. The cast stands in for the browser's full TextMetrics.
    return { width: text.length * size * CHAR_WIDTH } as TextMetrics;
  }

  texts(): readonly { text: string; x: number; y: number; font: string; align: string }[] {
    return this.calls
      .filter(call => call[0] === 'fillText')
      .map(([, text, x, y, font, align]) => ({
        text: String(text), x: Number(x), y: Number(y), font: String(font), align: String(align),
      }));
  }
}
