import type { Entity, Id, ISODateString, ISODateTimeString } from '@/types';
import type {
  CALENDAR_ITEM_TYPES,
  EVENT_STATUSES,
  EVENT_TYPES,
  MILESTONE_STATUSES,
  PRIORITIES,
  SESSION_STATUSES,
} from '../constants';

/**
 * Academic Planning domain model (Phase 03).
 *
 * Courses, sections and topics are NOT copied here: planner records reference
 * the Phase 02 course store by id (`courseId`, `sectionId`, `topicId`).
 * References are resolved at render time; ids that no longer exist (e.g. a
 * course deleted this session) are shown as "removed" rather than crashing.
 *
 * Dates are calendar dates (`YYYY-MM-DD`) and times are wall-clock times
 * (`HH:mm`) in the viewer's local time. They are never converted through a
 * time zone, so a session on "2026-12-04 09:00" stays on that day for everyone.
 */

export type SessionStatus = (typeof SESSION_STATUSES)[number];
export type EventType = (typeof EVENT_TYPES)[number];
export type CalendarItemType = (typeof CALENDAR_ITEM_TYPES)[number];
export type EventStatus = (typeof EVENT_STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

/** Wall-clock time, `HH:mm` (24 h). */
export type TimeString = string;

export interface StudySession extends Entity {
  title: string;
  subjectId: Id | null;
  courseId: Id | null;
  /** Optional Phase 02 topic; must belong to `courseId`. */
  topicId: Id | null;
  date: ISODateString;
  startTime: TimeString;
  /** Same day, strictly after `startTime` (cross-midnight sessions are not supported). */
  endTime: TimeString;
  priority: Priority;
  description: string;
  status: SessionStatus;
  /** When the session was started (status → in-progress). */
  startedAt: ISODateTimeString | null;
  /** Completion record — both set if and only if status is `completed`. */
  completedAt: ISODateTimeString | null;
  actualMinutes: number | null;
}

export interface AcademicEvent extends Entity {
  title: string;
  type: EventType;
  startDate: ISODateString;
  /** Inclusive end date for multi-day events; null = single day. */
  endDate: ISODateString | null;
  allDay: boolean;
  startTime: TimeString | null;
  endTime: TimeString | null;
  description: string;
  courseId: Id | null;
  subjectId: Id | null;
  priority: Priority;
  status: EventStatus;
}

export interface Subject extends Entity {
  name: string;
  description: string;
  category: string;
  /** Linked Phase 02 course. When set, topic counts are derived from it. */
  courseId: Id | null;
  /** Optional section of `courseId` that this subject covers; null = whole course. */
  sectionId: Id | null;
  priority: Priority;
  targetDate: ISODateString | null;
  /**
   * Only used when the subject is NOT linked to a course (e.g. a subject you
   * have not built a course for yet). Linked subjects ignore these.
   */
  manualTotalTopics: number | null;
  manualCompletedTopics: number | null;
}

export interface Milestone extends Entity {
  title: string;
  description: string;
  courseId: Id | null;
  subjectId: Id | null;
  targetDate: ISODateString;
  priority: Priority;
  status: MilestoneStatus;
  /** Required when status is `completed`. */
  completedDate: ISODateString | null;
}

/** Optional stopwatch attached to one study session. */
export interface SessionTimer {
  sessionId: Id;
  /** Epoch ms of the last start/resume; null while paused. */
  runningSince: number | null;
  /** Elapsed ms accumulated before the current run. */
  accumulatedMs: number;
}

export interface PlannerState {
  sessions: StudySession[];
  events: AcademicEvent[];
  subjects: Subject[];
  milestones: Milestone[];
  timer: SessionTimer | null;
}

/** Normalised view of anything shown on the calendar. */
export interface CalendarItem {
  kind: 'session' | 'event' | 'external';
  sourceHref?: string;
  id: Id;
  type: CalendarItemType;
  title: string;
  startDate: ISODateString;
  endDate: ISODateString;
  allDay: boolean;
  startTime: TimeString | null;
  endTime: TimeString | null;
  status: SessionStatus | EventStatus;
  priority: Priority;
  courseId: Id | null;
  subjectId: Id | null;
}
