import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../../..');
const PROBE = join(import.meta.dirname, 'function-probe.script.ts');

/** Loads the schema modules in a fresh process and returns how many times Function was constructed. */
function constructionsWhen(order: 'bootstrap-first' | 'schemas-first'): number {
  const output = execFileSync(process.execPath, ['--import', 'tsx', PROBE, order], { cwd: ROOT, encoding: 'utf8' });
  const parsed: unknown = JSON.parse(output);
  if (typeof parsed !== 'object' || parsed === null || !('constructions' in parsed) || typeof parsed.constructions !== 'number') {
    throw new Error(`unexpected probe output: ${output}`);
  }
  return parsed.constructions;
}

describe('zod bootstrap', () => {
  it('never probes the Function constructor when it runs before the schema modules', () => {
    expect(constructionsWhen('bootstrap-first')).toBe(0);
  });

  it('would probe it if the schemas loaded first, which is the bug this module prevents', () => {
    expect(constructionsWhen('schemas-first')).toBeGreaterThan(0);
  });

  it('is the first import of the entry module, ahead of everything that builds a schema', () => {
    const source = readFileSync(join(ROOT, 'src/main.tsx'), 'utf8');
    const imports = source.split('\n').filter(line => line.startsWith('import '));
    expect(imports[0]).toBe("import './lib/zod-config/zod-config';");
    expect(source).not.toMatch(/z\.config\(/);
  });
});
