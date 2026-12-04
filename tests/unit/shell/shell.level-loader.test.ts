import { describe, expect, it } from 'vitest';
import type { LevelModule } from '../../../src/lib/level-registry/level-registry.types';
import { startLevelLoad } from '../../../src/lib/shell/shell.level-loader';
import type { LevelLoadState } from '../../../src/lib/shell/shell.level-loader';

const module = (id: LevelModule['id']): LevelModule => ({ id, skill: 'sight', Component: () => null });

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (reason: unknown) => void } {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

const flush = (): Promise<void> => new Promise(done => { setTimeout(done, 0); });

describe('startLevelLoad', () => {
  it('reports loading, then ready', async () => {
    const seen: LevelLoadState[] = [];
    const loaded = module('gauge');
    startLevelLoad(() => Promise.resolve(loaded), 'gauge', state => seen.push(state));
    await flush();
    expect(seen).toEqual([{ status: 'loading' }, { status: 'ready', module: loaded }]);
  });

  it('reports an error for a failed import and for an unknown level', async () => {
    const failed: LevelLoadState[] = [];
    startLevelLoad(() => Promise.reject(new Error('chunk')), 'gauge', state => failed.push(state));
    const unknown: LevelLoadState[] = [];
    startLevelLoad(() => Promise.resolve(undefined), 'gauge', state => unknown.push(state));
    await flush();
    expect(failed.at(-1)).toEqual({ status: 'error' });
    expect(unknown.at(-1)).toEqual({ status: 'error' });
  });

  it('drops a result that arrives after the route changed', async () => {
    const slow = deferred<LevelModule | undefined>();
    const seen: string[] = [];
    const cancelSlow = startLevelLoad(() => slow.promise, 'gauge', state => seen.push(`slow:${state.status}`));
    cancelSlow();
    startLevelLoad(() => Promise.resolve(module('trace')), 'trace', state => seen.push(`fast:${state.status}`));
    await flush();
    slow.resolve(module('gauge'));
    await flush();
    expect(seen).toEqual(['slow:loading', 'fast:loading', 'fast:ready']);
  });

  it('drops a late failure after cancel', async () => {
    const slow = deferred<LevelModule | undefined>();
    const seen: string[] = [];
    startLevelLoad(() => slow.promise, 'gauge', state => seen.push(state.status))();
    slow.reject(new Error('late'));
    await flush();
    expect(seen).toEqual(['loading']);
  });
});
