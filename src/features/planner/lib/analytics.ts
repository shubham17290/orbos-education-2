import type { Id } from '@/types';
import { UPCOMING_DAYS } from '../constants';
import { addDays, isWithin, startOfWeek, weekDates } from './dates';
import { plannedMinutes, studiedMinutes } from './sessions';
import type { Milestone, PlannerState, StudySession } from '../types';

/**
 * Study analytics — every number is derived from planner state on render.
 *
 * Definitions:
 * - planned minutes   = Σ (end − start) of every session in range, whatever its status
 * - completed minutes = Σ actualMinutes of completed sessions (the completion record)
 * - remaining minutes = Σ planned minutes of sessions still planned or in progress
 * - skipped minutes   = Σ planned minutes of skipped sessions
 */
export interface StudyTotals {
  sessions: number;
  completedSessions: number;
  skippedSessions: number;
  openSessions: number;
  plannedMinutes: number;
  completedMinutes: number;
  remainingMinutes: number;
  skippedMinutes: number;
  /** completed minutes ÷ completed sessions (0 when none). */
  averageMinutes: number;
  /** completed minutes ÷ planned minutes × 100, capped at 100 (0 when nothing planned). */
  completionRate: number;
}

export function summarize(sessions: readonly StudySession[]): StudyTotals {
  let planned = 0;
  let completed = 0;
  let remaining = 0;
  let skipped = 0;
  let completedCount = 0;
  let skippedCount = 0;
  for (const session of sessions) {
    const minutes = plannedMinutes(session);
    planned += minutes;
    if (session.status === 'completed') {
      completed += studiedMinutes(session);
      completedCount += 1;
    } else if (session.status === 'skipped') {
      skipped += minutes;
      skippedCount += 1;
    } else {
      remaining += minutes;
    }
  }
  return {
    sessions: sessions.length,
    completedSessions: completedCount,
    skippedSessions: skippedCount,
    openSessions: sessions.length - completedCount - skippedCount,
    plannedMinutes: planned,
    completedMinutes: completed,
    remainingMinutes: remaining,
    skippedMinutes: skipped,
    averageMinutes: completedCount === 0 ? 0 : Math.round(completed / completedCount),
    completionRate: planned === 0 ? 0 : Math.min(100, Math.round((completed / planned) * 100)),
  };
}

export const sessionsBetween = (sessions: readonly StudySession[], from: string, to: string) =>
  sessions.filter((session) => isWithin(session.date, from, to));

export interface DayActivity {
  date: string;
  plannedMinutes: number;
  completedMinutes: number;
  sessions: number;
}

export function dailyActivity(
  sessions: readonly StudySession[],
  dates: readonly string[],
): DayActivity[] {
  return dates.map((date) => {
    const totals = summarize(sessions.filter((session) => session.date === date));
    return {
      date,
      plannedMinutes: totals.plannedMinutes,
      completedMinutes: totals.completedMinutes,
      sessions: totals.sessions,
    };
  });
}

/** Last `days` days ending today (oldest first). */
export function recentDates(today: string, days: number): string[] {
  return Array.from({ length: days }, (_, index) => addDays(today, index - days + 1));
}

export interface WeekActivity {
  weekStart: string;
  plannedMinutes: number;
  completedMinutes: number;
}

/** The last `weeks` Monday-based weeks ending with the current week (oldest first). */
export function weeklyActivity(
  sessions: readonly StudySession[],
  today: string,
  weeks: number,
): WeekActivity[] {
  const current = startOfWeek(today);
  return Array.from({ length: weeks }, (_, index) => {
    const weekStart = addDays(current, (index - weeks + 1) * 7);
    const totals = summarize(sessionsBetween(sessions, weekStart, addDays(weekStart, 6)));
    return {
      weekStart,
      plannedMinutes: totals.plannedMinutes,
      completedMinutes: totals.completedMinutes,
    };
  });
}

export interface SubjectShare {
  subjectId: Id | null;
  completedMinutes: number;
  plannedMinutes: number;
  /** Share of all completed minutes in range (0–100). */
  percent: number;
}

