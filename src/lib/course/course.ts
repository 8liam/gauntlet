import { COURSES } from './course.config';
import type { CourseDefinition, CourseVersion } from './course.types';

export function getCourse(version: CourseVersion): CourseDefinition {
  return COURSES[version];
}
