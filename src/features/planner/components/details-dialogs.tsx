'use client';

import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Flag,
  Pencil,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { ProgressBar } from '@/components/ui/primitives';
import { FeatureFormDialog } from '@/features/courses';
import type { Id } from '@/types';
import { MILESTONE_STATUS_LABELS, MILESTONE_STATUSES } from '../constants';
import {
  formatDate,
  formatLongDate,
  formatMinutes,
  formatTimeRange,
  relativeDay,
} from '../lib/dates';
import { isOverdue, milestoneTiming } from '../lib/milestones';
import { findOverlaps, plannedMinutes, sortSessions } from '../lib/sessions';
import type { MilestoneStatus } from '../types';
import { usePlanner } from '../state/planner-context';
import {
  CourseLink,
  EventStatusBadge,
  MilestoneStatusBadge,
  PriorityBadge,
  SessionStatusBadge,
  SubjectLabel,
  TopicLabel,
  TypeBadge,
} from './planner-ui';
import { SessionActions } from './session-actions';

function Missing({ what, onClose }: { what: string; onClose: () => void }) {
  return (
    <FeatureFormDialog open onOpenChange={(next) => !next && onClose()} title={`${what} not found`}>
      <p className="cm-muted">This {what.toLowerCase()} was deleted.</p>
    </FeatureFormDialog>
  );
}

function DetailFooter({
  onEdit,
  onDelete,
  label,
}: {
  onEdit: () => void;
  onDelete: () => void;
  label: string;
}) {
  return (
    <div className="cm-dialog-footer pl-detail-footer">
      <button type="button" className="button secondary pl-danger-text" onClick={onDelete}>
        <Trash2 size={14} aria-hidden="true" /> Delete {label}
      </button>
      <button type="button" className="button primary" onClick={onEdit}>
        <Pencil size={14} aria-hidden="true" /> Edit {label}
      </button>
    </div>
  );
}

// ------------------------------------------------------------- session

export function SessionDetailsDialog({
  sessionId,
  onClose,
}: {
  sessionId: Id;
  onClose: () => void;
}) {
  const { state, lookup, openDialog, setTopicCompleted, today } = usePlanner();
  const session = state.sessions.find((item) => item.id === sessionId);
  if (!session) return <Missing what="Session" onClose={onClose} />;
  const topic = lookup.topic(session.topicId);
  const overlaps = findOverlaps(session, state.sessions);
  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={session.title}
      description={`${formatLongDate(session.date)} · ${formatTimeRange(session.startTime, session.endTime)}`}
      size="wide"
    >
      <div className="pl-detail-badges">
        <TypeBadge type="study-session" />
        <SessionStatusBadge status={session.status} />
        <PriorityBadge priority={session.priority} />
      </div>
      <dl className="pl-detail-list">
        <div>
          <dt>When</dt>
          <dd>
            {relativeDay(session.date, today)} ·{' '}
            {formatTimeRange(session.startTime, session.endTime)}
          </dd>
        </div>
        <div>
          <dt>Planned duration</dt>
          <dd>{formatMinutes(plannedMinutes(session))}</dd>
        </div>
        {session.status === 'completed' && (
          <div>
            <dt>Completion record</dt>
            <dd>
              {formatMinutes(session.actualMinutes ?? 0)} studied
              {session.completedAt
                ? ` · completed ${formatDate(session.completedAt.slice(0, 10))}`
                : ''}
            </dd>
          </div>
        )}
        <div>
          <dt>Subject</dt>
          <dd>{session.subjectId ? <SubjectLabel subjectId={session.subjectId} /> : '—'}</dd>
        </div>
        <div>
          <dt>Course</dt>
          <dd>{session.courseId ? <CourseLink courseId={session.courseId} /> : '—'}</dd>
        </div>
        <div>
          <dt>Topic</dt>
          <dd>
            {session.topicId ? <TopicLabel topicId={session.topicId} /> : '—'}
            {topic && (
              <button
                type="button"
                className="pl-link-button pl-topic-toggle"
                aria-pressed={topic.status === 'completed'}
                onClick={() => setTopicCompleted(topic.id, topic.status !== 'completed')}
              >
                {topic.status === 'completed' ? (
                  <>
                    <CheckCircle2 size={13} aria-hidden="true" /> Topic completed — undo
                  </>
                ) : (
                  <>
                    <Circle size={13} aria-hidden="true" /> Mark topic complete
                  </>
                )}
              </button>
            )}
          </dd>
        </div>
      </dl>
      {session.description && <p className="pl-detail-description">{session.description}</p>}
      {overlaps.length > 0 && (
        <p className="pl-warning" role="note">
          <TriangleAlert size={15} aria-hidden="true" />
          <span>Overlaps with {overlaps.map((item) => item.title).join(', ')}.</span>
        </p>
      )}
      <SessionActions session={session} showEdit={false} showTimer />
      <DetailFooter
        label="session"
        onEdit={() => openDialog({ kind: 'session-form', sessionId: session.id })}
        onDelete={() =>
          openDialog({ kind: 'confirm-delete', target: { kind: 'session', id: session.id } })
        }
      />
    </FeatureFormDialog>
  );
}

