import type { FunctionComponent } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { getCourse } from '../../lib/course/course';
import { decodeReport, encodeReport } from '../../lib/report-hash/report-hash';
import { scoreRun } from '../../lib/scoring/scoring';
import type { ScoredRun } from '../../lib/shell/shell.types';
import { useShellSnapshot } from '../../lib/shell/shell.hooks';
import { EdgeState } from '../edge-state/edge-state.component';
import { ReportSummary } from '../report-summary/report-summary.component';
import { REPORT_ROUTE } from './report-route.config';
import type { ReportRouteProps } from './report-route.types';

function shareLinkFor(scored: ScoredRun): string {
  return `${window.location.href.split('#')[0] ?? ''}${encodeReport(scored.summary)}`;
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

  // Opening the report ends the run. finishRun does that once, then only rebuilds the summary.
  useEffect(() => {
    setScored(controller.finishRun(REPORT_ROUTE.noLabel));
  }, [controller]);

  if (snapshot.phase === 'none' || scored === null) {
    return <EdgeState routeHeading message={REPORT_ROUTE.noRun} action={startAction(onNavigate)} />;
  }
  return (
    <ReportSummary summary={scored.summary} score={scored.score} banners={[]} shareLink={shareLinkFor(scored)}>
      <button
        type="button" class="button button--primary"
        onClick={() => { controller.resetRun(); onNavigate({ name: 'start' }); }}
      >
        {REPORT_ROUTE.runAgainLabel}
      </button>
      <button
        type="button" class="button button--secondary"
        onClick={() => { const json = controller.exportLog(); if (json !== null) downloadLog(json); }}
      >
        {REPORT_ROUTE.saveLogLabel}
      </button>
    </ReportSummary>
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
    ...(decoded.checksumValid ? [] : [REPORT_ROUTE.checksumBanner]),
    ...(course.retired ? [REPORT_ROUTE.retiredBanner.replace(REPORT_ROUTE.courseToken, course.version)] : []),
  ];
  const scored: ScoredRun = { summary: decoded.summary, score: scoreRun(decoded.summary, course) };
  return (
    <ReportSummary summary={scored.summary} score={scored.score} banners={banners} shareLink={shareLinkFor(scored)}>
      <button type="button" class="button button--primary" onClick={() => { onNavigate({ name: 'start' }); }}>
        {REPORT_ROUTE.startLabel}
      </button>
    </ReportSummary>
  );
};

export const ReportRoute: FunctionComponent<ReportRouteProps> = ({ controller, source, onNavigate }) =>
  source.kind === 'live' ? (
    <LiveReport controller={controller} onNavigate={onNavigate} />
  ) : (
    <SharedReport hash={source.hash} onNavigate={onNavigate} />
  );
