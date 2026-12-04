import { CATEGORY_LABELS, COURSE_CATEGORIES } from '../constants';
import type { Course, CourseCategory, CourseStatus } from '../types';

/**
 * `all` shows every course except archived ones; archived courses are only
 * listed when the `archived` status filter is chosen explicitly.
 */
export type StatusFilter = 'all' | CourseStatus;
export type CategoryFilter = 'all' | CourseCategory;

export interface CourseFilters {
  query: string;
  category: CategoryFilter;
  status: StatusFilter;
}

export const DEFAULT_FILTERS: CourseFilters = { query: '', category: 'all', status: 'all' };

function normalise(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function matchesQuery(course: Course, query: string): boolean {
  const terms = normalise(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalise(
    [
      course.title,
      course.description,
      course.instructor ?? '',
      CATEGORY_LABELS[course.category],
    ].join(' '),
  );
  return terms.every((term) => haystack.includes(term));
}

export function matchesStatus(course: Course, status: StatusFilter): boolean {
  return status === 'all' ? course.status !== 'archived' : course.status === status;
}

export function matchesCategory(course: Course, category: CategoryFilter): boolean {
  return category === 'all' || course.category === category;
}

/** Most recently studied first; never-studied courses follow, newest first. */
export function compareCourses(a: Course, b: Course): number {
  const aKey = a.lastStudiedAt ?? '';
  const bKey = b.lastStudiedAt ?? '';
  if (aKey !== bKey) return aKey < bKey ? 1 : -1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.title.localeCompare(b.title);
}

export function filterCourses(courses: readonly Course[], filters: CourseFilters): Course[] {
  return courses
    .filter(
      (course) =>
        matchesStatus(course, filters.status) &&
        matchesCategory(course, filters.category) &&
        matchesQuery(course, filters.query),
    )
    .sort(compareCourses);
}

/** Per-category counts honouring the current search and status filters. */
export function countByCategory(
  courses: readonly Course[],
  filters: Pick<CourseFilters, 'query' | 'status'>,
): Record<CategoryFilter, number> {
  const scoped = courses.filter(
    (course) => matchesStatus(course, filters.status) && matchesQuery(course, filters.query),
  );
  const counts = { all: scoped.length } as Record<CategoryFilter, number>;
  for (const category of COURSE_CATEGORIES) {
    counts[category] = scoped.filter((course) => course.category === category).length;
  }
  return counts;
}

export function hasActiveFilters(filters: CourseFilters): boolean {
  return filters.query.trim() !== '' || filters.category !== 'all' || filters.status !== 'all';
}
