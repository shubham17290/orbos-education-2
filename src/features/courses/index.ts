/**
 * Public API of the `courses` feature — Learning & Course Management (Phase 02).
 *
 * App routes and other features must import from `@/features/courses` only;
 * deep imports are blocked by ESLint (see eslint.config.mjs).
 */
export { CourseDetail } from './components/course-detail';
export { CoursesWorkspace } from './components/courses-workspace';
export { CoursesProvider } from './state/courses-provider';
export { useCourses } from './state/courses-context';
export { createSampleState, sampleCourseIds } from './data/sample-data';
export {
  calculatePercent,
  getCourseProgress,
  getLibraryStats,
  getSectionProgress,
} from './lib/progress';
export type {
  Course,
  CourseCategory,
  CourseSection,
  CourseStatus,
  CoursesState,
  LearningActivity,
  LearningResource,
  ResourceType,
  Topic,
  TopicStatus,
} from './types';
