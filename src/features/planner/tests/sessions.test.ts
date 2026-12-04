import { describe, expect, it } from 'vitest';
import { STUDY_WINDOW } from '../constants';
import {
  findOverlaps,
  formatElapsed,
  freeSlots,
  layoutLanes,
  overlapMap,
  plannedMinutes,
  studiedMinutes,
  timerElapsed,
} from '../lib/sessions';
import type { StudySession } from '../types';

let n = 0;
function session(overrides: Partial<StudySession> = {}): StudySession {
  n += 1;
  return {
    id: `s${n}`,
    title: `Session ${n}`,
    subjectId: null,
    courseId: null,
    topicId: null,
    date: '2026-12-04',
    startTime: '09:00',
    endTime: '10:00',
    priority: 'medium',
    description: '',
    status: 'planned',
    startedAt: null,
    completedAt: null,
    actualMinutes: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('session duration', () => {
  it('derives planned duration from start and end time', () => {
    expect(plannedMinutes(session({ startTime: '18:00', endTime: '19:30' }))).toBe(90);
    expect(plannedMinutes(session({ startTime: '19:00', endTime: '18:00' }))).toBe(0);
  });

  it('counts studied minutes only from the completion record', () => {
    expect(studiedMinutes(session({ status: 'completed', actualMinutes: 75 }))).toBe(75);
    expect(studiedMinutes(session({ status: 'planned' }))).toBe(0);
    expect(studiedMinutes(session({ status: 'skipped', actualMinutes: 30 }))).toBe(0);
  });
});

describe('overlap detection', () => {
  const a = session({ startTime: '09:00', endTime: '10:30' });
  const b = session({ startTime: '10:00', endTime: '11:00' });
  const touching = session({ startTime: '10:30', endTime: '11:30' });
  const otherDay = session({ date: '2026-12-05', startTime: '09:00', endTime: '10:30' });
  const skipped = session({ startTime: '09:15', endTime: '09:45', status: 'skipped' });

  it('finds overlapping sessions on the same day', () => {
    expect(findOverlaps(a, [a, b, touching, otherDay, skipped]).map((s) => s.id)).toEqual([b.id]);
  });

  it('treats back-to-back sessions as not overlapping', () => {
    expect(findOverlaps(touching, [a, touching])).toEqual([]);
  });

  it('ignores skipped sessions, which no longer occupy time', () => {
    expect(findOverlaps(skipped, [a, b])).toEqual([]);
  });

  it('builds a symmetric overlap map', () => {
    const map = overlapMap([a, b, touching, otherDay]);
    expect(map.get(a.id)).toEqual([b.id]);
    expect(map.get(b.id)).toEqual(expect.arrayContaining([a.id, touching.id]));
    expect(map.has(otherDay.id)).toBe(false);
  });

  it('lays overlapping items out side by side', () => {
    const lanes = layoutLanes([a, b, touching]);
    expect(lanes.get(a.id)).toEqual({ lane: 0, lanes: 2 });
    expect(lanes.get(b.id)).toEqual({ lane: 1, lanes: 2 });
    expect(lanes.get(touching.id)?.lane).toBe(0); // reuses the lane freed by `a`
    expect(layoutLanes([otherDay]).get(otherDay.id)).toEqual({ lane: 0, lanes: 1 });
  });
});

describe('unscheduled time', () => {
  it('reports free gaps inside the study window', () => {
    const slots = freeSlots(
      [
        session({ startTime: '09:00', endTime: '10:00' }),
        session({ startTime: '18:00', endTime: '20:00' }),
      ],
      STUDY_WINDOW,
    );
    expect(slots).toEqual([
      { start: 8 * 60, end: 9 * 60 },
      { start: 10 * 60, end: 18 * 60 },
      { start: 20 * 60, end: 22 * 60 },
    ]);
  });

  it('merges overlapping sessions and ignores skipped ones', () => {
    const slots = freeSlots(
      [
        session({ startTime: '08:00', endTime: '12:00' }),
        session({ startTime: '11:00', endTime: '13:00' }),
        session({ startTime: '14:00', endTime: '22:00', status: 'skipped' }),
      ],
      STUDY_WINDOW,
    );
    expect(slots).toEqual([{ start: 13 * 60, end: 22 * 60 }]);
  });
});

describe('session timer', () => {
  it('computes elapsed time from timestamps, including paused time', () => {
    expect(timerElapsed(null, 1000)).toBe(0);
    expect(timerElapsed({ runningSince: 10_000, accumulatedMs: 0 }, 70_000)).toBe(60_000);
    expect(timerElapsed({ runningSince: null, accumulatedMs: 90_000 }, 999_999)).toBe(90_000);
    expect(timerElapsed({ runningSince: 100_000, accumulatedMs: 30_000 }, 160_000)).toBe(90_000);
  });

  it('formats elapsed time', () => {
    expect(formatElapsed(65_000)).toBe('01:05');
    expect(formatElapsed(3_725_000)).toBe('1:02:05');
    expect(formatElapsed(-5)).toBe('00:00');
  });
});
