'use client';

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { STUDY_WINDOW } from '../constants';
import { summarize } from '../lib/analytics';
import {
  addDays,
  formatLongDate,
  formatMinutes,
  formatTimeRange,
  formatWeekRange,
  startOfWeek,
  toHours,
  weekDates,
  weekdayName,
  minutesToTime,
  monthName,
} from '../lib/dates';
import { freeSlots, overlapMap, plannedMinutes, sessionsOn } from '../lib/sessions';
import { usePlanner } from '../state/planner-context';
import { PlannerPage } from './planner-page';
import { SessionStatusBadge, SubjectLabel } from './planner-ui';

export function WeeklySchedule() {
  const { openDialog, ready } = usePlanner();
  return (
    <PlannerPage
      id="planner-schedule-heading"
      eyebrow="STUDY PLANNER / WEEKLY SCHEDULE"
      title="Weekly Schedule"
      subtitle="Your week at a glance — the same sessions as the calendar and session list."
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
      <ScheduleContent />
    </PlannerPage>
  );
}

function ScheduleContent() {
  const { state, today, openDialog } = usePlanner();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const days = weekDates(weekStart);
  const weekSessions = state.sessions.filter(
    (session) => session.date >= days[0]! && session.date <= days[6]!,
  );
  const totals = summarize(weekSessions);
  const conflicts = overlapMap(weekSessions);
  const windowHours = toHours(STUDY_WINDOW.end - STUDY_WINDOW.start);

  return (
    <>
      <div className="panel pl-calendar-toolbar">
        <div className="pl-calendar-nav">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous week"
            onClick={() => setWeekStart(addDays(weekStart, -7))}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="button secondary cm-compact-button"
            onClick={() => setWeekStart(startOfWeek(today))}
          >
            This week
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Next week"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
          >
            <ChevronRight size={16} />
          </button>
          <h2 className="pl-calendar-title" aria-live="polite">
            {formatWeekRange(weekStart)}
          </h2>
        </div>
        <dl className="pl-summary-inline">
          <div>
            <dt>Planned</dt>
            <dd>{toHours(totals.plannedMinutes)} h</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>{toHours(totals.completedMinutes)} h</dd>
          </div>
          <div>
            <dt>Sessions</dt>
            <dd>
              {totals.completedSessions}/{totals.sessions}
            </dd>
          </div>
          {conflicts.size > 0 && (
            <div className="is-warning">
              <dt>Overlaps</dt>
              <dd>{conflicts.size} sessions</dd>
            </div>
          )}
        </dl>
      </div>
      <p className="cm-hint pl-window-hint">
        Open time is the unscheduled part of a {windowHours}-hour study window (
        {formatTimeRange(minutesToTime(STUDY_WINDOW.start), minutesToTime(STUDY_WINDOW.end))}). It
        is a guide only — sessions can be scheduled at any time.
      </p>

      <div className="pl-schedule">
        {days.map((date) => {
          const daySessions = sessionsOn(state.sessions, date);
          const dayTotals = summarize(daySessions);
          const open = freeSlots(daySessions, STUDY_WINDOW);
          const openMinutes = open.reduce((sum, slot) => sum + slot.end - slot.start, 0);
          const isToday = date === today;
          return (
            <section
              key={date}
              className={isToday ? 'panel pl-schedule-day is-today' : 'panel pl-schedule-day'}
              aria-labelledby={`pl-day-${date}`}
            >
              <header className="pl-schedule-head">
                <h3 id={`pl-day-${date}`}>
                  <span>{weekdayName(date)}</span>
                  <small>
                    {Number(date.slice(8))} {monthName(date)}
                    {isToday ? ' · Today' : ''}
                  </small>
                </h3>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Add study session on ${formatLongDate(date)}`}
                  onClick={() => openDialog({ kind: 'session-form', defaults: { date } })}
                >
                  <Plus size={14} />
                </button>
              </header>
              <p className="pl-schedule-meta">
                <span>{toHours(dayTotals.plannedMinutes)} h planned</span>
                {dayTotals.completedSessions > 0 && (
                  <span className="pl-done">
                    <CheckCircle2 size={12} aria-hidden="true" /> {dayTotals.completedSessions} done
                  </span>
                )}
              </p>
              {daySessions.length === 0 ? (
                <p className="pl-week-empty">No sessions</p>
              ) : (
                <ul className="pl-schedule-list">
                  {daySessions.map((session) => (
                    <li key={session.id} className={`pl-schedule-item is-${session.status}`}>
                      <button
                        type="button"
                        className="pl-link-button pl-schedule-title"
                        onClick={() =>
                          openDialog({ kind: 'session-details', sessionId: session.id })
                        }
                      >
                        {session.title}
                      </button>
                      <span className="pl-schedule-time">
                        {formatTimeRange(session.startTime, session.endTime)} ·{' '}
                        {formatMinutes(plannedMinutes(session))}
                      </span>
                      {session.subjectId && <SubjectLabel subjectId={session.subjectId} />}
                      <span className="pl-schedule-badges">
                        <SessionStatusBadge status={session.status} />
                        {conflicts.has(session.id) && (
                          <span className="pl-overlap-flag">
                            <TriangleAlert size={11} aria-hidden="true" /> Overlap
                          </span>
                        )}
                      </span>
                      <span className="pl-schedule-actions">
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Edit ${session.title}`}
                          onClick={() =>
                            openDialog({ kind: 'session-form', sessionId: session.id })
                          }
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Remove ${session.title}`}
                          onClick={() =>
                            openDialog({
                              kind: 'confirm-delete',
                              target: { kind: 'session', id: session.id },
                            })
                          }
                        >
                          <Trash2 size={13} />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="pl-open-time">Open time: {toHours(openMinutes)} h</p>
            </section>
          );
        })}
      </div>
    </>
  );
}