// --------------------------------------------------------------- event

export function EventDetailsDialog({ eventId, onClose }: { eventId: Id; onClose: () => void }) {
  const { state, openDialog, today } = usePlanner();
  const event = state.events.find((item) => item.id === eventId);
  if (!event) return <Missing what="Event" onClose={onClose} />;
  const dateLabel = event.endDate
    ? `${formatDate(event.startDate, { weekday: true })} – ${formatDate(event.endDate, { weekday: true })}`
    : formatLongDate(event.startDate);
  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={event.title}
      description={`${dateLabel} · ${event.allDay ? 'All day' : formatTimeRange(event.startTime, event.endTime)}`}
      size="wide"
    >
      <div className="pl-detail-badges">
        <TypeBadge type={event.type} />
        <EventStatusBadge status={event.status} />
        <PriorityBadge priority={event.priority} />
      </div>
      <dl className="pl-detail-list">
        <div>
          <dt>When</dt>
          <dd>
            {relativeDay(event.startDate, today)} ·{' '}
            {event.allDay ? 'All day' : formatTimeRange(event.startTime, event.endTime)}
          </dd>
        </div>
        <div>
          <dt>Subject</dt>
          <dd>{event.subjectId ? <SubjectLabel subjectId={event.subjectId} /> : '—'}</dd>
        </div>
        <div>
          <dt>Course</dt>
          <dd>{event.courseId ? <CourseLink courseId={event.courseId} /> : '—'}</dd>
        </div>
      </dl>
      {event.description && <p className="pl-detail-description">{event.description}</p>}
      <DetailFooter
        label="event"
        onEdit={() => openDialog({ kind: 'event-form', eventId: event.id })}
        onDelete={() =>
          openDialog({ kind: 'confirm-delete', target: { kind: 'event', id: event.id } })
        }
      />
    </FeatureFormDialog>
  );
}

// ------------------------------------------------------------- subject

