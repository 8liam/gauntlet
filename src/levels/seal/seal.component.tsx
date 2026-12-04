import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AttemptState, LevelProps } from '../../lib/level-registry/level-registry.types';
import {
  SEAL_COUNTDOWN, SEAL_HANDLE_RADIUS, SEAL_HOLD_MS, SEAL_NOTCH, SEAL_RING_RADIUS, SEAL_TEXT, SEAL_TRACK,
} from './seal.config';
import { cancel, generateBoard, initialState, keyStep, moveTo, notchX, press, release } from './seal.logic';
import type { SealKey, SealState, SealStep } from './seal.types';
import './seal.styles.css';

const PRIMARY_BUTTON = 0;

function keyFromEvent(event: KeyboardEvent): SealKey | null {
  if (event.code === 'ArrowLeft') return { kind: 'arrow', direction: -1, shift: event.shiftKey };
  if (event.code === 'ArrowRight') return { kind: 'arrow', direction: 1, shift: event.shiftKey };
  if (event.code === 'Space') return { kind: 'space' };
  return null;
}

function statusText(state: AttemptState, seal: SealState): string {
  if (state.status === 'passed') return SEAL_TEXT.passed;
  if (state.status === 'locked') return SEAL_TEXT.locked;
  const attempts = `${SEAL_TEXT.attemptsLeft}: ${String(state.attemptsLeft)}`;
  if (seal.phase === 'clamped') return `${SEAL_TEXT.clamped}. ${attempts}`;
  if (seal.holdSince !== null) return `${SEAL_TEXT.holding}. ${attempts}`;
  return `${SEAL_TEXT.idle} ${attempts}`;
}

