'use client';

import { ArrowUpRight, FlaskConical, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Id } from '@/types';
import {
  CALENDAR_TYPE_LABELS,
  EVENT_STATUS_LABELS,
  MILESTONE_STATUS_LABELS,
  PRIORITY_LABELS,
  SESSION_STATUS_LABELS,
} from '../constants';
import { usePlanner } from '../state/planner-context';
import type {
  CalendarItemType,
  EventStatus,
  MilestoneStatus,
  Priority,
  SessionStatus,
} from '../types';

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  return <span className={`pl-status pl-status-${status}`}>{SESSION_STATUS_LABELS[status]}</span>;
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  return (
    <span className={`pl-status pl-event-status-${status}`}>{EVENT_STATUS_LABELS[status]}</span>
  );
}

export function MilestoneStatusBadge({
  status,
  overdue,
}: {
  status: MilestoneStatus;
  overdue?: boolean;
}) {
  return (
    <span className="pl-badge-group">
      <span className={`pl-status pl-milestone-${status}`}>{MILESTONE_STATUS_LABELS[status]}</span>
      {overdue && (
        <span className="pl-status pl-overdue">
          <TriangleAlert size={11} aria-hidden="true" /> Overdue
        </span>
      )}
    </span>
  );
}

export function TypeBadge({ type }: { type: CalendarItemType }) {
  return (
    <span className={`pl-type pl-type-${type}`}>
      <span className="pl-type-dot" aria-hidden="true" />
      {CALENDAR_TYPE_LABELS[type]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`pl-priority pl-priority-${priority}`}>
      {PRIORITY_LABELS[priority]} priority
    </span>
  );
}

/** Course link (to the Phase 02 course page) — shows "removed" if the course no longer exists. */
export function CourseLink({
  courseId,
  compact = false,
}: {
  courseId: Id | null;
  compact?: boolean;
}) {
  const { lookup } = usePlanner();
  if (!courseId) return null;
  const course = lookup.course(courseId);
  if (!course) return <span className="pl-missing">Course removed</span>;
  return (
    <Link className="pl-course-link" href={`/courses/${course.id}`}>
      {course.title}
      {!compact && <ArrowUpRight size={12} aria-hidden="true" />}
    </Link>
  );
}

/** Subject name, as a button opening the subject details when `interactive`. */
export function SubjectLabel({
  subjectId,
  interactive = false,
}: {
  subjectId: Id | null;
  interactive?: boolean;
}) {
  const { lookup, openDialog } = usePlanner();
  if (!subjectId) return null;
  const subject = lookup.subject(subjectId);
  if (!subject) return <span className="pl-missing">Subject removed</span>;
  if (!interactive) return <span className="pl-subject-label">{subject.name}</span>;
  return (
    <button
      type="button"
      className="pl-subject-label pl-link-button"
      onClick={() => openDialog({ kind: 'subject-details', subjectId: subject.id })}
    >
      {subject.name}
    </button>
  );
}

export function TopicLabel({ topicId }: { topicId: Id | null }) {
  const { lookup } = usePlanner();
  if (!topicId) return null;
  const topic = lookup.topic(topicId);
  if (!topic) return <span className="pl-missing">Topic removed</span>;
  return (
    <span className="pl-topic-label">
      {topic.title}
      {topic.status === 'completed' && <span className="sr-only"> (topic completed)</span>}
    </span>
  );
}

/** Honest label for the illustrative sample records. */
export function SampleDataNote({ children }: { children?: ReactNode }) {
  const { hasSampleData } = usePlanner();
  if (!hasSampleData) return null;
  return (
    <p className="pl-sample-note">
      <FlaskConical size={14} aria-hidden="true" />
      <span>
        {children ??
          'Includes illustrative sample sessions, events and milestones generated around today’s date. They are not real study records.'}
      </span>
    </p>
  );
}

export function PlannerLoading() {
  return (
    <div className="pl-loading" role="status" aria-live="polite">
      <span className="pl-spinner" aria-hidden="true" />
      Preparing your planner for today…
    </div>
  );
}

export function PanelHeading({
  id,
  title,
  subtitle,
  action,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading pl-panel-heading">
      <div>
        <h2 id={id}>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