export function SubjectDetailsDialog({
  subjectId,
  onClose,
}: {
  subjectId: Id;
  onClose: () => void;
}) {
  const { state, lookup, openDialog, setTopicCompleted, today } = usePlanner();
  const subject = state.subjects.find((item) => item.id === subjectId);
  if (!subject) return <Missing what="Subject" onClose={onClose} />;
  const progress = lookup.subjectProgress(subject);
  const sessions = sortSessions(
    state.sessions.filter((session) => session.subjectId === subject.id),
  );
  const upcoming = sessions.filter(
    (session) => session.date >= today && session.status !== 'completed',
  );
  const past = sessions.filter((session) => !upcoming.includes(session)).reverse();
  const milestones = state.milestones.filter((milestone) => milestone.subjectId === subject.id);

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={subject.name}
      description={subject.description || 'No description yet.'}
      size="wide"
    >
      <div className="pl-detail-badges">
        <PriorityBadge priority={subject.priority} />
        {subject.targetDate && (
          <span className="pl-chip-muted">Target {formatDate(subject.targetDate)}</span>
        )}
      </div>
      <dl className="pl-detail-list">
        <div>
          <dt>Associated course</dt>
          <dd>
            {progress.source === 'manual' ? (
              'Not linked to a course'
            ) : progress.source === 'missing' ? (
              <span className="pl-missing">Linked course or section was removed</span>
            ) : (
              <>
                <CourseLink courseId={subject.courseId} />
                {progress.section && (
                  <span className="pl-muted-inline"> · {progress.section.title}</span>
                )}
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Topic completion</dt>
          <dd>
            {progress.completedTopics} of {progress.totalTopics} topics · {progress.percent}%
          </dd>
        </div>
      </dl>
      <ProgressBar value={progress.percent} label={`${subject.name} progress`} />

      <h3 className="pl-subheading">Topics</h3>
      {progress.source === 'manual' ? (
        <p className="cm-muted">
          Topic counts are entered manually because this subject is not linked to a course.
        </p>
      ) : progress.topics.length === 0 ? (
        <p className="cm-muted">The linked course has no topics yet. Add topics in My Courses.</p>
      ) : (
        <ul className="pl-topic-list">
          {progress.topics.map((topic) => {
            const done = topic.status === 'completed';
            return (
              <li key={topic.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => setTopicCompleted(topic.id, !done)}
                  />
                  <span className={done ? 'pl-topic-done' : undefined}>{topic.title}</span>
                </label>
                {topic.status === 'in-progress' && (
                  <span className="pl-chip-muted">In progress</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {progress.source !== 'manual' && progress.topics.length > 0 && (
        <p className="cm-hint">Ticking a topic updates the same topic in My Courses.</p>
      )}

      <h3 className="pl-subheading">Related study sessions</h3>
      {sessions.length === 0 ? (
        <p className="cm-muted">No sessions planned for this subject yet.</p>
      ) : (
        <ul className="pl-mini-list">
          {[...upcoming.slice(0, 4), ...past.slice(0, 4)].map((session) => (
            <li key={session.id}>
              <button
                type="button"
                className="pl-link-button"
                onClick={() => openDialog({ kind: 'session-details', sessionId: session.id })}
              >
                {session.title}
              </button>
              <span>
                {formatDate(session.date, { year: false })} ·{' '}
                {formatTimeRange(session.startTime, session.endTime)}
              </span>
              <SessionStatusBadge status={session.status} />
            </li>
          ))}
        </ul>
      )}
      {milestones.length > 0 && (
        <>
          <h3 className="pl-subheading">Milestones</h3>
          <ul className="pl-mini-list">
            {milestones.map((milestone) => (
              <li key={milestone.id}>
                <Flag size={12} aria-hidden="true" />
                <span>{milestone.title}</span>
                <span>{milestoneTiming(milestone, today)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="cm-dialog-footer pl-detail-footer">
        <button
          type="button"
          className="button secondary pl-danger-text"
          onClick={() =>
            openDialog({ kind: 'confirm-delete', target: { kind: 'subject', id: subject.id } })
          }
        >
          <Trash2 size={14} aria-hidden="true" /> Delete subject
        </button>
        <button
          type="button"
          className="button secondary"
          onClick={() =>
            openDialog({
              kind: 'session-form',
              defaults: { subjectId: subject.id, courseId: subject.courseId ?? undefined },
            })
          }
        >
          <CalendarPlus size={14} aria-hidden="true" /> Plan a session
        </button>
        <button
          type="button"
          className="button primary"
          onClick={() => openDialog({ kind: 'subject-form', subjectId: subject.id })}
        >
          <Pencil size={14} aria-hidden="true" /> Edit subject
        </button>
      </div>
    </FeatureFormDialog>
  );
}

// ----------------------------------------------------------- milestone

export function MilestoneDetailsDialog({
  milestoneId,
  onClose,
}: {
  milestoneId: Id;
  onClose: () => void;
}) {
  const { state, openDialog, setMilestoneStatus, today } = usePlanner();
  const milestone = state.milestones.find((item) => item.id === milestoneId);
  if (!milestone) return <Missing what="Milestone" onClose={onClose} />;
  const overdue = isOverdue(milestone, today);
  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={milestone.title}
      description={`Target ${formatLongDate(milestone.targetDate)} · ${milestoneTiming(milestone, today)}`}
      size="wide"
    >
      <div className="pl-detail-badges">
        <MilestoneStatusBadge status={milestone.status} overdue={overdue} />
        <PriorityBadge priority={milestone.priority} />
      </div>
      <dl className="pl-detail-list">
        <div>
          <dt>Subject</dt>
          <dd>{milestone.subjectId ? <SubjectLabel subjectId={milestone.subjectId} /> : '—'}</dd>
        </div>
        <div>
          <dt>Course</dt>
          <dd>{milestone.courseId ? <CourseLink courseId={milestone.courseId} /> : '—'}</dd>
        </div>
        {milestone.completedDate && (
          <div>
            <dt>Completed on</dt>
            <dd>{formatLongDate(milestone.completedDate)}</dd>
          </div>
        )}
      </dl>
      {milestone.description && <p className="pl-detail-description">{milestone.description}</p>}
      <label className="cm-label" htmlFor="pl-milestone-detail-status">
        Update status
      </label>
      <select
        id="pl-milestone-detail-status"
        className="input-field cm-select-compact"
        value={milestone.status}
        onChange={(event) =>
          setMilestoneStatus(milestone.id, event.target.value as MilestoneStatus)
        }
      >
        {MILESTONE_STATUSES.map((status) => (
          <option key={status} value={status}>
            {MILESTONE_STATUS_LABELS[status]}
          </option>
        ))}
      </select>
      <DetailFooter
        label="milestone"
        onEdit={() => openDialog({ kind: 'milestone-form', milestoneId: milestone.id })}
        onDelete={() =>
          openDialog({ kind: 'confirm-delete', target: { kind: 'milestone', id: milestone.id } })
        }
      />
    </FeatureFormDialog>
  );
}
