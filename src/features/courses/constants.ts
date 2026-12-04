/**
 * Enumerations and display labels for the courses feature.
 * Arrays are the single source of truth for both Zod schemas and TS types.
 */

export const COURSE_CATEGORIES = [
  'computer-science',
  'programming',
  'mathematics',
  'artificial-intelligence',
  'web-development',
  'competitive-examinations',
  'other',
] as const;

export const COURSE_STATUSES = ['not-started', 'in-progress', 'completed', 'archived'] as const;

export const TOPIC_STATUSES = ['not-started', 'in-progress', 'completed'] as const;

export const RESOURCE_TYPES = [
  'video',
  'article',
  'documentation',
  'pdf',
  'website',
  'book',
  'notes',
  'other',
] as const;

/** Resource types that always point to a web address. */
export const LINK_RESOURCE_TYPES = ['video', 'article', 'documentation', 'website'] as const;

/** Visual presets for a course (no uploads in this phase). Tones match the dashboard palette. */
export const COURSE_TONES = ['green', 'purple', 'orange', 'blue'] as const;
export const COURSE_ICONS = [
  'cpu',
  'code',
  'terminal',
  'database',
  'sigma',
  'brain',
  'globe',
  'trophy',
  'book',
] as const;

export const ACTIVITY_TYPES = [
  'course-created',
  'course-completed',
  'course-archived',
  'section-added',
  'topic-added',
  'topic-completed',
  'topic-reopened',
  'resource-added',
] as const;

export const CATEGORY_LABELS: Record<(typeof COURSE_CATEGORIES)[number], string> = {
  'computer-science': 'Computer Science',
  programming: 'Programming',
  mathematics: 'Mathematics',
  'artificial-intelligence': 'Artificial Intelligence',
  'web-development': 'Web Development',
  'competitive-examinations': 'Competitive Examinations',
  other: 'Other',
};

export const COURSE_STATUS_LABELS: Record<(typeof COURSE_STATUSES)[number], string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  completed: 'Completed',
  archived: 'Archived',
};

export const TOPIC_STATUS_LABELS: Record<(typeof TOPIC_STATUSES)[number], string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

export const RESOURCE_TYPE_LABELS: Record<(typeof RESOURCE_TYPES)[number], string> = {
  video: 'Video',
  article: 'Article',
  documentation: 'Documentation',
  pdf: 'PDF',
  website: 'Website',
  book: 'Book',
  notes: 'Notes',
  other: 'Other',
};

export const ACTIVITY_LABELS: Record<(typeof ACTIVITY_TYPES)[number], string> = {
  'course-created': 'Course created',
  'course-completed': 'Course completed',
  'course-archived': 'Course archived',
  'section-added': 'Section added',
  'topic-added': 'Topic added',
  'topic-completed': 'Topic completed',
  'topic-reopened': 'Topic reopened',
  'resource-added': 'Resource added',
};

export const COURSE_ICON_LABELS: Record<(typeof COURSE_ICONS)[number], string> = {
  cpu: 'Processor',
  code: 'Code',
  terminal: 'Terminal',
  database: 'Database',
  sigma: 'Mathematics',
  brain: 'Neural network',
  globe: 'Web',
  trophy: 'Trophy',
  book: 'Book',
};

export const COURSE_TONE_LABELS: Record<(typeof COURSE_TONES)[number], string> = {
  green: 'Green',
  purple: 'Purple',
  orange: 'Amber',
  blue: 'Blue',
};
