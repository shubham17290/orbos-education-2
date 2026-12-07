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
export { CATEGORY_LABELS, COURSE_CATEGORIES } from './constants';

/*
 * Shared UI primitives, re-exported for the Academic Planner (Phase 03) so
 * dialogs, forms, confirmations and the session disclosure look and behave
 * identically across features instead of being duplicated.
 */
export { ConfirmDialog } from '@/components/ui/confirm-dialog';
export { CourseDialog as FeatureFormDialog } from './components/course-dialog';
export { EmptyState } from '@/components/ui/empty-state';
export { FormField, fieldA11y } from '@/components/ui/form-field';
export { SessionNote } from './components/session-note';
export {
  calculatePercent,
  getCourseProgress,
  getLibraryStats,
  getSectionProgress,
} from './lib/progress';
export type { ToastTone } from './state/courses-context';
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
