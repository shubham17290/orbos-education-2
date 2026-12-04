import type { Id } from '@/types';
import type {
  Course,
  CourseSection,
  CourseStatus,
  CoursesState,
  Topic,
  TopicStatus,
} from '../types';

/**
 * Progress is always DERIVED from topic statuses — never stored.
 *
 *   progress % = round(completed topics / total topics × 100)
 *
 * A collection with zero topics reports 0 % and `hasTopics: false`, so the UI
 * can show "No topics yet" instead of a misleading number.
 */
export interface ProgressSummary {
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  /** Topics not yet started. */
  pendingTopics: number;
  percent: number;
  hasTopics: boolean;
}

export interface SectionProgress extends ProgressSummary {
  section: CourseSection;
  topics: Topic[];
}

export interface CourseProgress extends ProgressSummary {
  totalSections: number;
  /** Sections whose topics are all completed (sections with no topics excluded). */
  completedSections: number;
  sections: SectionProgress[];
}

export function calculatePercent(completed: number, total: number): number {
  if (total <= 0) return 0;
  const bounded = Math.min(Math.max(completed, 0), total);
  return Math.round((bounded / total) * 100);
}

export function summarizeTopics(topics: ReadonlyArray<{ status: TopicStatus }>): ProgressSummary {
  let completedTopics = 0;
  let inProgressTopics = 0;
  for (const topic of topics) {
    if (topic.status === 'completed') completedTopics += 1;
    else if (topic.status === 'in-progress') inProgressTopics += 1;
  }
  const totalTopics = topics.length;
  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    pendingTopics: totalTopics - completedTopics - inProgressTopics,
    percent: calculatePercent(completedTopics, totalTopics),
    hasTopics: totalTopics > 0,
  };
}

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

export function getCourseSections(
  state: Pick<CoursesState, 'sections'>,
  courseId: Id,
): CourseSection[] {
  return state.sections.filter((section) => section.courseId === courseId).sort(byOrder);
}

export function getSectionTopics(state: Pick<CoursesState, 'topics'>, sectionId: Id): Topic[] {
  return state.topics.filter((topic) => topic.sectionId === sectionId).sort(byOrder);
}

export function getCourseTopics(state: Pick<CoursesState, 'topics'>, courseId: Id): Topic[] {
  return state.topics.filter((topic) => topic.courseId === courseId);
}

export function getSectionProgress(
  state: Pick<CoursesState, 'topics'>,
  section: CourseSection,
): SectionProgress {
  const topics = getSectionTopics(state, section.id);
  return { section, topics, ...summarizeTopics(topics) };
}

export function getCourseProgress(
  state: Pick<CoursesState, 'sections' | 'topics'>,
  courseId: Id,
): CourseProgress {
  const sections = getCourseSections(state, courseId).map((section) =>
    getSectionProgress(state, section),
  );
  const summary = summarizeTopics(getCourseTopics(state, courseId));
  return {
    ...summary,
    totalSections: sections.length,
    completedSections: sections.filter(
      (s) => s.hasTopics && s.pendingTopics + s.inProgressTopics === 0,
    ).length,
    sections,
  };
}

/**
 * Next recommended topic, in curriculum order: the first topic already in
 * progress; otherwise the first topic not yet started. `null` when the course
 * has no incomplete topics.
 */
export function getNextRecommendedTopic(
  state: Pick<CoursesState, 'sections' | 'topics'>,
  courseId: Id,
): { topic: Topic; section: CourseSection } | null {
  const ordered = getCourseSections(state, courseId).flatMap((section) =>
    getSectionTopics(state, section.id).map((topic) => ({ topic, section })),
  );
  return (
    ordered.find((entry) => entry.topic.status === 'in-progress') ??
    ordered.find((entry) => entry.topic.status === 'not-started') ??
    null
  );
}

/** Lifecycle status implied by topic progress (used when restoring an archived course). */
export function deriveStatusFromProgress(
  summary: ProgressSummary,
): Exclude<CourseStatus, 'archived'> {
  if (summary.hasTopics && summary.completedTopics === summary.totalTopics) return 'completed';
  if (summary.completedTopics > 0 || summary.inProgressTopics > 0) return 'in-progress';
  return 'not-started';
}

export interface LibraryStats extends ProgressSummary {
  /** Courses in the library, excluding archived ones. */
  totalCourses: number;
  activeCourses: number;
  completedCourses: number;
  notStartedCourses: number;
  archivedCourses: number;
}

/**
 * Library-wide statistics. Overall learning progress applies the same formula
 * to every topic of every non-archived course (topic-weighted).
 */
export function getLibraryStats(state: CoursesState): LibraryStats {
  const visible = state.courses.filter((course) => course.status !== 'archived');
  const visibleIds = new Set(visible.map((course) => course.id));
  const summary = summarizeTopics(state.topics.filter((topic) => visibleIds.has(topic.courseId)));
  const count = (status: CourseStatus) =>
    state.courses.filter((course) => course.status === status).length;
  return {
    ...summary,
    totalCourses: visible.length,
    activeCourses: count('in-progress'),
    completedCourses: count('completed'),
    notStartedCourses: count('not-started'),
    archivedCourses: count('archived'),
  };
}

/** Course row enriched with derived progress — the shape list/grid views consume. */
export interface CourseWithProgress {
  course: Course;
  progress: CourseProgress;
  lastStudiedTopic: Topic | null;
}

export function withProgress(state: CoursesState, course: Course): CourseWithProgress {
  return {
    course,
    progress: getCourseProgress(state, course.id),
    lastStudiedTopic: course.lastStudiedTopicId
      ? (state.topics.find((topic) => topic.id === course.lastStudiedTopicId) ?? null)
      : null,
  };
}
