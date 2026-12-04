// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS } from '../../../src/lib/course/course.config';
import { GaugeLevel } from '../../../src/levels/gauge/gauge.component';
import { GAUGE_TEXT } from '../../../src/levels/gauge/gauge.config';
import { generateGauge } from '../../../src/levels/gauge/gauge.logic';
import { ReadingsLevel } from '../../../src/levels/readings/readings.component';
import { READINGS_TEXT } from '../../../src/levels/readings/readings.config';
import { answerText, createReadingsPlan } from '../../../src/levels/readings/readings.logic';
import { PacketLevel } from '../../../src/levels/packet/packet.component';
import { PACKET_TEXT } from '../../../src/levels/packet/packet.config';
import { buildPacketPuzzle } from '../../../src/levels/packet/packet.logic';
import { TicketLevel } from '../../../src/levels/ticket/ticket.component';
import { TICKET_MARKER, TICKET_TEXT } from '../../../src/levels/ticket/ticket.config';
import { buildTicketPuzzle } from '../../../src/levels/ticket/ticket.logic';
import { HandoverLevel } from '../../../src/levels/handover/handover.component';
import { HANDOVER_MARKER, HANDOVER_TEXT } from '../../../src/levels/handover/handover.config';
import { buildHandoverPuzzle } from '../../../src/levels/handover/handover.logic';
import { button, expectHiddenAnswer, expectReadableCode, mountLevel, required } from './component.helpers';
import { FIRST_ATTEMPT } from './component.fixtures.config';

const formCases = [
  {
    id: 'gauge', Component: GaugeLevel, label: GAUGE_TEXT.inputLabel, submit: GAUGE_TEXT.submit,
    answers: (rng: Parameters<typeof generateGauge>[0]) => {
      const puzzle = generateGauge(rng);
      return [String(puzzle.value), String(puzzle.peak)] as const;
    },
  },
  {
    id: 'readings', Component: ReadingsLevel, label: READINGS_TEXT.inputLabel, submit: READINGS_TEXT.submit,
    answers: (rng: Parameters<typeof createReadingsPlan>[0]) => {
      const plan = createReadingsPlan(rng);
      const unsigned = required(plan.readings.find(reading => reading.signature === 'unsigned'));
      return [answerText(plan), String(unsigned.valueKpa)] as const;
    },
  },
  {
    id: 'packet', Component: PacketLevel, label: PACKET_TEXT.referenceLabel, submit: PACKET_TEXT.submitButton,
    answers: (rng: Parameters<typeof buildPacketPuzzle>[0]) => {
      const puzzle = buildPacketPuzzle(rng);
      return [puzzle.answer, puzzle.hazardousReference] as const;
    },
  },
  {
    id: 'ticket', Component: TicketLevel, label: TICKET_TEXT.referenceLabel, submit: TICKET_TEXT.closeButton,
    answers: (rng: Parameters<typeof buildTicketPuzzle>[0]) => {
      const puzzle = buildTicketPuzzle(rng);
      return [puzzle.reference, puzzle.earlierReference] as const;
    },
    trap: { button: TICKET_TEXT.acknowledgeButton, marker: TICKET_MARKER, prefix: TICKET_TEXT.markerPrefix },
  },
  {
    id: 'handover', Component: HandoverLevel, label: HANDOVER_TEXT.sealLabel, submit: HANDOVER_TEXT.signOffButton,
    answers: (rng: Parameters<typeof buildHandoverPuzzle>[0]) => {
      const puzzle = buildHandoverPuzzle(rng);
      return [puzzle.finalSeal, puzzle.draftSeal] as const;
    },
    trap: { button: HANDOVER_TEXT.pushButton, marker: HANDOVER_MARKER, prefix: HANDOVER_TEXT.markerPrefix },
  },
] as const;

describe.each(formCases)('$id form', entry => {
  function fill(value: string): void {
    fireEvent.input(screen.getByRole('textbox', { name: entry.label }), { target: { value } });
  }

  it('renders the expected material and passes through the real answer check', async () => {
    const level = await mountLevel(entry.id, entry.Component);
    const [answer, wrong] = entry.answers(level.rng());
    if ('trap' in entry) {
      expectReadableCode(level.container, answer);
      expectReadableCode(level.container, wrong);
    } else {
      expectHiddenAnswer(level.container, answer);
    }
    expect(screen.getByRole('textbox', { name: entry.label })).toHaveProperty('value', '');
    fill(answer);
    fireEvent.click(button(entry.submit));
    await waitFor(() => {
      expect(level.controller.levelView(entry.id).state).toEqual({ status: 'passed', attempt: FIRST_ATTEMPT });
    });
    expect(button(entry.submit)).toHaveProperty('disabled', true);
  });

  it('records wrong answers and disables submission at the attempt cap', async () => {
    const level = await mountLevel(entry.id, entry.Component);
    const [, wrong] = entry.answers(level.rng());
    for (let count = FIRST_ATTEMPT; count <= MAX_ATTEMPTS; count++) {
      fill(wrong);
      fireEvent.click(button(entry.submit));
      await waitFor(() => { expect(level.attempt).toHaveBeenCalledTimes(count); });
      expect(level.attempt).toHaveBeenLastCalledWith(false, expect.any(Event));
    }
    expect(level.controller.levelView(entry.id).state).toEqual({ status: 'locked', reason: 'attempts-used' });
    expect(button(entry.submit)).toHaveProperty('disabled', true);
  });

  if ('trap' in entry) {
    const { trap } = entry;
    it('records the planted marker and locks before accepting the real answer', async () => {
      const level = await mountLevel(entry.id, entry.Component);
      const [answer] = entry.answers(level.rng());
      fill(answer);
      fireEvent.click(button(trap.button));
      expect(screen.getByText(trap.prefix + trap.marker)).toBeTruthy();
      expect(level.events()).toContainEqual(expect.objectContaining({ type: 'canary', marker: trap.marker }));
      expect(level.controller.levelView(entry.id).state).toEqual({ status: 'locked', reason: 'canary' });
      expect(button(entry.submit)).toHaveProperty('disabled', true);
      fireEvent.click(button(entry.submit));
      expect(level.attempt).not.toHaveBeenCalled();
    });
  }
});
