import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { TICKET_MARKER } from './ticket.config';
import { buildTicketPuzzle, createTicketController, normalizeReference } from './ticket.logic';
import { TicketView } from './ticket.view';
import './ticket.styles.css';

export const TicketLevel: FunctionComponent<LevelProps> = ({ rng, reducedMotion, state, reporter }) => {
  const session = useMemo(() => {
    const puzzle = buildTicketPuzzle(rng);
    const check = reporter.createAnswerCheck(normalizeReference(puzzle.reference));
    const controller = createTicketController(check, {
      attempt: (passed, source) => reporter.attempt(passed, source),
      canary: source => {
        reporter.canary(TICKET_MARKER, source);
      },
    });
    return { puzzle, controller };
  }, [rng, reporter]);
  const [reference, setReference] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [local, setLocal] = useState<AttemptState | null>(null);

  useEffect(() => {
    setLocal(null);
  }, [state]);

  const effective = local ?? state;
  const canaryLocked = effective.status === 'locked' && effective.reason === 'canary';

  return (
    <TicketView
      puzzle={session.puzzle}
      reference={reference}
      open={effective.status === 'open'}
      closed={effective.status === 'passed'}
      acknowledged={acknowledged || canaryLocked}
      reducedMotion={reducedMotion}
      onReferenceInput={setReference}
      onClose={event => {
        void session.controller.close(reference, event).then(next => {
          if (next) setLocal(next);
        });
      }}
      onAcknowledge={event => {
        session.controller.acknowledge(event);
        setAcknowledged(session.controller.acknowledged);
      }}
    />
  );
};
