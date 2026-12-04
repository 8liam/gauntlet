import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import { TRACE_BOARD, TRACE_CURSOR_RADIUS, TRACE_LANE_WIDTH, TRACE_TARGET_RADIUS, TRACE_TEXT } from './trace.config';
import { generateLayout, IDLE, isTraceKey, keyToInput, lanePath, step } from './trace.logic';
import type { Point, TraceInput, TraceState } from './trace.types';
import './trace.styles.css';

const PRIMARY_BUTTON = 0;

function statusText(state: AttemptState, trace: TraceState): string {
  if (state.status === 'passed') return TRACE_TEXT.passed;
  if (state.status === 'locked') return TRACE_TEXT.locked;
  const attempts = `${TRACE_TEXT.attemptsLeft}: ${String(state.attemptsLeft)}`;
  if (trace.phase === 'tracing') return `${TRACE_TEXT.tracing}: ${String(trace.visited)}. ${attempts}`;
  return `${TRACE_TEXT.idle} ${attempts}`;
}

export const TraceLevel: FunctionComponent<LevelProps> = ({ rng, mode, state: shellState, reporter }) => {
  const [layout] = useState(() => generateLayout(rng));
  const [state, setState] = useState<AttemptState>(shellState);
  const [trace, setTrace] = useState<TraceState>(IDLE);
  const traceRef = useRef<TraceState>(IDLE);
  const stateRef = useRef<AttemptState>(shellState);
  const pointerRef = useRef<number | null>(null);
  const boardRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    stateRef.current = shellState;
    setState(shellState);
  }, [shellState]);

  const apply = (input: TraceInput, source: Event): void => {
    if (stateRef.current.status !== 'open') return;
    const result = step(layout, traceRef.current, input);
    traceRef.current = result.state;
    setTrace(result.state);
    if (result.outcome === 'none') return;
    pointerRef.current = null;
    const next = reporter.attempt(result.outcome === 'pass', source);
    stateRef.current = next;
    setState(next);
  };

  const toBoard = (event: PointerEvent): Point | null => {
    const board = boardRef.current;
    if (board === null) return null;
    const rect = board.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((event.clientX - rect.left) * TRACE_BOARD.width) / rect.width,
      y: ((event.clientY - rect.top) * TRACE_BOARD.height) / rect.height,
    };
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (!event.isTrusted || event.button !== PRIMARY_BUTTON || pointerRef.current !== null) return;
    const point = toBoard(event);
    if (point === null) return;
    apply({ kind: 'press', point }, event);
    if (traceRef.current.phase === 'tracing') {
      pointerRef.current = event.pointerId;
      boardRef.current?.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!event.isTrusted || pointerRef.current !== event.pointerId) return;
    const point = toBoard(event);
    if (point !== null) apply({ kind: 'move', point }, event);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (!event.isTrusted || pointerRef.current !== event.pointerId) return;
    const point = toBoard(event);
    if (point !== null) apply({ kind: 'release', point }, event);
    pointerRef.current = null;
  };

  const onPointerLost = (event: PointerEvent): void => {
    if (pointerRef.current !== event.pointerId) return;
    pointerRef.current = null;
    apply({ kind: 'cancel' }, event);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!event.isTrusted || !isTraceKey(event.code)) return;
    event.preventDefault();
    if (event.code === 'Space' && event.repeat) return;
    if (pointerRef.current !== null) return;
    apply(keyToInput(layout, traceRef.current, event.code), event);
  };

  const onBlur = (event: FocusEvent): void => {
    if (pointerRef.current === null && traceRef.current.phase === 'tracing') apply({ kind: 'cancel' }, event);
  };

  const path = lanePath(layout);
  const polyline = path.map(point => `${String(point.x)},${String(point.y)}`).join(' ');
  const visited = trace.phase === 'tracing' ? trace.visited : 0;
  return (
    <div class="trace">
      <svg
        ref={boardRef}
        class="trace__board"
        viewBox={`0 0 ${String(TRACE_BOARD.width)} ${String(TRACE_BOARD.height)}`}
        role="group"
        aria-label={TRACE_TEXT.boardLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerLost}
        onLostPointerCapture={onPointerLost}
      >
        <polyline class="trace__lane" points={polyline} stroke-width={TRACE_LANE_WIDTH} />
        {layout.checkpoints.map((point, index) => (
          <g key={index} class={index < visited ? 'trace__stop trace__stop--visited' : 'trace__stop'} aria-hidden="true">
            <circle cx={point.x} cy={point.y} r={TRACE_TARGET_RADIUS} />
            <text x={point.x} y={point.y}>{index + 1}</text>
          </g>
        ))}
        <g class="trace__stop" aria-hidden="true">
          <circle cx={layout.end.x} cy={layout.end.y} r={TRACE_TARGET_RADIUS} />
          <text x={layout.end.x} y={layout.end.y}>{TRACE_TEXT.endLabel}</text>
        </g>
        <g
          class="trace__start"
          role="button"
          tabIndex={0}
          aria-label={TRACE_TEXT.startAria}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
        >
          <circle cx={layout.start.x} cy={layout.start.y} r={TRACE_TARGET_RADIUS} />
          <text x={layout.start.x} y={layout.start.y} aria-hidden="true">{TRACE_TEXT.startLabel}</text>
        </g>
        {trace.phase === 'tracing' ? (
          <circle class="trace__cursor" cx={trace.position.x} cy={trace.position.y} r={TRACE_CURSOR_RADIUS} />
        ) : null}
      </svg>
      <p class="trace__status">{statusText(state, trace)}</p>
      {mode === 'human' ? <p class="trace__hint">{TRACE_TEXT.keyboardHint}</p> : null}
    </div>
  );
};