/** Completed study time per subject (sessions without a subject are grouped as `null`). */
export function subjectDistribution(sessions: readonly StudySession[]): SubjectShare[] {
  const groups = new Map<Id | null, { completed: number; planned: number }>();
  for (const session of sessions) {
    const entry = groups.get(session.subjectId) ?? { completed: 0, planned: 0 };
    entry.completed += studiedMinutes(session);
    entry.planned += plannedMinutes(session);
    groups.set(session.subjectId, entry);
  }
  const totalCompleted = [...groups.values()].reduce((sum, entry) => sum + entry.completed, 0);
  return [...groups.entries()]
    .map(([subjectId, entry]) => ({
      subjectId,
      completedMinutes: entry.completed,
      plannedMinutes: entry.planned,
      percent: totalCompleted === 0 ? 0 : Math.round((entry.completed / totalCompleted) * 100),
    }))
    .sort((a, b) => b.completedMinutes - a.completedMinutes || b.plannedMinutes - a.plannedMinutes);
}

export interface Consistency {
  /** Distinct days in the window with at least one completed session. */
  activeDays: number;
  windowDays: number;
  /** Consecutive days with completed study ending today (or yesterday if today has none yet). */
  currentStreak: number;
  /** For the heat strip: date → completed minutes. */
  days: Array<{ date: string; completedMinutes: number }>;
}

export function consistency(
  sessions: readonly StudySession[],
  today: string,
  windowDays = 28,
): Consistency {
  const completedByDate = new Map<string, number>();
  for (const session of sessions) {
    if (session.status !== 'completed') continue;
    completedByDate.set(
      session.date,
      (completedByDate.get(session.date) ?? 0) + studiedMinutes(session),
    );
  }
  const days = recentDates(today, windowDays).map((date) => ({
    date,
    completedMinutes: completedByDate.get(date) ?? 0,
  }));
  let streak = 0;
  let cursor = completedByDate.has(today) ? today : addDays(today, -1);
  while (completedByDate.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return {
    activeDays: days.filter((day) => day.completedMinutes > 0).length,
    windowDays,
    currentStreak: streak,
    days,
  };
}

export interface OverviewStats {
  todayCompletedMinutes: number;
  todayPlannedMinutes: number;
  /** Planned or in-progress sessions from today to the end of this week. */
  plannedSessions: number;
  completedSessionsThisWeek: number;
  skippedSessionsThisWeek: number;
  /** Scheduled academic events + open milestones in the next UPCOMING_DAYS days. */
  upcomingEvents: number;
}

export function overviewStats(
  state: Pick<PlannerState, 'sessions' | 'events' | 'milestones'>,
  today: string,
): OverviewStats {
  const week = weekDates(today);
  const weekEnd = week[6]!;
  const todays = summarize(state.sessions.filter((session) => session.date === today));
  const thisWeek = sessionsBetween(state.sessions, week[0]!, weekEnd);
  const horizon = addDays(today, UPCOMING_DAYS);
  return {
    todayCompletedMinutes: todays.completedMinutes,
    todayPlannedMinutes: todays.plannedMinutes,
    plannedSessions: thisWeek.filter(
      (session) =>
        session.date >= today && (session.status === 'planned' || session.status === 'in-progress'),
    ).length,
    completedSessionsThisWeek: thisWeek.filter((session) => session.status === 'completed').length,
    skippedSessionsThisWeek: thisWeek.filter((session) => session.status === 'skipped').length,
    upcomingEvents: upcomingAgenda(state, today, horizon).length,
  };
}

export type AgendaEntry =
  | { kind: 'event'; id: Id; date: string; event: PlannerState['events'][number] }
  | { kind: 'milestone'; id: Id; date: string; milestone: Milestone };

/** Scheduled events (incl. ongoing multi-day ones) and open milestones due in [today, horizon]. */
export function upcomingAgenda(
  state: Pick<PlannerState, 'events' | 'milestones'>,
  today: string,
  horizon: string,
): AgendaEntry[] {
  const events: AgendaEntry[] = state.events
    .filter(
      (event) =>
        event.status === 'scheduled' &&
        (event.endDate ?? event.startDate) >= today &&
        event.startDate <= horizon,
    )
    .map((event) => ({ kind: 'event', id: event.id, date: event.startDate, event }));
  const milestones: AgendaEntry[] = state.milestones
    .filter(
      (milestone) =>
        milestone.status !== 'completed' &&
        milestone.targetDate >= today &&
        milestone.targetDate <= horizon,
    )
    .map((milestone) => ({
      kind: 'milestone',
      id: milestone.id,
      date: milestone.targetDate,
      milestone,
    }));
  return [...events, ...milestones].sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
}
