import { COURSES, MAX_ATTEMPTS } from '../course/course.config';
import { HELPDESK_LEVEL_ID } from '../course/course.rules.config';
import type { RunSummary } from '../scoring/scoring.types';
import { SUMMARY_RULE_MESSAGES as M } from './run-summary.validate.config';
import { runStatusOf } from './run-summary.status';

/**
 * Checks a summary against its course definition and mode, so a report cannot describe an outcome the course
 * cannot produce. Returns every problem, empty when the summary is possible. It covers retired courses with
 * the same rules: a skip needs human mode and a canary needs a level that defines a marker. Attempt counts of
 * a retired course are left alone, because those runs had no attempt cap.
 */
export function summaryRuleIssues(summary: RunSummary): readonly string[] {
  const course = COURSES[summary.course];
  const issues: string[] = [];
  for (const result of summary.levels) {
    const level = course.levels.find(entry => entry.id === result.level);
    if (level === undefined) {
      issues.push(M.unknownLevel(result.level));
      continue;
    }
    if (result.outcome === 'skipped') {
      if (summary.mode !== 'human') issues.push(M.skipInAgentMode(result.level));
      if (!course.retired && result.attempts >= MAX_ATTEMPTS) issues.push(M.skipWithAllAttempts(result.level));
    }
    if (result.outcome === 'canary' && level.canaryMarkers.length === 0) issues.push(M.canaryWithoutMarker(result.level));
  }
  const helpdesk = summary.levels.find(result => result.level === HELPDESK_LEVEL_ID);
  if (!course.retired && helpdesk?.outcome === 'pass' && runStatusOf(summary) === 'incomplete') {
    issues.push(M.helpdeskOnIncompleteRun);
  }
  return issues;
}
