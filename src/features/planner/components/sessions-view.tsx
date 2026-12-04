'use client';

import { BookOpenCheck, History, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/features/courses';
import { SESSION_STATUS_LABELS, SESSION_STATUSES } from '../constants';
import { summarize } from '../lib/analytics';
import { addDays, formatDate, formatMinutes, formatTimeRange, relativeDay } from '../lib/dates';
import { overlapMap, plannedMinutes, sortSessions } from '../lib/sessions';
import type { SessionStatus, StudySession } from '../types';
import { usePlanner } from '../state/planner-context';
import { PlannerPage } from './planner-page';
import {
  CourseLink,
  PanelHeading,
  PriorityBadge,
  SampleDataNote,
  SessionStatusBadge,
  SubjectLabel,
  TopicLabel,
} from './planner-ui';
import { SessionActions } from './session-actions';
import { TimerPanel } from './timer-panel';

export function SessionsView() {
  const { openDialog, ready } = usePlanner();
  return (
    <PlannerPage
      id="planner-sessions-heading"
      eyebrow="STUDY PLANNER / STUDY SESSIONS"
      title="Study Sessions"
      subtitle="Plan, run and review focused study time."
      actions={
        <button
          type="button"
          className="button primary"
          disabled={!ready}
          onClick={() => openDialog({ kind: 'session-form' })}
        >
          <Plus size={15} aria-hidden="true" /> Add Study Session
        </button>
      }
    >
      <SessionsContent />
    </PlannerPage>
  );
}

function SessionsContent() {
  const { state, today } = usePlanner();
  const upcoming = sortSessions(
    state.sessions.filter(
      (session) =>
        session.date >= today && (session.status === 'planned' || session.status === 'in-progress'),
    ),
  );
  const overdue = sortSessions(
    state.sessions.filter((session) => session.date < today && session.status === 'planned'),
  );
  const conflicts = overlapMap(state.sessions);
  return (
    <>
      <TimerPanel />
      <section className="panel pl-panel" aria-labelledby="pl-upcoming-sessions-heading">
        <PanelHeading
          id="pl-upcoming-sessions-heading"
          title="Upcoming sessions"
          subtitle="Planned and in-progress sessions from today onward. Start a timer from any of them."
        />
        {upcoming.length === 0 ? (
          <EmptyState
            compact
            icon={BookOpenCheck}
            title="No upcoming sessions"
            description="Add a study session to plan your next block of focused work."
          />
        ) : (
          <ul className="pl-row-list">
            {upcoming.map((session) => (
              <SessionRow key={session.id} session={session} conflict={conflicts.has(session.id)} />
            ))}
          </ul>
        )}
      </section>
      {overdue.length > 0 && (
        <section className="panel pl-panel" aria-labelledby="pl-overdue-sessions-heading">
          <PanelHeading
            id="pl-overdue-sessions-heading"
            title="Not yet recorded"
            subtitle="Past sessions still marked as planned — complete or cancel them to keep analytics accurate."
          />
          <ul className="pl-row-list">
            {overdue.map((session) => (
              <SessionRow key={session.id} session={session} conflict={false} />
            ))}
          </ul>
        </section>
      )}
      <SessionHistory />
    </>
  );
}

function SessionRow({ session, conflict }: { session: StudySession; conflict: boolean }) {
  const { openDialog, today } = usePlanner();
  return (
    <li className={`pl-row is-${session.status}`}>
      <div className="pl-row-date">
        <strong>{relativeDay(session.date, today)}</strong>
        <span>{formatDate(session.date, { weekday: true, year: false })}</span>
      </div>
      <div className="pl-row-main">
        <div className="pl-session-title-row">
          <button
            type="button"
            className="pl-link-button pl-session-title"
            onClick={() => openDialog({ kind: 'session-details', sessionId: session.id })}
          >
            {session.title}
          </button>
          <SessionStatusBadge status={session.status} />
          {session.priority === 'high' && <PriorityBadge priority="high" />}
        </div>
        <p className="pl-session-meta">
          <span>
            {formatTimeRange(session.startTime, session.endTime)} ·{' '}
            {formatMinutes(plannedMinutes(session))}
          </span>
          {session.subjectId && (
            <>
              <span aria-hidden="true">·</span>
              <SubjectLabel subjectId={session.subjectId} />
            </>
          )}
          {session.courseId && (
            <>
              <span aria-hidden="true">·</span>
              <CourseLink courseId={session.courseId} compact />
            </>
          )}
          {session.topicId && (
            <>
              <span aria-hidden="true">·</span>
              <TopicLabel topicId={session.topicId} />
            </>
          )}
        </p>
        {conflict && <p className="pl-overlap-flag">Overlaps another session</p>}
      </div>
      <SessionActions session={session} compact showTimer showDelete />
    </li>
  );
}

const RANGES = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: 'all', label: 'All history' },
] as const;

