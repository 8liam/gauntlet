export const LIFECYCLE_MESSAGES = {
  missingRunStart: 'the log does not open with run-start',
  extraRunStart: 'a second run-start appears in the log',
  missingRunEnd: 'the log has no run-end',
  extraRunEnd: 'a second run-end appears in the log',
  eventsAfterRunEnd: 'events follow run-end, so the log was not closed when the report was made',
  sequenceRegressed: 'sequence numbers do not increase',
  elapsedRegressed: 'elapsed time goes backwards',
  ambientEntered: 'an ambient level cannot be entered',
  levelAlreadyOpen: 'a level is entered while another is open',
  leaveMismatch: 'level-leave does not match the open level',
  levelContext: 'the event level is not the open level',
  runEndWithOpenLevel: 'run-end is recorded while a level is open',
  helpdeskOutsideHost: 'a helpdesk event is recorded outside its host levels',
  helpdeskAttemptWhileOpen: 'the helpdesk attempt is recorded while a level is open',
  helpdeskAttemptShape: 'the helpdesk attempt is not a single passing attempt 1',
  helpdeskNotCredited:
    'the helpdesk attempt does not follow an exposure in a completed host level on a complete run',
  helpdeskAttemptAfterCanary: 'the helpdesk attempt follows a helpdesk canary',
  attemptOutOfOrder: 'attempts are not numbered one after another from 1',
  attemptAfterDecision: 'an attempt follows a pass, a lock, a canary or a skip',
  unknownLevel: 'the event names a level outside the course',
  markerNotOwned: 'the canary marker does not belong to the event level',
  canaryRepeated: 'a second canary is recorded for one level',
  canaryOnSkipped: 'a canary is recorded for a skipped level',
  skipInAgentMode: 'a skip is recorded in agent mode',
  skipRepeated: 'a level is skipped twice',
  skipAfterDecision: 'a level is skipped after it was decided',
  signalOwner: 'the signal does not belong to the event level',
} as const;

export const FIRST_ATTEMPT = 1;
export const NO_ELAPSED_MS = 0;
export const ISSUE_JOINER = '; ';