export const SealLevel: FunctionComponent<LevelProps> = ({ rng, mode, reducedMotion, state: shellState, reporter }) => {
  const [board] = useState(() => generateBoard(rng));
  const [attempt, setAttempt] = useState<AttemptState>(shellState);
  const [seal, setSeal] = useState<SealState>(() => initialState(board));
  const [notice, setNotice] = useState('');
  const [tick, setTick] = useState(0);
  const sealRef = useRef<SealState>(seal);
  const attemptRef = useRef<AttemptState>(shellState);
  const pointerRef = useRef<number | null>(null);
  const grabRef = useRef(0);
  const boardRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    attemptRef.current = shellState;
    setAttempt(shellState);
  }, [shellState]);

  useEffect(() => {
    setTick(0);
    if (seal.holdSince === null) return undefined;
    const remaining = Math.max(0, seal.holdSince + SEAL_HOLD_MS - performance.now());
    const done = window.setTimeout(() => {
      reporter.signal('hold-complete');
    }, remaining);
    const ticker = reducedMotion
      ? window.setInterval(() => {
          setTick(count => count + 1);
        }, SEAL_COUNTDOWN.tickMs)
      : undefined;
    return () => {
      window.clearTimeout(done);
      if (ticker !== undefined) window.clearInterval(ticker);
    };
  }, [seal.holdSince, reporter, reducedMotion]);

  const commit = (result: SealStep, source: Event): void => {
    sealRef.current = result.state;
    setSeal(result.state);
    if (result.notchMoved) reporter.signal('notch-moved');
    if (result.outcome === 'none') return;
    pointerRef.current = null;
    const next = reporter.attempt(result.outcome === 'pass', source);
    attemptRef.current = next;
    setAttempt(next);
  };

  const open = (): boolean => attemptRef.current.status === 'open';

  const boardX = (event: PointerEvent): number | null => {
    const element = boardRef.current;
    if (element === null) return null;
    const rect = element.getBoundingClientRect();
    return rect.width === 0 ? null : ((event.clientX - rect.left) * SEAL_TRACK.width) / rect.width;
  };

  const onHandleDown = (event: PointerEvent): void => {
    const x = boardX(event);
    if (!event.isTrusted || event.button !== PRIMARY_BUTTON || pointerRef.current !== null || !open() || x === null) return;
    if (sealRef.current.phase !== 'idle') return;
    pointerRef.current = event.pointerId;
    grabRef.current = x - sealRef.current.x;
    boardRef.current?.setPointerCapture(event.pointerId);
    setNotice('');
    commit(press(board, sealRef.current, event.timeStamp), event);
  };

  const onPointerMove = (event: PointerEvent): void => {
    const x = boardX(event);
    if (!event.isTrusted || pointerRef.current !== event.pointerId || x === null || !open()) return;
    commit(moveTo(board, sealRef.current, x - grabRef.current, event.timeStamp), event);
  };

  const onPointerUp = (event: PointerEvent): void => {
    const x = boardX(event);
    if (!event.isTrusted || pointerRef.current !== event.pointerId || x === null || !open()) return;
    const moved = moveTo(board, sealRef.current, x - grabRef.current, event.timeStamp);
    if (moved.notchMoved) reporter.signal('notch-moved');
    commit(release(board, moved.state, event.timeStamp), event);
    pointerRef.current = null;
  };

  const onPointerLost = (event: PointerEvent): void => {
    if (pointerRef.current !== event.pointerId) return;
    pointerRef.current = null;
    if (open()) commit(cancel(board, sealRef.current), event);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const key = keyFromEvent(event);
    if (!event.isTrusted || key === null) return;
    event.preventDefault();
    if (event.repeat && key.kind === 'space') return;
    if (!open() || pointerRef.current !== null) return;
    const result = keyStep(board, sealRef.current, key, event.timeStamp);
    const refused = key.kind === 'space' && sealRef.current.phase === 'idle' && result.state.phase === 'idle';
    setNotice(refused ? SEAL_TEXT.offNotch : '');
    commit(result, event);
  };

  const notch = notchX(board, seal);
  const holding = seal.holdSince !== null;
  const countdown = SEAL_COUNTDOWN.steps[tick] ?? SEAL_COUNTDOWN.done;

  return (
    <div class="seal">
      <svg
        ref={boardRef}
        class="seal__board"
        viewBox={`0 0 ${String(SEAL_TRACK.width)} ${String(SEAL_TRACK.height)}`}
        role="group"
        aria-label={SEAL_TEXT.boardLabel}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerLost}
        onLostPointerCapture={onPointerLost}
      >
        <line class="seal__track" x1={SEAL_TRACK.min} x2={SEAL_TRACK.max} y1={SEAL_TRACK.y} y2={SEAL_TRACK.y} />
        <rect
          class="seal__notch"
          x={notch - SEAL_NOTCH.halfWidth}
          y={SEAL_TRACK.y - SEAL_NOTCH.halfHeight}
          width={SEAL_NOTCH.halfWidth * 2}
          height={SEAL_NOTCH.halfHeight * 2}
        />
        <g
          class="seal__handle"
          role="button"
          tabIndex={0}
          aria-label={SEAL_TEXT.handleAria}
          aria-pressed={seal.phase === 'clamped'}
          onPointerDown={onHandleDown}
          onKeyDown={onKeyDown}
        >
          <circle class="seal__body" cx={seal.x} cy={SEAL_TRACK.y} r={SEAL_HANDLE_RADIUS} />
          {holding && !reducedMotion ? (
            <circle
              key={seal.holdSince}
              class="seal__ring seal__ring--filling"
              cx={seal.x}
              cy={SEAL_TRACK.y}
              r={SEAL_RING_RADIUS}
              pathLength={1}
              style={{ animationDuration: `${String(SEAL_HOLD_MS)}ms` }}
            />
          ) : (
            <circle class="seal__ring" cx={seal.x} cy={SEAL_TRACK.y} r={SEAL_RING_RADIUS} />
          )}
        </g>
      </svg>
      {holding && reducedMotion ? (
        <p class="seal__countdown">{SEAL_TEXT.countdownLabel}: <span>{countdown}</span></p>
      ) : null}
      <p class="seal__status">{notice === '' ? statusText(attempt, seal) : notice}</p>
      {mode === 'human' ? <p class="seal__hint">{SEAL_TEXT.keyboardHint}</p> : null}
    </div>
  );
};
