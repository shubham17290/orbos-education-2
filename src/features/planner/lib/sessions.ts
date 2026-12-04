import type { Id } from '@/types';
import { minutesBetween, timeToMinutes } from './dates';
import type { StudySession } from '../types';

/** Planned duration in minutes, derived from start and end time (never stored). */
export function plannedMinutes(session: Pick<StudySession, 'startTime' | 'endTime'>): number {
  return Math.max(0, minutesBetween(session.startTime, session.endTime));
}

/** Minutes actually studied: the completion record for completed sessions, else 0. */
export function studiedMinutes(session: Pick<StudySession, 'status' | 'actualMinutes'>): number {
  return session.status === 'completed' ? (session.actualMinutes ?? 0) : 0;
}

export function sortSessions<T extends Pick<StudySession, 'date' | 'startTime' | 'endTime' | 'id'>>(
  sessions: readonly T[],
): T[] {
  return [...sessions].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) ||
      a.endTime.localeCompare(b.endTime) ||
      a.id.localeCompare(b.id),
  );
}

export function sessionsOn(sessions: readonly StudySession[], date: string): StudySession[] {
  return sortSessions(sessions.filter((session) => session.date === date));
}

type Slot = Pick<StudySession, 'id' | 'date' | 'startTime' | 'endTime' | 'status'>;

/** Two time ranges overlap when each starts before the other ends (touching is fine). */
export function rangesOverlap(a: Slot, b: Slot): boolean {
  return (
    a.date === b.date &&
    timeToMinutes(a.startTime) < timeToMinutes(b.endTime) &&
    timeToMinutes(b.startTime) < timeToMinutes(a.endTime)
  );
}

/** Skipped sessions no longer occupy time, so they never conflict. */
const occupiesTime = (session: Slot) => session.status !== 'skipped';

/**
 * Sessions that overlap `candidate` (excluding itself). Used by the form to
 * warn before saving; overlaps are allowed, only communicated.
 */
export function findOverlaps<T extends Slot>(candidate: Slot, sessions: readonly T[]): T[] {
  if (!occupiesTime(candidate)) return [];
  return sessions.filter(
    (session) =>
      session.id !== candidate.id && occupiesTime(session) && rangesOverlap(candidate, session),
  );
}

/** Map of session id → ids of the sessions it overlaps. */
export function overlapMap(sessions: readonly StudySession[]): Map<Id, Id[]> {
  const result = new Map<Id, Id[]>();
  const byDate = new Map<string, StudySession[]>();
  for (const session of sessions) {
    if (!occupiesTime(session)) continue;
    byDate.set(session.date, [...(byDate.get(session.date) ?? []), session]);
  }
  for (const daySessions of byDate.values()) {
    for (let i = 0; i < daySessions.length; i += 1) {
      for (let j = i + 1; j < daySessions.length; j += 1) {
        const a = daySessions[i]!;
        const b = daySessions[j]!;
        if (!rangesOverlap(a, b)) continue;
        result.set(a.id, [...(result.get(a.id) ?? []), b.id]);
        result.set(b.id, [...(result.get(b.id) ?? []), a.id]);
      }
    }
  }
  return result;
}

/**
 * Assign side-by-side lanes to overlapping timed items of ONE day so a time
 * grid can draw them without covering each other. Items that touch
 * (one ends when the next starts) share a lane.
 */
export function layoutLanes(
  items: ReadonlyArray<{ id: Id; startTime: string; endTime: string }>,
): Map<Id, { lane: number; lanes: number }> {
  const sorted = [...items].sort(
    (a, b) =>
      a.startTime.localeCompare(b.startTime) ||
      a.endTime.localeCompare(b.endTime) ||
      a.id.localeCompare(b.id),
  );
  const result = new Map<Id, { lane: number; lanes: number }>();
  let cluster: Id[] = [];
  let clusterEnd = -1;
  let laneEnds: number[] = [];
  const assigned = new Map<Id, number>();

  const flush = () => {
    const lanes = laneEnds.length || 1;
    for (const id of cluster) result.set(id, { lane: assigned.get(id) ?? 0, lanes });
    cluster = [];
    laneEnds = [];
  };

  for (const item of sorted) {
    const start = timeToMinutes(item.startTime);
    const end = Math.max(start + 1, timeToMinutes(item.endTime));
    if (cluster.length > 0 && start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    assigned.set(item.id, lane);
    cluster.push(item.id);
    clusterEnd = Math.max(clusterEnd, end);
  }
  if (cluster.length > 0) flush();
  return result;
}

/**
 * Free gaps (≥ `minimum` minutes) inside a daily window, after removing the
 * time occupied by non-skipped sessions.
 */
export function freeSlots(
  sessions: readonly StudySession[],
  window: { start: number; end: number },
  minimum = 30,
): Array<{ start: number; end: number }> {
  const busy = sortSessions(sessions.filter(occupiesTime))
    .map((session) => ({
      start: Math.max(window.start, timeToMinutes(session.startTime)),
      end: Math.min(window.end, timeToMinutes(session.endTime)),
    }))
    .filter((range) => range.end > range.start);
  const slots: Array<{ start: number; end: number }> = [];
  let cursor = window.start;
  for (const range of busy) {
    if (range.start - cursor >= minimum) slots.push({ start: cursor, end: range.start });
    cursor = Math.max(cursor, range.end);
  }
  if (window.end - cursor >= minimum) slots.push({ start: cursor, end: window.end });
  return slots;
}

/** Elapsed stopwatch time in ms. */
export function timerElapsed(
  timer: { runningSince: number | null; accumulatedMs: number } | null,
  nowMs: number,
): number {
  if (!timer) return 0;
  return (
    timer.accumulatedMs +
    (timer.runningSince === null ? 0 : Math.max(0, nowMs - timer.runningSince))
  );
}

/** `3725000` → `1:02:05`; under an hour → `02:05`. */
export function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mmss = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return hours > 0 ? `${hours}:${mmss}` : mmss;
}
