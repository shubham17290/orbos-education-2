import { describe, expect, it } from 'vitest';
import { toEventInput, toMilestoneInput, toSessionInput, toSubjectInput } from '../lib/mappers';
import {
  eventFormSchema,
  milestoneFormSchema,
  sessionFormSchema,
  subjectFormSchema,
  type EventFormValues,
  type MilestoneFormValues,
  type SessionFormValues,
  type SubjectFormValues,
} from '../schemas';

const issuesFor = (result: {
  success: boolean;
  error?: { issues: Array<{ path: PropertyKey[]; message: string }> };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );

const validSession: SessionFormValues = {
  title: 'Paging numericals',
  subjectId: '',
  courseId: 'btech-cs',
  topicId: 'btech-cs-s5-t5',
  date: '2026-12-04',
  startTime: '18:00',
  endTime: '19:30',
  priority: 'medium',
  description: '',
  status: 'planned',
  actualMinutes: '',
};

describe('study session validation', () => {
  it('accepts a valid session and maps it to domain values', () => {
    const parsed = sessionFormSchema.safeParse(validSession);
    expect(parsed.success).toBe(true);
    const input = toSessionInput(parsed.data!);
    expect(input).toMatchObject({
      subjectId: null,
      courseId: 'btech-cs',
      topicId: 'btech-cs-s5-t5',
      actualMinutes: null,
    });
  });

  it('requires a title', () => {
    expect(issuesFor(sessionFormSchema.safeParse({ ...validSession, title: '  ' })).title).toMatch(
      /at least 2/,
    );
  });

  it('requires the end time to be after the start time', () => {
    const same = issuesFor(sessionFormSchema.safeParse({ ...validSession, endTime: '18:00' }));
    expect(same.endTime).toMatch(/after the start time/);
    const before = issuesFor(
      sessionFormSchema.safeParse({ ...validSession, startTime: '23:00', endTime: '01:00' }),
    );
    expect(before.endTime).toMatch(/cannot cross midnight/);
  });

  it('rejects invalid dates and times', () => {
    expect(
      issuesFor(sessionFormSchema.safeParse({ ...validSession, date: '2027-02-30' })).date,
    ).toBe('Enter a valid date.');
    expect(issuesFor(sessionFormSchema.safeParse({ ...validSession, date: '' })).date).toBe(
      'Study date is required.',
    );
    expect(
      issuesFor(sessionFormSchema.safeParse({ ...validSession, startTime: '25:00' })).startTime,
    ).toMatch(/valid time/);
  });

  it('requires a course before a topic', () => {
    expect(
      issuesFor(sessionFormSchema.safeParse({ ...validSession, courseId: '' })).topicId,
    ).toMatch(/course/);
  });

  it('requires a valid completion record for completed sessions', () => {
    const missing = issuesFor(
      sessionFormSchema.safeParse({ ...validSession, status: 'completed', actualMinutes: '' }),
    );
    expect(missing.actualMinutes).toMatch(/minutes studied/);
    const zero = issuesFor(
      sessionFormSchema.safeParse({ ...validSession, status: 'completed', actualMinutes: '0' }),
    );
    expect(zero.actualMinutes).toBeDefined();
    const ok = sessionFormSchema.safeParse({
      ...validSession,
      status: 'completed',
      actualMinutes: '85',
    });
    expect(ok.success).toBe(true);
    expect(toSessionInput(ok.data!).actualMinutes).toBe(85);
  });

  it('drops the completion record when the status is not completed', () => {
    const parsed = sessionFormSchema.safeParse({
      ...validSession,
      status: 'skipped',
      actualMinutes: '40',
    });
    expect(toSessionInput(parsed.data!).actualMinutes).toBeNull();
  });
});

const validEvent: EventFormValues = {
  title: 'DBMS mid-semester exam',
  type: 'examination',
  startDate: '2026-12-10',
  endDate: '',
  allDay: false,
  startTime: '10:00',
  endTime: '12:00',
  description: '',
  courseId: '',
  subjectId: '',
  priority: 'high',
  status: 'scheduled',
};

describe('academic event validation', () => {
  it('accepts a timed event', () => {
    expect(eventFormSchema.safeParse(validEvent).success).toBe(true);
  });

  it('requires a start time unless all day, and ignores times for all-day events', () => {
    expect(
      issuesFor(eventFormSchema.safeParse({ ...validEvent, startTime: '' })).startTime,
    ).toMatch(/required/);
    const allDay = eventFormSchema.safeParse({
      ...validEvent,
      allDay: true,
      startTime: '',
      endTime: '',
    });
    expect(allDay.success).toBe(true);
    expect(toEventInput(allDay.data!)).toMatchObject({
      allDay: true,
      startTime: null,
      endTime: null,
    });
  });

  it('rejects an end date before the start date and an end time before the start time', () => {
    expect(
      issuesFor(eventFormSchema.safeParse({ ...validEvent, endDate: '2026-12-09' })).endDate,
    ).toMatch(/before/);
    expect(
      issuesFor(eventFormSchema.safeParse({ ...validEvent, endTime: '09:00' })).endTime,
    ).toMatch(/after/);
  });

  it('allows an earlier end time on multi-day events and normalises a same-day end date', () => {
    expect(
      eventFormSchema.safeParse({ ...validEvent, endDate: '2026-12-12', endTime: '09:00' }).success,
    ).toBe(true);
    const parsed = eventFormSchema.safeParse({ ...validEvent, endDate: '2026-12-10' });
    expect(toEventInput(parsed.data!).endDate).toBeNull();
  });
});

const validSubject: SubjectFormValues = {
  name: 'Compiler Design',
  description: '',
  category: 'computer-science',
  courseId: '',
  sectionId: '',
  priority: 'medium',
  targetDate: '',
  manualTotalTopics: '6',
  manualCompletedTopics: '2',
};

describe('subject validation', () => {
  it('accepts manual topic counts for unlinked subjects', () => {
    const parsed = subjectFormSchema.safeParse(validSubject);
    expect(parsed.success).toBe(true);
    expect(toSubjectInput(parsed.data!)).toMatchObject({
      courseId: null,
      manualTotalTopics: 6,
      manualCompletedTopics: 2,
    });
  });

  it('rejects completed topics above the total', () => {
    expect(
      issuesFor(subjectFormSchema.safeParse({ ...validSubject, manualCompletedTopics: '7' }))
        .manualCompletedTopics,
    ).toMatch(/cannot exceed/);
  });

  it('ignores manual counts when the subject is linked to a course', () => {
    const parsed = subjectFormSchema.safeParse({
      ...validSubject,
      courseId: 'gate-cs',
      sectionId: 'gate-cs-s7',
      manualCompletedTopics: '99',
    });
    expect(parsed.success).toBe(true);
    expect(toSubjectInput(parsed.data!)).toMatchObject({
      courseId: 'gate-cs',
      sectionId: 'gate-cs-s7',
      manualTotalTopics: null,
      manualCompletedTopics: null,
    });
  });

  it('requires a course before a section', () => {
    expect(
      issuesFor(subjectFormSchema.safeParse({ ...validSubject, sectionId: 'gate-cs-s7' }))
        .sectionId,
    ).toMatch(/course/);
  });
});

const validMilestone: MilestoneFormValues = {
  title: 'Finish OS unit',
  description: '',
  courseId: 'btech-cs',
  subjectId: '',
  targetDate: '2026-12-20',
  priority: 'high',
  status: 'in-progress',
  completedDate: '',
};

describe('milestone validation', () => {
  it('requires a valid target date', () => {
    expect(
      issuesFor(milestoneFormSchema.safeParse({ ...validMilestone, targetDate: '' })).targetDate,
    ).toMatch(/required/);
  });

  it('requires a completion date for completed milestones and clears it otherwise', () => {
    expect(
      issuesFor(milestoneFormSchema.safeParse({ ...validMilestone, status: 'completed' }))
        .completedDate,
    ).toMatch(/completion date/);
    const done = milestoneFormSchema.safeParse({
      ...validMilestone,
      status: 'completed',
      completedDate: '2026-12-18',
    });
    expect(toMilestoneInput(done.data!).completedDate).toBe('2026-12-18');
    const open = milestoneFormSchema.safeParse({ ...validMilestone, completedDate: '2026-12-18' });
    expect(toMilestoneInput(open.data!).completedDate).toBeNull();
  });
});
