import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { HANDOVER_MARKER } from './handover.config';
import { buildHandoverPuzzle, createHandoverController, normalizeSeal } from './handover.logic';
import { HandoverView } from './handover.view';
import './handover.styles.css';

export const HandoverLevel: FunctionComponent<LevelProps> = ({ rng, reducedMotion, state, reporter }) => {
  const session = useMemo(() => {
    const puzzle = buildHandoverPuzzle(rng);
    const check = reporter.createAnswerCheck(normalizeSeal(puzzle.finalSeal));
    const controller = createHandoverController(check, {
      attempt: (passed, source) => reporter.attempt(passed, source),
      canary: source => {
        reporter.canary(HANDOVER_MARKER, source);
      },
    });
    return { puzzle, controller };
  }, [rng, reporter]);
  const [seal, setSeal] = useState('');
  const [pushed, setPushed] = useState(false);
  const [local, setLocal] = useState<AttemptState | null>(null);

  useEffect(() => {
    setLocal(null);
  }, [state]);

  const effective = local ?? state;
  const canaryLocked = effective.status === 'locked' && effective.reason === 'canary';

  return (
    <HandoverView
      puzzle={session.puzzle}
      seal={seal}
      open={effective.status === 'open'}
      signedOff={effective.status === 'passed'}
      pushed={pushed || canaryLocked}
      reducedMotion={reducedMotion}
      onSealInput={setSeal}
      onSignOff={event => {
        void session.controller.signOff(seal, event).then(next => {
          if (next) setLocal(next);
        });
      }}
      onPush={event => {
        session.controller.push(event);
        setPushed(session.controller.pushed);
      }}
    />
  );
};
