/** Derived academic entity, not a stored planner event. */
export interface CalendarSourceItem {
  id: string;
  title: string;
  date: string;
  href: string;
  kind: 'assignment' | 'project' | 'task';
  priority: 'low' | 'medium' | 'high' | 'critical';
  completed: boolean;
  courseId: string | null;
}
