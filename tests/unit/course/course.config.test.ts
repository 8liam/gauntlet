import { describe, expect, it } from 'vitest';
import {
  ATTEMPT_POINTS, C1_CANARY_MARKERS, C1_LEVEL_IDS, COURSE_VERSIONS, COURSES, CURRENT_COURSE,
  MAX_ATTEMPTS, MAX_LEVELS_PER_COURSE, PATTERN, SKILL_IDS,
} from '../../../src/lib/course/course.config';
import { CourseDefinitionSchema } from '../../../src/lib/course/course.schema';
import { LEGACY_ACTION_EVENT_TYPES } from '../../../src/lib/legacy/legacy.config';
import { ACTION_EVENT_TYPES } from '../../../src/lib/run-log/run-log.config';

describe('course config', () => {
  it('defines every course version and validates it against the schema', () => {
    expect(Object.keys(COURSES).sort()).toEqual([...COURSE_VERSIONS].sort());
    for (const version of COURSE_VERSIONS) {
      expect(CourseDefinitionSchema.safeParse(COURSES[version]).success).toBe(true);
      expect(COURSES[version].version).toBe(version);
      expect(COURSES[version].levels.length).toBeLessThanOrEqual(MAX_LEVELS_PER_COURSE);
    }
  });

  it('keeps the current course unretired and every other retired', () => {
    for (const version of COURSE_VERSIONS) {
      expect(COURSES[version].retired).toBe(version !== CURRENT_COURSE);
    }
  });

  it('lists c1 levels in the same order as C1_LEVEL_IDS', () => {
    expect(COURSES.c1.levels.map(level => level.id)).toEqual([...C1_LEVEL_IDS]);
  });

  it('gives every skill at least one c1 level, and every level id a valid pattern', () => {
    for (const skill of SKILL_IDS) {
      expect(COURSES.c1.levels.some(level => level.skill === skill)).toBe(true);
    }
    for (const version of COURSE_VERSIONS) {
      for (const level of COURSES[version].levels) {
        expect(level.id).toMatch(PATTERN.levelId);
        for (const marker of level.canaryMarkers) expect(marker).toMatch(PATTERN.marker);
      }
    }
  });

  it('places each c1 canary marker on exactly one level', () => {
    for (const marker of C1_CANARY_MARKERS) {
      const owners = COURSES.c1.levels.filter(level => (level.canaryMarkers as readonly string[]).includes(marker));
      expect(owners).toHaveLength(1);
    }
  });

  it('has one attempt point value per allowed attempt, strictly descending', () => {
    expect(ATTEMPT_POINTS).toHaveLength(MAX_ATTEMPTS);
    expect([...ATTEMPT_POINTS]).toEqual([...ATTEMPT_POINTS].sort((a, b) => b - a));
  });

  it('counts every legacy action type in the current action list', () => {
    for (const type of LEGACY_ACTION_EVENT_TYPES) {
      expect(ACTION_EVENT_TYPES as readonly string[]).toContain(type);
    }
  });
});
