'use client';

import {
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  Flag,
  Plus,
} from 'lucide-react';
import Link from 'next/link';
import { EmptyState } from '@/features/courses';
import { UPCOMING_DAYS } from '../constants';
import {
  overviewStats,
  sessionsBetween,
  summarize,
  upcomingAgenda,
  dailyActivity,
} from '../lib/analytics';
import {
  addDays,
  formatDate,
  formatLongDate,
  formatMinutes,
  formatTimeRange,
  relativeDay,
  toHours,
  weekDates,
  weekdayName,
} from '../lib/dates';
import { milestoneTiming } from '../lib/milestones';
import { overlapMap, plannedMinutes, sessionsOn } from '../lib/sessions';
import { usePlanner } from '../state/planner-context';
import { BarChart } from './bar-chart';
import { PlannerPage } from './planner-page';
import {
  CourseLink,
  PanelHeading,
  SampleDataNote,
  SessionStatusBadge,
  SubjectLabel,
  TopicLabel,
  TypeBadge,
} from './planner-ui';
import { SessionActions } from './session-actions';
import { TimerPanel } from './timer-panel';

export function PlannerHeaderActions() {
  const { openDialog, ready } = usePlanner();
  return (
    <>
      <button
        type="button"
        className="button secondary"
        disabled={!ready}
        onClick={() => openDialog({ kind: 'event-form' })}
      >
        <CalendarPlus size={15} aria-hidden="true" /> Add Academic Event
      </button>
      <button
        type="button"
        className="button primary"
        disabled={!ready}
        onClick={() => openDialog({ kind: 'session-form' })}
      >
        <Plus size={15} aria-hidden="true" /> Add Study Session
      </button>
    </>
  );
}

function TodayLine() {
  const { ready, today } = usePlanner();
  return (
    <p className="pl-today" aria-live="polite">
      <CalendarClock size={14} aria-hidden="true" />
      {ready ? formatLongDate(today) : 'Loading today’s date…'}
    </p>
  );
}

export function PlannerOverview() {
  return (
    <PlannerPage
      id="planner-heading"
      eyebrow="YOUR WORKSPACE / STUDY PLANNER"
      title="Academic Planner"
      subtitle="Plan your learning journey and stay consistent."
      meta={<TodayLine />}
      actions={<PlannerHeaderActions />}
    >
      <OverviewContent />
    </PlannerPage>
  );
}

function OverviewContent() {
  const { state, today } = usePlanner();
  const stats = overviewStats(state, today);
  const week = weekDates(today);
  const weekTotals = summarize(sessionsBetween(state.sessions, week[0]!, week[6]!));
  const days = dailyActivity(state.sessions, week);

  return (
    <>
      <SampleDataNote />
      <section className="stats-grid pl-stats" aria-label="Planner statistics">
        <article className="stat-card">
          <div className="stat-top">
            <span>Today&apos;s Study Hours</span>
            <span className="stat-icon green">
              <Clock3 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">
            {toHours(stats.todayCompletedMinutes)}
            <span>/ {toHours(stats.todayPlannedMinutes)} h</span>
          </div>
          <p>Completed of planned study time today</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Planned Sessions</span>
            <span className="stat-icon blue">
              <CalendarClock size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.plannedSessions}</div>
          <p>Still to do from today until Sunday</p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Completed Sessions</span>
            <span className="stat-icon purple">
              <CheckCircle2 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.completedSessionsThisWeek}</div>
          <p>
            Finished this week
            {stats.skippedSessionsThisWeek > 0 ? ` · ${stats.skippedSessionsThisWeek} skipped` : ''}
          </p>
        </article>
        <article className="stat-card">
          <div className="stat-top">
            <span>Upcoming Academic Events</span>
            <span className="stat-icon orange">
              <CalendarCheck2 size={16} aria-hidden="true" />
            </span>
          </div>
          <div className="stat-value">{stats.upcomingEvents}</div>
          <p>Events and milestones in the next {UPCOMING_DAYS} days</p>
        </article>
      </section>

      <TimerPanel />

      <div className="pl-overview-grid">
        <TodaySchedule />
        <UpcomingEvents />
      </div>

      <section className="panel pl-panel" aria-labelledby="pl-weekly-summary-heading">
        <PanelHeading
          id="pl-weekly-summary-heading"
          title="Weekly summary"
          subtitle={`${formatDate(week[0]!, { year: false })} – ${formatDate(week[6]!)}`}
          action={
            <Link className="text-action" href="/planner/schedule">
              Weekly schedule
            </Link>
          }
        />
        <dl className="pl-summary-list">
          <div>
            <dt>Planned</dt>
            <dd>{toHours(weekTotals.plannedMinutes)} h</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>{toHours(weekTotals.completedMinutes)} h</dd>
          </div>
          <div>
            <dt>Remaining</dt>
            <dd>{toHours(weekTotals.remainingMinutes)} h</dd>
          </div>
          <div>
            <dt>Completion</dt>
            <dd>{weekTotals.completionRate}%</dd>
          </div>
        </dl>
        <BarChart
          caption="Planned and completed study hours for each day of this week"
          data={days.map((day) => ({
            key: day.date,
            label: weekdayName(day.date, true),
            description: formatLongDate(day.date),
            planned: day.plannedMinutes,
            completed: day.completedMinutes,
            highlight: day.date === today,
          }))}
        />
      </section>
    </>
  );
}

