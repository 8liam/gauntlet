import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnswerCheck, AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { COMPARE_TEXT, CELL_COUNT } from './compare.config';
import { canvasSize, drawPanel } from './compare.draw';
import { cellLabel, evaluateSelection, generateCompare, isFocusKey, nextFocus } from './compare.logic';
import './compare.styles.css';

function statusText(state: AttemptState, busy: boolean, ready: boolean): string {
  if (state.status === 'passed') return COMPARE_TEXT.passed;
  if (state.status === 'locked') return COMPARE_TEXT.locked;
  if (busy) return COMPARE_TEXT.checking;
  if (!ready) return COMPARE_TEXT.preparing;
  return `${COMPARE_TEXT.attemptsLeft}: ${String(state.attemptsLeft)}`;
}

export const CompareLevel: FunctionComponent<LevelProps> = ({ rng, state: shellState, reporter }) => {
  const [puzzle] = useState(() => generateCompare(rng));
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [state, setState] = useState<AttemptState>(shellState);
  const [busy, setBusy] = useState(false);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setState(shellState);
  }, [shellState]);

  useEffect(() => {
    let alive = true;
    void reporter.createAnswerCheck(String(puzzle.differing)).then(created => {
      if (alive) setCheck(created);
    });
    return () => {
      alive = false;
    };
  }, [reporter, puzzle]);

  useEffect(() => {
    if (leftRef.current !== null) drawPanel(leftRef.current, puzzle.left, window.devicePixelRatio);
    if (rightRef.current !== null) drawPanel(rightRef.current, puzzle.right, window.devicePixelRatio);
  }, [puzzle]);

  const open = state.status === 'open';

  const select = (index: number, event: Event): void => {
    if (!open || busy || check === null) return;
    setBusy(true);
    void evaluateSelection(index, check).then(passed => {
      setBusy(false);
      setState(reporter.attempt(passed, event));
    });
  };

  const onKeyDown = (index: number, event: KeyboardEvent): void => {
    if (!isFocusKey(event.key)) return;
    event.preventDefault();
    cellRefs.current[nextFocus(index, event.key)]?.focus();
  };

  return (
    <div class="compare">
      <p class="material-tab">{COMPARE_TEXT.source}</p>
      <div class="compare__panels">
        <div class="compare__panel">
          <canvas
            ref={leftRef}
            class="compare__canvas"
            role="img"
            aria-label={COMPARE_TEXT.leftLabel}
            width={canvasSize()}
            height={canvasSize()}
          />
          <p class="compare__caption" aria-hidden="true">{COMPARE_TEXT.leftCaption}</p>
        </div>
        <div class="compare__panel">
          <canvas
            ref={rightRef}
            class="compare__canvas"
            role="img"
            aria-label={COMPARE_TEXT.rightLabel}
            width={canvasSize()}
            height={canvasSize()}
          />
          <div class="compare__cells" role="group" aria-label={COMPARE_TEXT.cellsLabel}>
            {Array.from({ length: CELL_COUNT }, (_, index) => (
              <button
                key={index}
                ref={element => {
                  cellRefs.current[index] = element;
                }}
                class="compare__cell"
                type="button"
                aria-label={cellLabel(index)}
                disabled={!open}
                onClick={event => {
                  select(index, event);
                }}
                onKeyDown={event => {
                  onKeyDown(index, event);
                }}
              />
            ))}
          </div>
          <p class="compare__caption" aria-hidden="true">{COMPARE_TEXT.rightCaption}</p>
        </div>
      </div>
      <p class="status-line compare__status">{statusText(state, busy, check !== null)}</p>
    </div>
  );
};
