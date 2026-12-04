/** Enumerations and display labels for Academic Planning (Phase 03). */

export const SESSION_STATUSES = ['planned', 'in-progress', 'completed', 'skipped'] as const;

/** Academic event types stored as events. Study sessions are their own records. */
export const EVENT_TYPES = [
  'examination',
  'assignment-deadline',
  'revision',
  'project',
  'general',
] as const;

/** Everything the calendar can show: study sessions plus academic events. */
export const CALENDAR_ITEM_TYPES = ['study-session', ...EVENT_TYPES] as const;

export const EVENT_STATUSES = ['scheduled', 'completed', 'cancelled'] as const;

export const PRIORITIES = ['low', 'medium', 'high'] as const;

export const MILESTONE_STATUSES = ['not-started', 'in-progress', 'completed', 'delayed'] as const;

export const SESSION_STATUS_LABELS: Record<(typeof SESSION_STATUSES)[number], string> = {
  planned: 'Planned',
  'in-progress': 'In Progress',
  completed: 'Completed',
  skipped: 'Skipped',
};

export const CALENDAR_TYPE_LABELS: Record<(typeof CALENDAR_ITEM_TYPES)[number], string> = {
  'study-session': 'Study Session',
  examination: 'Examination',
  'assignment-deadline': 'Assignment Deadline',
  revision: 'Revision',
  project: 'Academic Project',
  general: 'General Academic Event',
};

export const EVENT_STATUS_LABELS: Record<(typeof EVENT_STATUSES)[number], string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const PRIORITY_LABELS: Record<(typeof PRIORITIES)[number], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const MILESTONE_STATUS_LABELS: Record<(typeof MILESTONE_STATUSES)[number], string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  completed: 'Completed',
  delayed: 'Delayed',
};

/**
 * Daily window used to report unscheduled ("open") study time on the weekly
 * schedule. It is a display convention, not a constraint: sessions may be
 * scheduled at any time of day.
 */
export const STUDY_WINDOW = { start: 8 * 60, end: 22 * 60 } as const;

/** Upcoming events/milestones look-ahead used by the overview. */
export const UPCOMING_DAYS = 14;

/** Planner sections (nested routes under /planner). */
export const PLANNER_SECTIONS = [
  { href: '/planner', label: 'Overview' },
  { href: '/planner/calendar', label: 'Calendar' },
  { href: '/planner/sessions', label: 'Study Sessions' },
  { href: '/planner/subjects', label: 'Subjects' },
  { href: '/planner/schedule', label: 'Weekly Schedule' },
  { href: '/planner/milestones', label: 'Milestones' },
  { href: '/planner/progress', label: 'Progress' },
] as const;
