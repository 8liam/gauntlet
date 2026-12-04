import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LegacyRunLogSchema } from '../../../src/lib/legacy/legacy.schema';

const FIXTURE_DIRS = ['spike2/runs', 'spike2/runs-r2b'] as const;
const EVENT_LOG_SUFFIX = '.events.json';
const EXPECTED_FIXTURE_COUNT = 37;

const fixtures = FIXTURE_DIRS.flatMap(dir =>
  readdirSync(dir)
    .filter(name => name.endsWith(EVENT_LOG_SUFFIX))
    .map(name => join(dir, name)),
);

describe('legacy run log schema', () => {
  it('finds every spike event log', () => {
    expect(fixtures).toHaveLength(EXPECTED_FIXTURE_COUNT);
  });

  it.each(fixtures)('parses %s', path => {
    const result = LegacyRunLogSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')));
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues.slice(0, 3))).toBe(true);
  });
});
