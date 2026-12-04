'use client';

import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { Course, CourseSection, CoursesState, Topic } from '@/features/courses';
import type { Result } from '@/types';
import { PRIORITIES, PRIORITY_LABELS } from '../constants';

/** Copy provider-side validation errors (e.g. stale course references) onto form fields. */
export function applyResultErrors<T extends FieldValues>(
  result: Result<unknown>,
  setError: UseFormSetError<T>,
  fallbackField: Path<T>,
): void {
  if (result.ok) return;
  const entries = Object.entries(result.error.fieldErrors ?? {});
  if (entries.length === 0) {
    setError(fallbackField, { type: 'server', message: result.error.message });
    return;
  }
  for (const [field, messages] of entries) {
    setError(field as Path<T>, { type: 'server', message: messages[0] });
  }
}

export function PriorityOptions() {
  return (
    <>
      {PRIORITIES.map((priority) => (
        <option key={priority} value={priority}>
          {PRIORITY_LABELS[priority]}
        </option>
      ))}
    </>
  );
}

/** Courses as <option>s; archived courses are labelled rather than hidden. */
export function CourseOptions({
  courses,
  emptyLabel = 'No course',
}: {
  courses: Course[];
  emptyLabel?: string;
}) {
  return (
    <>
      <option value="">{emptyLabel}</option>
      {courses.map((course) => (
        <option key={course.id} value={course.id}>
          {course.title}
          {course.status === 'archived' ? ' (archived)' : ''}
        </option>
      ))}
    </>
  );
}

/** Topics of one course grouped by section, in curriculum order. */
export function TopicOptions({
  courseData,
  courseId,
}: {
  courseData: CoursesState;
  courseId: string;
}) {
  const sections = courseData.sections
    .filter((section) => section.courseId === courseId)
    .sort((a, b) => a.order - b.order);
  const topicsOf = (section: CourseSection): Topic[] =>
    courseData.topics
      .filter((topic) => topic.sectionId === section.id)
      .sort((a, b) => a.order - b.order);
  return (
    <>
      <option value="">No specific topic</option>
      {sections.map((section) => (
        <optgroup key={section.id} label={section.title}>
          {topicsOf(section).map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.title}
              {topic.status === 'completed' ? ' ✓' : ''}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
