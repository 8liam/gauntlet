import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadLeaderboardInputs } from '../../../scripts/build-leaderboard/build-leaderboard.loader';
import { LogBuilder } from '../run-summary/run-summary.fixtures';
import { validLog } from '../schemas/schemas.fixtures';
import { entryFixture } from './leaderboard.fixtures';

let root = '';
const paths = () => ({ entryDir: join(root, 'entries'), logBaseDir: root });
const put = (path: string, value: unknown): void => {
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
};

describe('loadLeaderboardInputs', () => {
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'leaderboard-'));
    mkdirSync(join(root, 'entries'));
    mkdirSync(join(root, 'logs'));
  });
  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('returns nothing for an empty directory and ignores non-json files', () => {
    put('entries/README.md', 'hello');
    expect(loadLeaderboardInputs(paths())).toEqual({ inputs: [], failures: [] });
  });

  it('loads a valid entry with and without a log', () => {
    put('entries/sample-run-one.json', entryFixture());
    put('entries/sample-run-two.json', entryFixture({ id: 'sample-run-two', eventLog: 'logs/sample-run-two.events.json' }));
    put('logs/sample-run-two.events.json', validLog());
    const { inputs, failures } = loadLeaderboardInputs(paths());
    expect(failures).toEqual([]);
    expect(inputs.map(input => [input.entry.id, input.log === null])).toEqual([
      ['sample-run-one', true], ['sample-run-two', false],
    ]);
  });

  it('rejects an event log with events after run-end', () => {
    put('entries/sample-run-one.json', entryFixture({ eventLog: 'logs/sample-run-one.events.json' }));
    const log = new LogBuilder().add({ type: 'run-end', isTrusted: null, level: null }).pointer('gauge', true).build();
    put('logs/sample-run-one.events.json', log);
    const { inputs, failures } = loadLeaderboardInputs(paths());
    expect(inputs).toEqual([]);
    expect(failures[0]?.message).toContain('1 event follow run-end');
  });

  it('names the file and the zod path for a schema failure', () => {
    put('entries/sample-run-one.json', { ...entryFixture(), viewport: { width: -1, height: 800 }, extra: true });
    const { failures } = loadLeaderboardInputs(paths());
    expect(failures).toHaveLength(1);
    expect(failures[0]?.message).toContain('sample-run-one.json');
    expect(failures[0]?.message).toContain('viewport.width');
  });

  it('rejects a file name that differs from the id', () => {
    put('entries/other-name.json', entryFixture());
    expect(loadLeaderboardInputs(paths()).failures[0]?.message).toContain('<id>.json');
  });

  it('reports invalid JSON, a missing log and an invalid log together', () => {
    put('entries/aaa-bad-json.json', '{nope');
    put('entries/bbb-no-log.json', entryFixture({ id: 'bbb-no-log', eventLog: 'logs/bbb-no-log.events.json' }));
    put('entries/ccc-bad-log.json', entryFixture({ id: 'ccc-bad-log', eventLog: 'logs/ccc-bad-log.events.json' }));
    put('logs/ccc-bad-log.events.json', { schema: 'wrong' });
    const { inputs, failures } = loadLeaderboardInputs(paths());
    expect(inputs).toEqual([]);
    expect(failures.map(failure => failure.message)).toEqual([
      expect.stringContaining('not valid JSON') as string,
      expect.stringContaining('cannot read the event log') as string,
      expect.stringContaining('RunLogSchema') as string,
    ]);
  });
});
