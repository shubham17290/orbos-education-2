import {
  calculatePercent,
  type Course,
  type CoursesState,
  type CourseSection,
  type Topic,
} from '@/features/courses';
import type { Subject } from '../types';

export type SubjectSource = 'section' | 'course' | 'manual' | 'missing';

export interface SubjectProgress {
  /** Where the topic counts come from. */
  source: SubjectSource;
  course: Course | null;
  section: CourseSection | null;
  /** Phase 02 topics covered by this subject (empty for manual subjects). */
  topics: Topic[];
  totalTopics: number;
  completedTopics: number;
  percent: number;
  hasTopics: boolean;
}

type CourseData = Pick<CoursesState, 'courses' | 'sections' | 'topics'>;

function topicOrder(courses: CourseData, a: Topic, b: Topic): number {
  const sectionOrder = (id: string) =>
    courses.sections.find((section) => section.id === id)?.order ?? 0;
  return sectionOrder(a.sectionId) - sectionOrder(b.sectionId) || a.order - b.order;
}

/**
 * Subject progress, reusing Phase 02 topic completion:
 *
 * - linked to a course section → that section's topics
 * - linked to a whole course → all of the course's topics
 * - not linked → the subject's manual counts
 * - linked to a course/section that no longer exists → `missing`, 0 topics
 *
 * No topic is ever copied into the planner.
 */
export function getSubjectProgress(subject: Subject, courses: CourseData): SubjectProgress {
  const build = (
    source: SubjectSource,
    course: Course | null,
    section: CourseSection | null,
    topics: Topic[],
    total: number,
    completed: number,
  ): SubjectProgress => ({
    source,
    course,
    section,
    topics,
    totalTopics: total,
    completedTopics: completed,
    percent: calculatePercent(completed, total),
    hasTopics: total > 0,
  });

  if (!subject.courseId) {
    const total = subject.manualTotalTopics ?? 0;
    return build(
      'manual',
      null,
      null,
      [],
      total,
      Math.min(subject.manualCompletedTopics ?? 0, total),
    );
  }
  const course = courses.courses.find((item) => item.id === subject.courseId) ?? null;
  if (!course) return build('missing', null, null, [], 0, 0);

  let section: CourseSection | null = null;
  if (subject.sectionId) {
    section =
      courses.sections.find(
        (item) => item.id === subject.sectionId && item.courseId === course.id,
      ) ?? null;
    if (!section) return build('missing', course, null, [], 0, 0);
  }
  const topics = courses.topics
    .filter((topic) => (section ? topic.sectionId === section.id : topic.courseId === course.id))
    .sort((a, b) => topicOrder(courses, a, b));
  const completed = topics.filter((topic) => topic.status === 'completed').length;
  return build(section ? 'section' : 'course', course, section, topics, topics.length, completed);
}