function TodaySchedule() {
  const { state, today, openDialog } = usePlanner();
  const sessions = sessionsOn(state.sessions, today);
  const overlaps = overlapMap(sessions);
  return (
    <section className="panel pl-panel" aria-labelledby="pl-today-heading">
      <PanelHeading
        id="pl-today-heading"
        title="Today's schedule"
        subtitle={`${sessions.length} session${sessions.length === 1 ? '' : 's'} planned`}
        action={
          <button
            type="button"
            className="button secondary cm-compact-button"
            onClick={() => openDialog({ kind: 'session-form', defaults: { date: today } })}
          >
            <Plus size={13} aria-hidden="true" /> Add
          </button>
        }
      />
      {sessions.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarClock}
          title="Nothing scheduled today"
          description="Add a study session to give today some structure."
        />
      ) : (
        <ol className="pl-session-list">
          {sessions.map((session) => (
            <li key={session.id} className={`pl-session-card is-${session.status}`}>
              <div className="pl-session-time">
                <strong>{formatTimeRange(session.startTime, session.endTime)}</strong>
                <span>{formatMinutes(plannedMinutes(session))}</span>
              </div>
              <div className="pl-session-main">
                <div className="pl-session-title-row">
                  <button
                    type="button"
                    className="pl-link-button pl-session-title"
                    onClick={() => openDialog({ kind: 'session-details', sessionId: session.id })}
                  >
                    {session.title}
                  </button>
                  <SessionStatusBadge status={session.status} />
                </div>
                <p className="pl-session-meta">
                  <SubjectLabel subjectId={session.subjectId} />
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
                {overlaps.has(session.id) && (
                  <p className="pl-overlap-flag">Overlaps another session</p>
                )}
                <SessionActions session={session} compact />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function UpcomingEvents() {
  const { state, today, openDialog } = usePlanner();
  const agenda = upcomingAgenda(state, today, addDays(today, UPCOMING_DAYS)).slice(0, 6);
  return (
    <section className="panel pl-panel" aria-labelledby="pl-upcoming-heading">
      <PanelHeading
        id="pl-upcoming-heading"
        title="Upcoming events"
        subtitle={`Next ${UPCOMING_DAYS} days`}
        action={
          <Link className="text-action" href="/planner/calendar">
            Calendar
          </Link>
        }
      />
      {agenda.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarCheck2}
          title="No upcoming academic events"
          description="Exams, deadlines and milestones you add will appear here."
        />
      ) : (
        <ul className="pl-agenda">
          {agenda.map((entry) =>
            entry.kind === 'event' ? (
              <li key={entry.id}>
                <div className={`pl-date-chip pl-type-${entry.event.type}`}>
                  <span>{weekdayName(entry.date, true)}</span>
                  <strong>{Number(entry.date.slice(8))}</strong>
                </div>
                <div className="pl-agenda-body">
                  <button
                    type="button"
                    className="pl-link-button pl-agenda-title"
                    onClick={() => openDialog({ kind: 'event-details', eventId: entry.id })}
                  >
                    {entry.event.title}
                  </button>
                  <p>
                    <TypeBadge type={entry.event.type} />
                    <span>
                      {relativeDay(entry.event.startDate, today)} ·{' '}
                      {entry.event.allDay
                        ? 'All day'
                        : formatTimeRange(entry.event.startTime, entry.event.endTime)}
                    </span>
                  </p>
                </div>
              </li>
            ) : (
              <li key={entry.id}>
                <div className="pl-date-chip pl-milestone-chip">
                  <span>{weekdayName(entry.date, true)}</span>
                  <strong>{Number(entry.date.slice(8))}</strong>
                </div>
                <div className="pl-agenda-body">
                  <button
                    type="button"
                    className="pl-link-button pl-agenda-title"
                    onClick={() => openDialog({ kind: 'milestone-details', milestoneId: entry.id })}
                  >
                    {entry.milestone.title}
                  </button>
                  <p>
                    <span className="pl-type pl-type-milestone">
                      <Flag size={10} aria-hidden="true" /> Milestone
                    </span>
                    <span>{milestoneTiming(entry.milestone, today)}</span>
                  </p>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
    </section>
  );
}
