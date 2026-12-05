import type { CalendarSourceItem } from '@/types/calendar-source';
import { addDays, isWithin } from './dates';
import { sortSessions } from './sessions';
import type {
  AcademicEvent,
  CalendarItem,
  CalendarItemType,
  PlannerState,
  StudySession,
} from '../types';

export function sessionToItem(session: StudySession): CalendarItem {
  return {
    kind: 'session',
    id: session.id,
    type: 'study-session',
    title: session.title,
    startDate: session.date,
    endDate: session.date,
    allDay: false,
    startTime: session.startTime,
    endTime: session.endTime,
    status: session.status,
    priority: session.priority,
    courseId: session.courseId,
    subjectId: session.subjectId,
  };
}

export function eventToItem(event: AcademicEvent): CalendarItem {
  return {
    kind: 'event',
    id: event.id,
    type: event.type,
    title: event.title,
    startDate: event.startDate,
    endDate: event.endDate ?? event.startDate,
    allDay: event.allDay,
    startTime: event.allDay ? null : event.startTime,
    endTime: event.allDay ? null : event.endTime,
    status: event.status,
    priority: event.priority,
    courseId: event.courseId,
    subjectId: event.subjectId,
  };
}

/** All-day items first, then by start time, then title. */
export function compareItems(a: CalendarItem, b: CalendarItem): number {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return (
    (a.startTime ?? '').localeCompare(b.startTime ?? '') ||
    a.startDate.localeCompare(b.startDate) ||
    a.title.localeCompare(b.title)
  );
}

/**
 * Calendar items intersecting [from, to], optionally limited to some types.
 * Sessions come from the same records as the weekly schedule and session
 * lists — the calendar never keeps its own copy.
 */
export function calendarItems(
  state: Pick<PlannerState, 'sessions' | 'events'>,
  from: string,
  to: string,
  types?: ReadonlySet<CalendarItemType>,
): CalendarItem[] {
  const include = (type: CalendarItemType) => !types || types.has(type);
  const sessions = include('study-session')
    ? sortSessions(state.sessions.filter((session) => isWithin(session.date, from, to))).map(
        sessionToItem,
      )
    : [];
  const events = state.events
    .filter((event) => include(event.type))
    .map(eventToItem)
    .filter((item) => item.startDate <= to && item.endDate >= from);
  return [...sessions, ...events];
}

/** Items occurring on one date (multi-day events appear on every day they span). */
export function itemsOn(items: readonly CalendarItem[], date: string): CalendarItem[] {
  return items.filter((item) => isWithin(date, item.startDate, item.endDate)).sort(compareItems);
}

/** Group items by each date in [from, to]. */
export function groupByDate(
  items: readonly CalendarItem[],
  from: string,
  to: string,
): Map<string, CalendarItem[]> {
  const result = new Map<string, CalendarItem[]>();
  for (let date = from; date <= to; date = addDays(date, 1)) result.set(date, itemsOn(items, date));
  return result;
}

/** Read-only source projection; never inserts into PlannerState.events. */
export function sourceCalendarItems(
  sources: readonly CalendarSourceItem[],
  from: string,
  to: string,
): CalendarItem[] {
  return sources
    .filter((d) => d.date >= from && d.date <= to)
    .map((d) => ({
      kind: 'external',
      id: d.id,
      type: d.kind === 'project' ? 'project' : 'assignment-deadline',
      title: d.title,
      startDate: d.date,
      endDate: d.date,
      allDay: true,
      startTime: null,
      endTime: null,
      status: d.completed ? 'completed' : 'scheduled',
      priority: d.priority === 'critical' ? 'high' : d.priority,
      courseId: d.courseId,
      subjectId: null,
      sourceHref: d.href,
    }));
}
