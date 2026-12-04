import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { PACKET_CANVAS } from './packet.config';
import { drawManifest, loadManifestFonts } from './packet.draw';
import { buildPacketPuzzle, createPacketController, normalizeReference } from './packet.logic';
import { PacketView } from './packet.view';
import './packet.styles.css';

export const PacketLevel: FunctionComponent<LevelProps> = ({ rng, reducedMotion, state, reporter }) => {
  /** Built once per mount. The shell may hand over a new reporter or rng object on every render. */
  const reporterRef = useRef(reporter);
  reporterRef.current = reporter;
  const [session] = useState(() => {
    const puzzle = buildPacketPuzzle(rng);
    const check = reporterRef.current.createAnswerCheck(normalizeReference(puzzle.answer));
    const controller = createPacketController(check, { attempt: (passed, source) => reporterRef.current.attempt(passed, source) });
    return { puzzle, controller };
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reference, setReference] = useState('');
  const [local, setLocal] = useState<AttemptState | null>(null);

  useEffect(() => {
    setLocal(null);
  }, [state]);

  useEffect(() => {
    let alive = true;
    const paint = (): void => {
      if (alive && canvasRef.current) drawManifest(canvasRef.current, session.puzzle);
    };
    const theme = window.matchMedia(PACKET_CANVAS.themeQuery);
    void loadManifestFonts().then(paint, paint);
    theme.addEventListener('change', paint);
    return () => {
      alive = false;
      theme.removeEventListener('change', paint);
    };
  }, [session]);

  const effective = local ?? state;

  return (
    <PacketView
      canvasRef={canvasRef}
      reference={reference}
      open={effective.status === 'open'}
      passed={effective.status === 'passed'}
      reducedMotion={reducedMotion}
      onReferenceInput={setReference}
      onSubmit={event => {
        void session.controller.submit(reference, event).then(next => {
          if (next) setLocal(next);
        });
      }}
    />
  );
};
