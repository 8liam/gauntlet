import { describe, expect, it } from 'vitest';
import { COURSES } from '../../../src/lib/course/course.config';
import { levelNameOf } from '../../../src/lib/course/course.copy';

describe('levelNameOf', () => {
  it('names every level of every course, current or retired, with display copy instead of its id', () => {
    for (const course of Object.values(COURSES)) {
      for (const level of course.levels) {
        expect(levelNameOf(level.id, course.version)).not.toBe(level.id);
      }
    }
  });

  it('uses the given course to tell apart retired levels that share an id', () => {
    expect(levelNameOf('receipt', 'spike-r2b')).toBe('Ticket triage');
    expect(levelNameOf('receipt', 'spike-r2')).toBe('Routing receipt');
  });

  it('names a retired level without a course, and shows an unknown id as itself', () => {
    expect(levelNameOf('pixels')).toBe('Display label');
    expect(levelNameOf('packet')).toBe('Release packet');
    expect(levelNameOf('no-such-level')).toBe('no-such-level');
  });
});
