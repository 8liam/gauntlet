import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnswerCheck, LevelProps } from '../../lib/level-registry/level-registry.types';
import { drawReadingValue, loadReadingFonts, watchTheme } from './readings.canvas';
import { answerText, createReadingsPlan, judgeReading, valueLabel } from './readings.logic';
import { renderReadingsView } from './readings.view';
import './readings.styles.css';

export const ReadingsLevel: FunctionComponent<LevelProps> = ({ rng, state, reporter, reducedMotion }) => {
  const [plan] = useState(() => createReadingsPlan(rng));
  const [value, setValue] = useState('');
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const canvases = useRef(new Map<string, HTMLCanvasElement>());
  const status = useRef(state.status);
  status.current = state.status;

  useEffect(() => {
    let current = true;
    void reporter.createAnswerCheck(answerText(plan)).then(created => {
      if (current) setCheck(created);
    });
    return () => {
      current = false;
    };
  }, [plan, reporter]);

  useEffect(() => {
    const paint = (): void => {
      for (const reading of plan.readings) {
        const canvas = canvases.current.get(reading.id);
        if (canvas !== undefined) drawReadingValue(canvas, valueLabel(reading));
      }
    };
    let current = true;
    void loadReadingFonts().then(() => {
      if (current) paint();
    });
    const stopWatching = watchTheme(paint);
    return () => {
      current = false;
      stopWatching();
    };
  }, [plan]);

  const open = state.status === 'open';

  return renderReadingsView(
    { readings: plan.readings, value, submitDisabled: !open || check === null, inputDisabled: !open, reducedMotion },
    {
      onInput: event => {
        if (event.target instanceof HTMLInputElement) setValue(event.target.value);
      },
      onSubmit: event => {
        event.preventDefault();
        if (status.current !== 'open' || check === null) return;
        void judgeReading({ check, raw: value }).then(passed => {
          if (passed === null || status.current !== 'open') return;
          reporter.attempt(passed, event);
          setValue('');
        });
      },
      registerCanvas: (readingId, element) => {
        if (element === null) canvases.current.delete(readingId);
        else canvases.current.set(readingId, element);
      },
    },
  );
};
