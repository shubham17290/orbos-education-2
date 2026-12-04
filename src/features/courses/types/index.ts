import type { Entity, Id, ISODateString, ISODateTimeString } from '@/types';
import type {
  ACTIVITY_TYPES,
  COURSE_CATEGORIES,
  COURSE_ICONS,
  COURSE_STATUSES,
  COURSE_TONES,
  RESOURCE_TYPES,
  TOPIC_STATUSES,
} from '../constants';

export type CourseCategory = (typeof COURSE_CATEGORIES)[number];
export type CourseStatus = (typeof COURSE_STATUSES)[number];
export type TopicStatus = (typeof TOPIC_STATUSES)[number];
export type ResourceType = (typeof RESOURCE_TYPES)[number];
export type CourseTone = (typeof COURSE_TONES)[number];
export type CourseIcon = (typeof COURSE_ICONS)[number];
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/**
 * Entities are stored normalised (flat collections joined by ids), mirroring
 * the future PostgreSQL tables. Progress values are NEVER stored — they are
 * derived from topic statuses (see `lib/progress.ts`).
 */
export interface Course extends Entity {
  title: string;
  description: string;
  category: CourseCategory;
  /** Instructor, institution or source. */
  instructor: string | null;
  tone: CourseTone;
  icon: CourseIcon;
  startDate: ISODateString | null;
  targetDate: ISODateString | null;
  status: CourseStatus;
  /** Last time a topic in this course was started or completed. */
  lastStudiedAt: ISODateTimeString | null;
  /** Topic touched most recently (for "last studied" information). */
  lastStudiedTopicId: Id | null;
}

export interface CourseSection extends Entity {
  courseId: Id;
  title: string;
  description: string;
  /** 0-based display order within the course. */
  order: number;
}

export interface Topic extends Entity {
  courseId: Id;
  sectionId: Id;
  title: string;
  description: string;
  /** Estimated learning duration in minutes. */
  estimatedMinutes: number | null;
  status: TopicStatus;
  /** 0-based display order within the section. */
  order: number;
  completedAt: ISODateTimeString | null;
}

export interface LearningResource extends Entity {
  courseId: Id;
  /** Optional topic association; `null` means course-level. */
  topicId: Id | null;
  title: string;
  type: ResourceType;
  /** An http(s) URL or a free-text reference (e.g. "Kurose & Ross, ch. 3"). */
  reference: string;
  description: string;
}

export interface LearningActivity {
  id: Id;
  courseId: Id;
  type: ActivityType;
  description: string;
  occurredAt: ISODateTimeString;
  /** Sample entries are illustrative; session entries were recorded in this tab. */
  origin: 'sample' | 'session';
}

export interface CoursesState {
  courses: Course[];
  sections: CourseSection[];
  topics: Topic[];
  resources: LearningResource[];
  activities: LearningActivity[];
}
