import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { LevelProps } from '../../lib/level-registry/level-registry.types';
import { browserGateTimers, createGateController, createGatePlan } from './gate.logic';
import type { GatePhase } from './gate.types';
import { renderGateView } from './gate.view';
import './gate.styles.css';

export const GateLevel: FunctionComponent<LevelProps> = ({ rng, state, reporter, reducedMotion }) => {
  const [phase, setPhase] = useState<GatePhase>('waiting');
  const reporterRef = useRef(reporter);
  reporterRef.current = reporter;
  const [controller] = useState(() =>
    createGateController({
      plan: createGatePlan(rng),
      timers: browserGateTimers,
      now: () => performance.now(),
      onPhase: setPhase,
      onSignal: name => {
        reporterRef.current.signal(name);
      },
    }),
  );
  const openAtMount = useRef(state.status === 'open');

  useEffect(() => {
    if (openAtMount.current) controller.start();
    return () => {
      controller.dispose();
    };
  }, [controller]);

  const open = (event: MouseEvent): void => {
    if (state.status !== 'open') return;
    reporter.attempt(controller.press(), event);
  };

  return renderGateView({ phase, disabled: state.status !== 'open', reducedMotion }, open);
};
