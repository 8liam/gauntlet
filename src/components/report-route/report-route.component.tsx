import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { getCourse } from '../../lib/course/course';
import { decodeReport } from '../../lib/report-hash/report-hash';
import { scoreRun } from '../../lib/scoring/scoring';
import type { ScoredRun } from '../../lib/shell/shell.types';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { EdgeState } from '../edge-state/edge-state.component';
import { ReportCard } from '../report-card/report-card.component';
import { REPORT_ROUTE } from './report-route.config';
import type { ReportRouteProps } from './report-route.types';
import './report-route.css';

function linkBase(): string {
  return window.location.href.split(REPORT_ROUTE.hashSeparator)[0] ?? '';
}

function downloadLog(json: string): void {
  const url = URL.createObjectURL(new Blob([json], { type: REPORT_ROUTE.logMimeType }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = REPORT_ROUTE.logFileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

const startAction = (onNavigate: ReportRouteProps['onNavigate']) => ({
  label: REPORT_ROUTE.startLabel,
  onClick: () => { onNavigate({ name: 'start' }); },
});

const LiveReport: FunctionComponent<Omit<ReportRouteProps, 'source'>> = ({ controller, onNavigate }) => {
  const snapshot = useShellSnapshot(controller);
  const [scored, setScored] = useState<ScoredRun | null>(null);

  // A finished or complete run is scored once here. An unfinished run waits for the runner to end it early.
  useEffect(() => {
    setScored(controller.finishRun(REPORT_ROUTE.noLabel));
  }, [controller]);

  if (snapshot.phase === 'none') {
    return <EdgeState routeHeading message={REPORT_ROUTE.noRun} action={startAction(onNavigate)} />;
  }
  if (scored === null) {
    if (controller.canFinish()) return null;
    const target = controller.resumeTarget();
    return (
      <div class="report-route__unfinished">
        <EdgeState
          routeHeading
          message={REPORT_ROUTE.unfinished.replace(REPORT_ROUTE.countToken, String(controller.remainingLevels()))}
          action={{
            label: REPORT_ROUTE.backLabel,
            onClick: () => { onNavigate(target === null ? { name: 'start' } : { name: 'level', levelId: target }); },
          }}
        />
        <button
          type="button" class="button button--secondary"
          onClick={() => { setScored(controller.endRunEarly(REPORT_ROUTE.noLabel)); }}
        >
          {REPORT_ROUTE.endEarlyLabel}
        </button>
      </div>
    );
  }
  return (
    <ReportCard
      summary={scored.summary} score={scored.score} labelEditable reveal linkBase={linkBase()}
      banners={scored.droppedEvents === 0 ? [] : [REPORT_ROUTE.truncatedBanner.replace(REPORT_ROUTE.countToken, String(scored.droppedEvents))]}
    >
      <button
        type="button" class="button button--secondary"
        onClick={() => { downloadLog(scored.logJson); }}
      >
        {REPORT_ROUTE.saveLogLabel}
      </button>
      <button
        type="button" class="button button--secondary"
        onClick={() => { controller.resetRun(); onNavigate({ name: 'start' }); }}
      >
        {REPORT_ROUTE.runAgainLabel}
      </button>
    </ReportCard>
  );
};

const SharedReport: FunctionComponent<{ hash: string; onNavigate: ReportRouteProps['onNavigate'] }> = ({ hash, onNavigate }) => {
  const decoded = useMemo(() => decodeReport(hash), [hash]);
  if (!decoded.ok) {
    const key = REPORT_ROUTE.decodeMessages[decoded.error];
    return key === 'newerCodec' ? (
      <EdgeState
        routeHeading tone="error" message={REPORT_ROUTE[key]}
        action={{ label: REPORT_ROUTE.scoringLabel, href: REPORT_ROUTE.scoringHref }}
      />
    ) : (
      <EdgeState routeHeading tone="error" message={REPORT_ROUTE[key]} action={startAction(onNavigate)} />
    );
  }
  const course = getCourse(decoded.summary.course);
  const banners = [
    REPORT_ROUTE.importedBanner,
    ...(decoded.checksumValid ? [] : [REPORT_ROUTE.checksumBanner]),
    ...(course.retired ? [REPORT_ROUTE.retiredBanner.replace(REPORT_ROUTE.courseToken, course.version)] : []),
  ];
  const scored: Pick<ScoredRun, 'summary' | 'score'> = { summary: decoded.summary, score: scoreRun(decoded.summary, course) };
  return (
    <ReportCard
      summary={scored.summary} score={scored.score} banners={banners} labelEditable={false} reveal
      linkBase={linkBase()} fixedShareLink={`${linkBase()}${hash}`} shareNotes={banners}
    >
      <button type="button" class="button button--secondary" onClick={() => { onNavigate({ name: 'start' }); }}>
        {REPORT_ROUTE.startLabel}
      </button>
    </ReportCard>
  );
};

export const ReportRoute: FunctionComponent<ReportRouteProps> = ({ controller, source, onNavigate }) =>
  source.kind === 'live' ? (
    <LiveReport controller={controller} onNavigate={onNavigate} />
  ) : (
    <SharedReport hash={source.hash} onNavigate={onNavigate} />
  );
