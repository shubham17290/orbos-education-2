import { describe, expect, it } from 'vitest';
import {
  consistency,
  dailyActivity,
  overviewStats,
  subjectDistribution,
  summarize,
  upcomingAgenda,
  weeklyActivity,
} from '../lib/analytics';
import { calendarItems, itemsOn } from '../lib/calendar';
import { createPlannerSample } from '../data/sample-data';
import { weekDates } from '../lib/dates';
import { filterMilestones, isOverdue, milestoneTiming } from '../lib/milestones';
import type { AcademicEvent, Milestone, StudySession } from '../types';

let n = 0;
const session = (overrides: Partial<StudySession>): StudySession => ({
  id: `s${++n}`,
  title: 'Session',
  subjectId: 'math',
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
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const sessions = [
  session({ date: '2026-12-01', status: 'completed', actualMinutes: 50 }), // 60 planned
  session({
    date: '2026-12-02',
    startTime: '09:00',
    endTime: '11:00',
    status: 'completed',
    actualMinutes: 130,
    subjectId: 'os',
  }),
  session({ date: '2026-12-03', status: 'skipped' }),
  session({ date: '2026-12-04', startTime: '18:00', endTime: '19:30' }), // 90 planned, open
  session({ date: '2026-12-06', status: 'in-progress', subjectId: null }),
];

describe('study totals', () => {
  it('derives planned, completed, remaining and skipped time', () => {
    const totals = summarize(sessions);
    expect(totals).toMatchObject({
      sessions: 5,
      completedSessions: 2,
      skippedSessions: 1,
      openSessions: 2,
      plannedMinutes: 60 + 120 + 60 + 90 + 60,
      completedMinutes: 180,
      remainingMinutes: 150,
      skippedMinutes: 60,
      averageMinutes: 90,
    });
    expect(totals.completionRate).toBe(Math.round((180 / 390) * 100));
  });

  it('handles an empty list without dividing by zero', () => {
    expect(summarize([])).toMatchObject({
      averageMinutes: 0,
      completionRate: 0,
      plannedMinutes: 0,
    });
  });
});

describe('weekly calculations', () => {
  it('distributes hours across Monday–Sunday', () => {
    const days = dailyActivity(sessions, weekDates('2026-12-04'));
    expect(days.map((d) => d.date)).toEqual(weekDates('2026-12-04'));
    expect(days.map((d) => d.plannedMinutes)).toEqual([0, 60, 120, 60, 90, 0, 60]);
    expect(days.map((d) => d.completedMinutes)).toEqual([0, 50, 130, 0, 0, 0, 0]);
  });

  it('aggregates weeks ending with the current week', () => {
    const weeks = weeklyActivity(
      [...sessions, session({ date: '2026-11-25', status: 'completed', actualMinutes: 40 })],
      '2026-12-04',
      3,
    );
    expect(weeks.map((w) => w.weekStart)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30']);
    expect(weeks[1]!.completedMinutes).toBe(40);
    expect(weeks[2]!.completedMinutes).toBe(180);
  });

  it('shares completed time by subject', () => {
    const shares = subjectDistribution(sessions);
    expect(shares[0]).toMatchObject({ subjectId: 'os', completedMinutes: 130, percent: 72 });
    expect(shares.find((share) => share.subjectId === 'math')).toMatchObject({
      completedMinutes: 50,
      percent: 28,
    });
    expect(shares.find((share) => share.subjectId === null)).toMatchObject({ completedMinutes: 0 });
  });

  it('measures consistency and the current streak', () => {
    const result = consistency(
      [
        session({ date: '2026-12-02', status: 'completed', actualMinutes: 30 }),
        session({ date: '2026-12-03', status: 'completed', actualMinutes: 30 }),
        session({ date: '2026-11-20', status: 'completed', actualMinutes: 30 }),
        session({ date: '2026-12-04', status: 'planned' }),
      ],
      '2026-12-04',
      28,
    );
    expect(result.activeDays).toBe(3);
    expect(result.currentStreak).toBe(2); // today has nothing completed yet, so the streak runs to yesterday
    expect(result.days).toHaveLength(28);
  });
});

const event = (overrides: Partial<AcademicEvent>): AcademicEvent => ({
  id: `e${++n}`,
  title: 'Event',
  type: 'examination',
  startDate: '2026-12-10',
  endDate: null,
  allDay: false,
  startTime: '10:00',
  endTime: '12:00',
  description: '',
  courseId: null,
  subjectId: null,
  priority: 'medium',
  status: 'scheduled',
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

describe('calendar operations', () => {
  const project = event({
    type: 'project',
    startDate: '2026-12-03',
    endDate: '2026-12-05',
    allDay: true,
    startTime: null,
    endTime: null,
  });
  const exam = event({ startDate: '2026-12-04', startTime: '09:00' });
  const state = { sessions, events: [project, exam] };

  it('merges sessions and events for a date range', () => {
    const items = calendarItems(state, '2026-12-04', '2026-12-04');
    expect(items.map((item) => item.type).sort()).toEqual([
      'examination',
      'project',
      'study-session',
    ]);
  });

  it('shows multi-day events on every day they span', () => {
    const items = calendarItems(state, '2026-11-30', '2026-12-06');
    expect(itemsOn(items, '2026-12-03').some((item) => item.id === project.id)).toBe(true);
    expect(itemsOn(items, '2026-12-05').some((item) => item.id === project.id)).toBe(true);
    expect(itemsOn(items, '2026-12-06').some((item) => item.id === project.id)).toBe(false);
  });

  it('orders all-day items first, then by time', () => {
    const day = itemsOn(calendarItems(state, '2026-12-04', '2026-12-04'), '2026-12-04');
    expect(day.map((item) => item.type)).toEqual(['project', 'examination', 'study-session']);
  });

  it('filters by type', () => {
    const onlyExams = calendarItems(state, '2026-11-30', '2026-12-06', new Set(['examination']));
    expect(onlyExams.every((item) => item.type === 'examination')).toBe(true);
    expect(onlyExams).toHaveLength(1);
  });

  it('counts upcoming events and open milestones for the overview', () => {
    const milestone: Milestone = {
      id: 'm1',
      title: 'Milestone',
      description: '',
      courseId: null,
      subjectId: null,
      targetDate: '2026-12-08',
      priority: 'medium',
      status: 'in-progress',
      completedDate: null,
      createdAt: '',
      updatedAt: '',
    };
    const agenda = upcomingAgenda(
      {
        events: [project, exam, event({ status: 'cancelled' }), event({ startDate: '2027-01-30' })],
        milestones: [milestone],
      },
      '2026-12-04',
      '2026-12-18',
    );
    expect(agenda.map((entry) => entry.id)).toEqual([project.id, exam.id, 'm1']);
    const stats = overviewStats(
      { sessions, events: [exam], milestones: [milestone] },
      '2026-12-04',
    );
    expect(stats).toMatchObject({
      todayPlannedMinutes: 90,
      todayCompletedMinutes: 0,
      plannedSessions: 2,
      completedSessionsThisWeek: 2,
      skippedSessionsThisWeek: 1,
      upcomingEvents: 2,
    });
  });
});

describe('milestone status', () => {
  const base: Milestone = {
    id: 'm',
    title: 'Milestone',
    description: '',
    courseId: null,
    subjectId: null,
    targetDate: '2026-12-01',
    priority: 'medium',
    status: 'in-progress',
    completedDate: null,
    createdAt: '',
    updatedAt: '',
  };

  it('derives overdue from the target date and status', () => {
    expect(isOverdue(base, '2026-12-04')).toBe(true);
    expect(isOverdue({ ...base, status: 'completed' }, '2026-12-04')).toBe(false);
    expect(isOverdue({ ...base, targetDate: '2026-12-04' }, '2026-12-04')).toBe(false);
    expect(milestoneTiming(base, '2026-12-04')).toBe('Overdue by 3 days');
    expect(milestoneTiming({ ...base, targetDate: '2026-12-05' }, '2026-12-04')).toBe(
      'Due tomorrow',
    );
  });

  it('filters by status, upcoming and overdue', () => {
    const sample = createPlannerSample('2026-12-04').milestones;
    const today = '2026-12-04';
    expect(filterMilestones(sample, 'overdue', today).map((m) => m.id)).toEqual([
      'sample-milestone-cn-notes',
    ]);
    expect(filterMilestones(sample, 'completed', today).map((m) => m.id)).toEqual([
      'sample-milestone-maths',
    ]);
    expect(filterMilestones(sample, 'upcoming', today).map((m) => m.id)).toEqual([
      'sample-milestone-os',
      'sample-milestone-toc',
      'sample-milestone-dbms',
    ]);
    expect(filterMilestones(sample, 'all', today)).toHaveLength(sample.length);
  });
});
