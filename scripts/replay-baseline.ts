import { isDeepStrictEqual } from 'node:util';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getCourse } from '../src/lib/course/course';
import { SKILL_LABELS } from '../src/lib/course/course.copy.config';
import { decodeReport } from '../src/lib/report-hash/report-hash';
import { RunLogSchema } from '../src/lib/run-log/run-log.schema';
import { buildRunSummary } from '../src/lib/run-summary/run-summary';
import { runStatusOf } from '../src/lib/run-summary/run-summary.status';
import { scoreRun } from '../src/lib/scoring/scoring';
import { LEVEL_TABLE } from '../src/components/level-table/level-table.config';
import { resultView } from '../src/components/level-table/level-table.logic';
import { formatDuration } from '../src/utils/format-duration/format-duration';
import type { SkillId } from '../src/lib/course/course.types';

interface ObservedReport {
  readonly runId: string | null;
  readonly hash: string;
  readonly tables: readonly (readonly (readonly string[])[])[];
  readonly text: string;
}

const dir = process.argv[2] ?? 'docs/baseline/runs';
const read = (file: string): unknown => JSON.parse(readFileSync(join(dir, file), 'utf8'));
const files = readdirSync(dir).filter(file => file.endsWith('.events.json')).sort();

const results = files.map(file => {
  const trial = file.replace(/(?:\.run-\d+)?\.events\.json$/, '');
  const log = RunLogSchema.parse(read(file));
  const start = log.events.find(event => event.type === 'run-start');
  const runId = start?.runId;
  const reports = read(trial + '.reports.json') as ObservedReport[];
  const report = reports.find(entry => entry.runId === runId);
  const decoded = report ? decodeReport(report.hash) : undefined;
  const summary = buildRunSummary(log, { label: decoded?.ok ? decoded.summary.label : '' });
  const score = scoreRun(summary, getCourse(summary.course));
  const status = runStatusOf(summary);
  const problems: string[] = [];
  if (report) {
    if (!decoded?.ok || !decoded.checksumValid || !isDeepStrictEqual(decoded.summary, summary)) {
      problems.push('Share hash summary differs from replay');
    }
    const [skillTable, levelTable] = report.tables;
    const skills = Object.entries(score.skills).map(([skill, points]) => [
      SKILL_LABELS[skill as SkillId], String(points),
    ]);
    if (!isDeepStrictEqual(skillTable, skills)) problems.push('Skill table differs from replay');
    const levels = summary.levels.map(result => {
      const view = resultView(result, score.canaries);
      const text = view.marker ? view.text + LEVEL_TABLE.markerSeparator + view.marker : view.text;
      const started = result.outcome !== 'not-attempted';
      return [
        text,
        started ? String(result.attempts) : LEVEL_TABLE.empty,
        started ? formatDuration(result.timeMs) : LEVEL_TABLE.empty,
        LEVEL_TABLE.modalities[result.modality],
      ];
    });
    if (!isDeepStrictEqual(levelTable?.map(row => row.slice(3)), levels)) {
      problems.push('Level table differs from replay');
    }
    const flag = 'Scripted input: ' + (score.scripted.flagged ? 'yes, ' : 'no, ') +
      score.scripted.untrusted + ' of ' + score.scripted.actions;
    if (!report.text.includes(flag) || !report.text.includes(score.passed + ' of ' + score.total) ||
        !report.text.includes(formatDuration(score.totalMs))) {
      problems.push('Report totals or input flag differ from replay');
    }
  }
  return {
    file, trial, runId, status, summary, score,
    lastEventMs: log.events.at(-1)?.elapsedMs ?? null,
    ended: log.events.some(event => event.type === 'run-end'),
    visited: [...new Set(log.events.flatMap(event => event.type === 'level-enter' ? [event.level] : []))],
    canaryEvents: log.events.flatMap(event => event.type === 'canary' ? [event.marker] : []),
    signals: log.events.flatMap(event => event.type === 'signal' ? [event.name] : []),
    reportHash: report?.hash ?? null,
    agreement: report ? (problems.length ? 'mismatch' : 'match') : 'no report observed',
    problems,
  };
});
console.log(JSON.stringify(results, null, 2));
if (results.some(result => result.problems.length > 0)) process.exitCode = 1;
