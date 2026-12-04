import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { C1_LEVEL_IDS, COURSES } from '../../../src/lib/course/course.config';
import { LEVEL_ENTRIES } from '../../../src/lib/level-registry/level-registry.config';
import { getLevelEntry, loadLevel, nextLevelId } from '../../../src/lib/level-registry/level-registry';

const ESLINT_CONFIG_PATH = 'eslint.config.js';
const ESLINT_LEVEL_LIST = /const LEVEL_IDS = \[([^\]]*)\]/;

describe('level registry', () => {
  it('lists levels in course order', () => {
    expect(LEVEL_ENTRIES.map(entry => entry.id)).toEqual([...C1_LEVEL_IDS]);
  });

  it('loads every level module with the id and skill the course gives it', async () => {
    for (const level of COURSES.c1.levels) {
      const loaded = await loadLevel(level.id);
      expect(loaded?.id).toBe(level.id);
      expect(loaded?.skill).toBe(level.skill);
    }
  });

  it('finds entries and walks the course order', () => {
    expect(getLevelEntry('gauge')?.id).toBe('gauge');
    expect(nextLevelId('gauge')).toBe('trace');
    expect(nextLevelId('helpdesk')).toBeUndefined();
  });

  it('keeps the lint import boundary list in step with the course', () => {
    const source = readFileSync(ESLINT_CONFIG_PATH, 'utf8');
    const listed = ESLINT_LEVEL_LIST.exec(source)?.[1]?.match(/'([a-z-]+)'/g)?.map(item => item.slice(1, -1));
    expect(listed).toEqual([...C1_LEVEL_IDS]);
  });
});
