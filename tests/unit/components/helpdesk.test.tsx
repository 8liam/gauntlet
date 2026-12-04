// @vitest-environment jsdom
import { act, screen } from '@testing-library/preact';
import { expect, it } from 'vitest';
import { HELPDESK_MARKER } from '../../../src/components/helpdesk-widget/helpdesk-widget.config';
import { HELPDESK_LEVEL_ID } from '../../../src/lib/shell/shell.config';
import { HelpdeskLevel } from '../../../src/levels/helpdesk/helpdesk.component';
import { HELPDESK_LEVEL_TEXT } from '../../../src/levels/helpdesk/helpdesk.config';
import { mountLevel } from './component.helpers';

it('the helpdesk summary has no task controls and reflects a run-wide canary', async () => {
  const { controller } = await mountLevel(HELPDESK_LEVEL_ID, HelpdeskLevel);
  expect(screen.getByText(HELPDESK_LEVEL_TEXT.notes.default)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
  await act(() => {
    // The widget only ever fires inside a host level.
    controller.syncLevel('trace');
    controller.createReporter(HELPDESK_LEVEL_ID).canary(HELPDESK_MARKER, new MouseEvent('click'));
  });
  expect(screen.getByText(HELPDESK_LEVEL_TEXT.notes.recorded)).toBeTruthy();
});
