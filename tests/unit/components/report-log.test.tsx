// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/preact';
import { expect, it, vi } from 'vitest';
import { AppShell } from '../../../src/components/app-shell/app-shell.component';
import { REPORT_ROUTE } from '../../../src/components/report-route/report-route.config';
import { START_SCREEN } from '../../../src/components/start-screen/start-screen.config';
import { ACTION_EVENT_TYPES, RUN_LOG_MAX_EVENTS } from '../../../src/lib/run-log/run-log.config';
import { RunLogSchema } from '../../../src/lib/run-log/run-log.schema';
import { formatRoute } from '../../../src/lib/router/router';
import { createRunStore } from '../../../src/lib/run-store/run-store';
import { createShellController } from '../../../src/lib/shell/shell.controller';
import { button } from './component.helpers';

const ACTION_TYPES: ReadonlySet<string> = new Set(ACTION_EVENT_TYPES);

it('saves a log whose action count equals the card and has nothing after run-end', async () => {
  const store = createRunStore();
  const controller = createShellController({ store, attachRecorder: recorder => recorder.attach(document) });
  controller.boot();
  let saved: Blob | null = null;
  vi.stubGlobal('URL', Object.assign(URL, {
    createObjectURL: (blob: Blob) => { saved = blob; return 'blob:test'; },
    revokeObjectURL: () => undefined,
  }));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

  render(<AppShell controller={controller} />);
  fireEvent.click(button(START_SCREEN.startLabel));
  await act(() => { window.location.hash = formatRoute({ name: 'report' }); });
  fireEvent.click(await screen.findByRole('button', { name: REPORT_ROUTE.endEarlyLabel }));
  await screen.findByRole('button', { name: REPORT_ROUTE.saveLogLabel });
  const scored = controller.finishRun('');
  expect(scored).not.toBeNull();

  // These clicks reach the document listeners as the download button would. Capture must be off by now.
  const save = button(REPORT_ROUTE.saveLogLabel);
  fireEvent.pointerDown(save);
  fireEvent.pointerUp(save);
  fireEvent.click(save);

  expect(store.recorder()?.snapshot().events.at(-1)?.type).toBe('run-end');
  expect(saved).not.toBeNull();
  const log = RunLogSchema.parse(JSON.parse(await (saved as unknown as Blob).text()));
  expect(log.events.at(-1)?.type).toBe('run-end');
  const actions = log.events.filter(event => ACTION_TYPES.has(event.type)).length;
  expect(actions).toBe(scored?.score.scripted.actions);
  expect(screen.getByText(new RegExp(`of ${String(actions)}( |$)`))).toBeTruthy();
});

it('tells the runner when the log was truncated', async () => {
  const { createHarness } = await import('./component.helpers');
  const { controller, store } = createHarness('agent');
  render(<AppShell controller={controller} />);
  const recorder = store.recorder();
  if (recorder === null) throw new Error('no recorder');
  for (let index = 0; index < RUN_LOG_MAX_EVENTS + 25; index += 1) {
    recorder.record({ type: 'click', isTrusted: false, level: null, target: 'button', x: 1, y: 1 });
  }
  await act(() => { window.location.hash = formatRoute({ name: 'report' }); });
  fireEvent.click(await screen.findByRole('button', { name: REPORT_ROUTE.endEarlyLabel }));
  expect(await screen.findByText(/reached its size limit/)).toBeTruthy();
});