function SessionHistory() {
  const { state, today, openDialog } = usePlanner();
  const [range, setRange] = useState<(typeof RANGES)[number]['value']>('30');
  const [subjectId, setSubjectId] = useState('all');
  const [status, setStatus] = useState<'all' | SessionStatus>('all');
  const from = range === 'all' ? '' : addDays(today, 1 - Number(range));
  const history = sortSessions(
    state.sessions.filter(
      (session) =>
        (session.date < today || session.status === 'completed' || session.status === 'skipped') &&
        session.date <= today &&
        (!from || session.date >= from) &&
        (subjectId === 'all' ||
          (subjectId === 'none' ? !session.subjectId : session.subjectId === subjectId)) &&
        (status === 'all' || session.status === status),
    ),
  ).reverse();
  const totals = summarize(history);

  return (
    <section className="panel pl-panel" aria-labelledby="pl-history-heading">
      <PanelHeading
        id="pl-history-heading"
        title="Session history"
        subtitle="Past sessions with their completion records."
      />
      <SampleDataNote>History includes illustrative sample sessions.</SampleDataNote>
      <div className="pl-filters" role="group" aria-label="Filter session history">
        <label className="cm-inline-label" htmlFor="pl-history-range">
          Period
        </label>
        <select
          id="pl-history-range"
          className="input-field cm-select-compact"
          value={range}
          onChange={(event) => setRange(event.target.value as typeof range)}
        >
          {RANGES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <label className="cm-inline-label" htmlFor="pl-history-subject">
          Subject
        </label>
        <select
          id="pl-history-subject"
          className="input-field cm-select-compact"
          value={subjectId}
          onChange={(event) => setSubjectId(event.target.value)}
        >
          <option value="all">All subjects</option>
          {state.subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
          <option value="none">No subject</option>
        </select>
        <label className="cm-inline-label" htmlFor="pl-history-status">
          Status
        </label>
        <select
          id="pl-history-status"
          className="input-field cm-select-compact"
          value={status}
          onChange={(event) => setStatus(event.target.value as typeof status)}
        >
          <option value="all">All statuses</option>
          {SESSION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {SESSION_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
      <p className="cm-results-count" aria-live="polite">
        {history.length} session{history.length === 1 ? '' : 's'} ·{' '}
        {formatMinutes(totals.completedMinutes)} studied · {totals.completedSessions} completed ·{' '}
        {totals.skippedSessions} skipped
      </p>
      {history.length === 0 ? (
        <EmptyState
          compact
          icon={History}
          title="No sessions match these filters"
          description="Try a longer period or another subject."
        />
      ) : (
        <div className="pl-table-wrap">
          <table className="pl-table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Session</th>
                <th scope="col">Subject</th>
                <th scope="col">Planned</th>
                <th scope="col">Studied</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((session) => (
                <tr key={session.id}>
                  <td>{formatDate(session.date, { weekday: true, year: false })}</td>
                  <td>
                    <button
                      type="button"
                      className="pl-link-button"
                      onClick={() => openDialog({ kind: 'session-details', sessionId: session.id })}
                    >
                      {session.title}
                    </button>
                  </td>
                  <td>
                    {session.subjectId ? <SubjectLabel subjectId={session.subjectId} /> : '—'}
                  </td>
                  <td>{formatMinutes(plannedMinutes(session))}</td>
                  <td>
                    {session.status === 'completed'
                      ? formatMinutes(session.actualMinutes ?? 0)
                      : '—'}
                  </td>
                  <td>
                    <SessionStatusBadge status={session.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
