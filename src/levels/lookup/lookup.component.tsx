import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnswerCheck, LevelProps } from '../../lib/level-registry/level-registry.types';
import {
  browserLookupTimers,
  createLookupPlan,
  createSearchScheduler,
  drawDelayMs,
  judgeOpen,
  searchCatalog,
} from './lookup.logic';
import type { LookupList } from './lookup.types';
import { renderLookupView } from './lookup.view';
import './lookup.styles.css';

const RECENT_LIST: LookupList = { kind: 'recent' };

export const LookupLevel: FunctionComponent<LevelProps> = ({ rng, state, reporter, reducedMotion }) => {
  const [plan] = useState(() => createLookupPlan(rng));
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<LookupList>(RECENT_LIST);
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [openedCode, setOpenedCode] = useState<string | null>(null);
  const live = useRef({ state, reporter, list });
  live.current = { state, reporter, list };

  const [scheduler] = useState(() =>
    createSearchScheduler({
      nextDelayMs: () => drawDelayMs(rng),
      timers: browserLookupTimers,
      onBusy: setBusy,
      onResults: results => {
        setList({ kind: 'results', query: results });
      },
      onSignal: name => {
        live.current.reporter.signal(name);
      },
    }),
  );

  useEffect(() => {
    let current = true;
    void reporter.createAnswerCheck(plan.target).then(created => {
      if (current) setCheck(created);
    });
    return () => {
      current = false;
      scheduler.dispose();
    };
  }, [plan, reporter, scheduler]);

  const disabled = state.status !== 'open';
  const rows = list.kind === 'recent' ? plan.recent : searchCatalog(plan, list.query);

  const search = (value: string): void => {
    setQuery(value);
    scheduler.touch(value);
  };

  const open = (code: string, event: MouseEvent): void => {
    if (live.current.state.status !== 'open' || check === null) return;
    const snapshot = { busy: scheduler.isBusy(), list: live.current.list };
    const queryText = snapshot.list.kind === 'results' ? snapshot.list.query : '';
    void Promise.all([check.matches(code), check.matches(queryText)]).then(([codeIsTarget, queryIsTarget]) => {
      if (live.current.state.status !== 'open') return;
      const passed = judgeOpen({ ...snapshot, codeIsTarget, queryIsTarget });
      live.current.reporter.attempt(passed, event);
      if (passed) setOpenedCode(code);
    });
  };

  return renderLookupView(
    { target: plan.target, query, busy, list, rows, disabled, openedCode, reducedMotion },
    {
      onInput: event => {
        if (event.target instanceof HTMLInputElement) search(event.target.value);
      },
      onSubmit: event => {
        event.preventDefault();
        search(query);
      },
      onOpen: open,
    },
  );
};
