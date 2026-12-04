import { formatCalendarDate } from '../lib/format';
import type { CourseWithProgress } from '../lib/progress';

/** "Last studied" line — calendar date (UTC-stable) plus the topic touched. */
export function lastStudiedText({ course, lastStudiedTopic }: CourseWithProgress): string {
  if (!course.lastStudiedAt) return 'Not studied yet';
  const date = formatCalendarDate(course.lastStudiedAt);
  return lastStudiedTopic ? `${date} · ${lastStudiedTopic.title}` : `${date}`;
}
