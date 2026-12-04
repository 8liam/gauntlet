// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COURSES, SKILL_IDS } from '../../../src/lib/course/course.config';
import type { LevelResult, RunSummary } from '../../../src/lib/scoring/scoring.types';
import { SKILL_LABELS } from '../../../src/lib/course/course.copy.config';
import { SHARE_IMAGE_HEIGHT, SHARE_IMAGE_MIME, SHARE_IMAGE_WIDTH } from '../../../src/lib/share-image/share-image.config';
import { renderShareImage } from '../../../src/lib/share-image/share-image';
import { SHARE_COPY } from '../../../src/lib/share-image/share-image.copy.config';
import { drawShareImage, fitText } from '../../../src/lib/share-image/share-image.draw';
import { waitForFonts } from '../../../src/lib/share-image/share-image.fonts';
import { SHARE_FONT_PROBES, SHARE_LAYOUT } from '../../../src/lib/share-image/share-image.layout.config';
import { SHARE_PALETTE } from '../../../src/lib/share-image/share-image.palette.config';
import { LONG_LABEL, RecordingContext, scoreOf, variedSummary } from './share-image.fixtures';

const HOST = 'gauntlet.example';
const PNG_BYTES = [137, 80, 78, 71];

function drawn(label = '') {
  const summary = variedSummary(label);
  const ctx = new RecordingContext();
  drawShareImage(ctx, summary, scoreOf(summary), { host: HOST });
  return ctx;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('drawShareImage', () => {
  it('draws the same calls for the same run', () => {
    expect(drawn(LONG_LABEL).calls).toEqual(drawn(LONG_LABEL).calls);
  });

  it('fills the whole 1200 by 630 card with the light paper first', () => {
    const { calls } = drawn();
    expect(calls).toContainEqual(['fillStyle', SHARE_PALETTE.paper]);
    const firstRect = calls.find(call => call[0] === 'fillRect');
    expect(firstRect).toEqual(['fillRect', 0, 0, SHARE_IMAGE_WIDTH, SHARE_IMAGE_HEIGHT]);
  });

  it('keeps every coordinate on the card', () => {
    for (const call of drawn(LONG_LABEL).calls) {
      if (call[0] !== 'moveTo' && call[0] !== 'lineTo' && call[0] !== 'fillText') continue;
      const [x, y] = call[0] === 'fillText' ? [call[2], call[3]] : [call[1], call[2]];
      expect(Number(x)).toBeGreaterThanOrEqual(-SHARE_LAYOUT.chip.height);
      expect(Number(x)).toBeLessThanOrEqual(SHARE_IMAGE_WIDTH);
      expect(Number(y)).toBeGreaterThanOrEqual(0);
      expect(Number(y)).toBeLessThanOrEqual(SHARE_IMAGE_HEIGHT);
    }
  });

  it('prints each skill with its score twice, on the radar and in the column, and no overall number', () => {
    const summary = variedSummary();
    const score = scoreOf(summary);
    const texts = drawn().texts().map(entry => entry.text);
    for (const skill of SKILL_IDS) {
      expect(texts.filter(text => text === SKILL_LABELS[skill])).toHaveLength(2);
      expect(texts).toContain(String(score.skills[skill]));
    }
    const total = SKILL_IDS.reduce((sum, skill) => sum + score.skills[skill], 0);
    expect(texts).not.toContain(String(total));
    expect(texts).toContain(`Passed ${score.passed} of ${score.total}`);
    expect(texts).toContain('1 canary fired');
    expect(texts).toContain('Scripted input: yes, 4 of 170 events');
    expect(texts).toContain(SHARE_COPY.footer);
    expect(texts).toContain(HOST);
  });

  it('truncates a long run name to the column width', () => {
    const ctx = drawn(LONG_LABEL);
    const label = ctx.texts().find(entry => entry.text.startsWith(LONG_LABEL.slice(0, 8)));
    expect(label).toBeDefined();
    if (label === undefined) return;
    ctx.font = label.font;
    expect(ctx.measureText(label.text).width).toBeLessThanOrEqual(SHARE_LAYOUT.column.right - SHARE_LAYOUT.column.left);
  });

  it('leaves text that fits alone and marks cut text with three dots', () => {
    const ctx = new RecordingContext();
    ctx.font = '10px sans-serif';
    expect(fitText(ctx, 'short', 1000)).toBe('short');
    const cut = fitText(ctx, LONG_LABEL, 100);
    expect(cut.endsWith(SHARE_COPY.truncation)).toBe(true);
    expect(ctx.measureText(cut).width).toBeLessThanOrEqual(100);
  });

  it('marks a retired course in the meta line', () => {
    const retired = COURSES['spike-r2b'];
    const base = variedSummary();
    const summary: RunSummary = {
      ...base,
      course: retired.version,
      levels: retired.levels.map((level, index) => ({ ...(base.levels[index] ?? base.levels[0]), level: level.id }) as LevelResult),
    };
    const ctx = new RecordingContext();
    drawShareImage(ctx, summary, scoreOf(summary), { host: '' });
    expect(ctx.texts().some(entry => entry.text.startsWith(`spike-r2b ${SHARE_COPY.retired}`))).toBe(true);
    expect(ctx.texts().map(entry => entry.text)).not.toContain('');
  });
});

describe('renderShareImage', () => {
  it('renders exactly 1200 by 630 as PNG without touching the network', async () => {
    const ctx = new RecordingContext();
    const sizes: { width: number; height: number }[] = [];
    // jsdom has no canvas backend. The recording context stands in for CanvasRenderingContext2D.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback, type) {
      sizes.push({ width: this.width, height: this.height });
      callback(new Blob([new Uint8Array(PNG_BYTES)], { type: type ?? SHARE_IMAGE_MIME }));
    });
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const open = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const created = vi.spyOn(document, 'createElement');

    const summary = variedSummary(LONG_LABEL);
    const first = await renderShareImage(summary, scoreOf(summary));
    const second = await renderShareImage(summary, scoreOf(summary));

    expect(first.type).toBe(SHARE_IMAGE_MIME);
    expect(first.size).toBe(second.size);
    expect(sizes).toEqual([
      { width: SHARE_IMAGE_WIDTH, height: SHARE_IMAGE_HEIGHT },
      { width: SHARE_IMAGE_WIDTH, height: SHARE_IMAGE_HEIGHT },
    ]);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(created.mock.calls.map(call => call[0])).toEqual(['canvas', 'canvas']);
    vi.unstubAllGlobals();
  });

  it('rejects when the browser gives no 2D context', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const summary = variedSummary();
    await expect(renderShareImage(summary, scoreOf(summary))).rejects.toThrow();
  });

  it('rejects when the canvas cannot be encoded', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => new RecordingContext() as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => { callback(null); });
    const summary = variedSummary();
    await expect(renderShareImage(summary, scoreOf(summary))).rejects.toThrow();
  });
});

describe('waitForFonts', () => {
  it('asks for every face the card draws with', async () => {
    const load = vi.fn<(font: string) => Promise<unknown>>(() => Promise.resolve([]));
    await waitForFonts(load);
    expect(load.mock.calls.map(call => call[0])).toEqual([...SHARE_FONT_PROBES]);
  });

  it('gives up after the timeout so a stuck font never holds the image', async () => {
    vi.useFakeTimers();
    let settled = false;
    const pending = waitForFonts(() => new Promise(() => undefined)).then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(SHARE_LAYOUT.fontTimeoutMs - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(settled).toBe(true);
  });

  it('resolves at once without the Font Loading API, and when a load fails', async () => {
    await expect(waitForFonts(null)).resolves.toBeUndefined();
    await expect(waitForFonts(() => Promise.reject(new Error('missing')))).resolves.toBeUndefined();
  });
});
