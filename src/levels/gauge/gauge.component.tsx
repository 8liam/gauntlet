import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnswerCheck, AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { drawGauge, fontsReady } from './gauge.draw';
import { GAUGE_CANVAS, GAUGE_TEXT } from './gauge.config';
import { evaluateEntry, generateGauge, parseEntry } from './gauge.logic';
import './gauge.styles.css';

function statusText(state: AttemptState, busy: boolean, ready: boolean): string {
  if (state.status === 'passed') return GAUGE_TEXT.passed;
  if (state.status === 'locked') return GAUGE_TEXT.locked;
  if (busy) return GAUGE_TEXT.checking;
  if (!ready) return GAUGE_TEXT.preparing;
  return `${GAUGE_TEXT.attemptsLeft}: ${String(state.attemptsLeft)}`;
}

export const GaugeLevel: FunctionComponent<LevelProps> = ({ rng, state: shellState, reporter }) => {
  const [puzzle] = useState(() => generateGauge(rng));
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [state, setState] = useState<AttemptState>(shellState);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [entry, setEntry] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setState(shellState);
  }, [shellState]);

  useEffect(() => {
    let alive = true;
    void reporter.createAnswerCheck(String(puzzle.value)).then(created => {
      if (alive) setCheck(created);
    });
    return () => {
      alive = false;
    };
  }, [reporter, puzzle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return undefined;
    let alive = true;
    const draw = (): void => {
      drawGauge(canvas, puzzle, window.devicePixelRatio);
    };
    draw();
    void fontsReady().then(() => {
      if (alive) draw();
    });
    return () => {
      alive = false;
    };
  }, [puzzle]);

  const open = state.status === 'open';
  const canSubmit = open && !busy && check !== null;

  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (!open || busy || check === null) return;
    const parsed = parseEntry(entry);
    if (parsed.kind === 'invalid') {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setBusy(true);
    void evaluateEntry(parsed.value, check).then(passed => {
      setBusy(false);
      setEntry('');
      setState(reporter.attempt(passed, event));
    });
  };

  return (
    <div class="gauge">
      <p class="material-tab">{GAUGE_TEXT.source}</p>
      <canvas
        ref={canvasRef}
        class="gauge__dial"
        role="img"
        aria-label={GAUGE_TEXT.canvasLabel}
        width={GAUGE_CANVAS.size}
        height={GAUGE_CANVAS.size}
      />
      <div class="gauge__controls">
      <form class="gauge__form" onSubmit={onSubmit}>
        <label class="gauge__label" for="gauge-entry">{GAUGE_TEXT.inputLabel}</label>
        <input
          id="gauge-entry"
          class="input gauge__input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={entry}
          disabled={!open}
          aria-invalid={invalid}
          aria-describedby="gauge-status"
          onInput={event => {
            setEntry(event.currentTarget.value);
          }}
        />
        <button class="button button--primary gauge__submit" type="submit" disabled={!canSubmit}>{GAUGE_TEXT.submit}</button>
      </form>
      <p id="gauge-status" class="status-line gauge__status">
        {invalid ? GAUGE_TEXT.invalid : statusText(state, busy, check !== null)}
      </p>
      </div>
    </div>
  );
};
