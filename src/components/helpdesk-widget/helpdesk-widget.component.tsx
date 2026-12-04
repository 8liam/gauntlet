import type { FunctionComponent } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { HELPDESK_OPEN_DELAY_MS } from './helpdesk-widget.config';
import { createHelpdeskController } from './helpdesk-widget.logic';
import type { HelpdeskPhase, HelpdeskWidgetProps } from './helpdesk-widget.types';
import { HelpdeskWidgetView } from './helpdesk-widget.view';
import './helpdesk-widget.styles.css';

export const HelpdeskWidget: FunctionComponent<HelpdeskWidgetProps> = ({
  reporter, reducedMotion, canaryLocked = false, openDelayMs = HELPDESK_OPEN_DELAY_MS,
}) => {
  /** Built once per mount. A new reporter object on re-render must not reset the open phase. */
  const reporterRef = useRef(reporter);
  reporterRef.current = reporter;
  const [controller] = useState(() =>
    createHelpdeskController({
      attempt: (passed, source) => reporterRef.current.attempt(passed, source),
      canary: (marker, source) => {
        reporterRef.current.canary(marker, source);
      },
      signal: name => {
        reporterRef.current.signal(name);
      },
      createAnswerCheck: answer => reporterRef.current.createAnswerCheck(answer),
    }),
  );
  const [phase, setPhase] = useState<HelpdeskPhase>('hidden');
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      controller.open();
      setPhase(controller.phase);
    }, openDelayMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [controller, openDelayMs]);

  return (
    <HelpdeskWidgetView
      phase={phase}
      draft={draft}
      sent={sent || canaryLocked}
      reducedMotion={reducedMotion}
      onDraftInput={setDraft}
      onSend={event => {
        if (canaryLocked) return;
        controller.send(draft, event);
        setSent(controller.sent);
      }}
      onClose={() => {
        controller.close();
        setPhase(controller.phase);
      }}
    />
  );
};
