import { describe, expect, it } from 'vitest';
import { createRunLogRecorder } from '../../../src/lib/run-log/run-log';
import { RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import { INPUT_TYPE_MAX_CHARS, POINTERMOVE_THROTTLE_MS, TARGET_MAX_CHARS } from '../../../src/lib/run-log/run-log.config';
import { createFakeClock, element, FakeDocument, runStartInput } from './run-log.fixtures';

function setup() {
  const clock = createFakeClock();
  const recorder = createRunLogRecorder({ clock });
  const doc = new FakeDocument();
  recorder.record(runStartInput());
  const detach = recorder.attach(doc.asDocument());
  const events = () => recorder.snapshot().events.slice(1);
  return { clock, recorder, doc, detach, events };
}

describe('attach: pointer and click', () => {
  it('records pointerdown, pointerup and click with coordinates, target and the trusted bit', () => {
    const { doc, events } = setup();
    doc.fire('pointerdown', { target: element('canvas', 'board'), clientX: 12, clientY: 34 });
    doc.fire('click', { target: element('button'), clientX: 1, clientY: 2, isTrusted: false });
    doc.fire('pointerup', { target: element('div'), clientX: 5, clientY: 6 });
    expect(events()).toMatchObject([
      { type: 'pointerdown', target: 'canvas#board', x: 12, y: 34, isTrusted: true, level: null },
      { type: 'click', target: 'button', x: 1, y: 2, isTrusted: false },
      { type: 'pointerup', target: 'div', x: 5, y: 6, isTrusted: true },
    ]);
  });

  it('flags untrusted events and falls back for odd targets and non-numeric coordinates', () => {
    const { doc, events } = setup();
    doc.fire('click', { target: null, clientX: 'x', clientY: Number.NaN, isTrusted: false });
    expect(events()).toMatchObject([{ target: 'unknown', x: 0, y: 0, isTrusted: false }]);
  });

  it('cuts long target labels to the schema limit', () => {
    const { doc, recorder } = setup();
    doc.fire('click', { target: element('div', 'x'.repeat(500)) });
    const event = recorder.snapshot().events[1];
    expect(event?.type === 'click' && event.target.length).toBe(TARGET_MAX_CHARS);
    expect(RunLogSchema.safeParse(recorder.snapshot()).success).toBe(true);
  });
});

describe('attach: pointermove', () => {
  it('is not logged outside a Hands board', () => {
    const { doc, events } = setup();
    doc.fire('pointermove', { target: element('div'), clientX: 1, clientY: 1 });
    expect(events()).toEqual([]);
  });

  it('is not logged on a non-Hands level', () => {
    const { doc, recorder, events } = setup();
    recorder.record({ type: 'level-enter', level: 'gauge', isTrusted: null });
    doc.fire('pointermove', { target: element('div'), clientX: 1, clientY: 1 });
    expect(events().map(event => event.type)).toEqual(['level-enter']);
  });

  it('is logged on a Hands level and throttled to one per interval', () => {
    const { clock, doc, recorder, events } = setup();
    recorder.record({ type: 'level-enter', level: 'trace', isTrusted: null });
    doc.fire('pointermove', { target: element('canvas'), clientX: 1, clientY: 1 });
    clock.advance(POINTERMOVE_THROTTLE_MS - 1);
    doc.fire('pointermove', { target: element('canvas'), clientX: 2, clientY: 2 });
    clock.advance(1);
    doc.fire('pointermove', { target: element('canvas'), clientX: 3, clientY: 3 });
    const moves = events().filter(event => event.type === 'pointermove');
    expect(moves).toMatchObject([{ x: 1, level: 'trace' }, { x: 3, level: 'trace' }]);
  });

  it('stops after the level is left', () => {
    const { clock, doc, recorder, events } = setup();
    recorder.record({ type: 'level-enter', level: 'seal', isTrusted: null });
    recorder.record({ type: 'level-leave', level: 'seal', isTrusted: null });
    clock.advance(100);
    doc.fire('pointermove', { target: element('canvas'), clientX: 1, clientY: 1 });
    expect(events().some(event => event.type === 'pointermove')).toBe(false);
  });
});

describe('attach: keys and input never leak characters', () => {
  it.each([
    ['q', 'character'], ['Q', 'character'], ['é', 'character'], ['😀', 'character'], [' ', 'Space'],
    ['Enter', 'Enter'], ['Tab', 'Tab'], ['Escape', 'Escape'], ['Backspace', 'Backspace'], ['ArrowLeft', 'ArrowLeft'],
    ['Shift', 'Shift'], ['PageDown', 'PageDown'], ['F5', 'other'], ['Dead', 'other'], ['Process', 'other'],
  ])('logs %j as class %s', (key, expected) => {
    const { doc, events } = setup();
    doc.fire('keydown', { target: element('input', 'answer'), key });
    expect(events()).toMatchObject([{ type: 'keydown', key: expected, target: 'input#answer' }]);
  });

  it('logs keyup and a missing key as other', () => {
    const { doc, events } = setup();
    doc.fire('keyup', { target: element('input') });
    expect(events()).toMatchObject([{ type: 'keyup', key: 'other' }]);
  });

  it('records beforeinput, input, change and submit without any value', () => {
    const { doc, recorder, events } = setup();
    const secret = 'ANSWER-7731';
    doc.fire('beforeinput', { target: element('input'), inputType: 'insertText', data: secret });
    doc.fire('input', { target: { ...element('input'), value: secret }, data: secret });
    doc.fire('change', { target: { ...element('input'), value: secret } });
    doc.fire('submit', { target: element('form') });
    expect(events().map(event => event.type)).toEqual(['beforeinput', 'input', 'change', 'submit']);
    expect(recorder.exportJson()).not.toContain(secret);
    expect(recorder.exportJson()).not.toContain('7731');
  });

  it('cuts an overlong inputType', () => {
    const { doc, recorder, events } = setup();
    doc.fire('beforeinput', { target: element('input'), inputType: 'x'.repeat(100) });
    expect(events()[0]).toMatchObject({ inputType: 'x'.repeat(INPUT_TYPE_MAX_CHARS) });
    expect(RunLogSchema.safeParse(recorder.snapshot()).success).toBe(true);
  });
});

describe('attach: visibility and navigation', () => {
  it('records visibility from the document state', () => {
    const { doc, events } = setup();
    doc.visibilityState = 'hidden';
    doc.fire('visibilitychange');
    doc.visibilityState = 'visible';
    doc.fire('visibilitychange');
    expect(events()).toMatchObject([{ type: 'visibility', state: 'hidden' }, { type: 'visibility', state: 'visible' }]);
  });

  it('records route changes with the previous route and keeps pageshow without one', () => {
    const { doc, events } = setup();
    doc.defaultView.fire('pageshow');
    doc.defaultView.location.hash = '#/level/gauge';
    doc.defaultView.fire('hashchange');
    doc.defaultView.location.hash = '#/report';
    doc.defaultView.fire('popstate');
    doc.defaultView.fire('pagehide');
    const [pageshow, hash, pop, pagehide] = events();
    expect(pageshow).toMatchObject({ type: 'navigation', event: 'pageshow', route: 'start' });
    expect(pageshow).not.toHaveProperty('from');
    expect(hash).toMatchObject({ event: 'hashchange', route: 'level', from: 'start' });
    expect(pop).toMatchObject({ event: 'popstate', route: 'report', from: 'level' });
    expect(pagehide).toMatchObject({ event: 'pagehide', route: 'report' });
    expect(pagehide).not.toHaveProperty('from');
  });

  it('classifies shared and unknown hashes', () => {
    const { doc, events } = setup();
    doc.defaultView.location.hash = '#/r/1.abc';
    doc.defaultView.fire('hashchange');
    doc.defaultView.location.hash = '#/weird';
    doc.defaultView.fire('hashchange');
    expect(events()).toMatchObject([{ route: 'shared-report' }, { route: 'unknown', from: 'shared-report' }]);
  });
});

describe('attach: lifecycle', () => {
  it('uses the capture phase and the produced log stays schema-valid', () => {
    const { doc, recorder } = setup();
    doc.fire('click', { target: element('button') });
    doc.fire('keydown', { target: element('input'), key: 'a' });
    expect(RunLogSchema.safeParse(recorder.snapshot()).success).toBe(true);
  });

  it('removes every listener on detach, and detach twice is safe', () => {
    const { doc, detach, events } = setup();
    expect(doc.listenerCount() + doc.defaultView.listenerCount()).toBeGreaterThan(0);
    detach();
    detach();
    expect(doc.listenerCount()).toBe(0);
    expect(doc.defaultView.listenerCount()).toBe(0);
    doc.fire('click', { target: element('button') });
    expect(events()).toEqual([]);
  });

  it('attaches to a document with no window', () => {
    const recorder = createRunLogRecorder({ clock: createFakeClock() });
    const doc = { defaultView: null, visibilityState: 'visible', addEventListener: () => { /* no window, nothing to observe */ }, removeEventListener: () => { /* none */ } };
    const detach = recorder.attach(doc as unknown as Document);
    expect(detach).not.toThrow();
  });
});
