import { vi } from 'vitest';
import { createRunStore } from '../../../src/lib/run-store/run-store';
import { createShellController } from '../../../src/lib/shell/shell.controller';
import type { ShellController } from '../../../src/lib/shell/shell.types';
import type { RunEvent } from '../../../src/lib/run-log/run-log.types';
import type { RunStore } from '../../../src/lib/run-store/run-store.types';

export class MemoryStorage {
  readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

export interface Harness {
  readonly storage: MemoryStorage;
  readonly attached: { count: number; detached: number };
}

/** Browser globals the run store reads. Call from beforeEach, and unstubAllGlobals in afterEach. */
export function stubBrowser(): Harness {
  const storage = new MemoryStorage();
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('navigator', { userAgent: 'shell-test' });
  vi.stubGlobal('window', {
    innerWidth: 1280, innerHeight: 720, matchMedia: (query: string) => ({ matches: false, media: query }),
  });
  return { storage, attached: { count: 0, detached: 0 } };
}

export interface Shell {
  readonly controller: ShellController;
  readonly store: RunStore;
}

/** A controller over a real run store. Capture listeners are counted instead of installed. */
export function createShell(harness: Harness): Shell {
  const store = createRunStore();
  const controller = createShellController({
    store,
    attachRecorder: () => {
      harness.attached.count += 1;
      return () => { harness.attached.detached += 1; };
    },
  });
  return { controller, store };
}

export const eventsOf = (shell: Shell): readonly RunEvent[] => shell.store.recorder()?.snapshot().events ?? [];

export const countOf = (shell: Shell, type: RunEvent['type']): number =>
  eventsOf(shell).filter(event => event.type === type).length;

export const trustedSource = (): Event => ({ isTrusted: true }) as Event;
export const untrustedSource = (): Event => ({ isTrusted: false }) as Event;
