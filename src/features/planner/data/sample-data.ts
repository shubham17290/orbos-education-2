import { addDays, startOfWeek } from '../lib/dates';
import type { AcademicEvent, Milestone, PlannerState, StudySession, Subject } from '../types';

/**
 * ILLUSTRATIVE SAMPLE DATA — not real user records.
 *
 * Seeds the in-memory planner for the current browser session. Dates are
 * generated relative to the viewer's local "today" so the overview, calendar
 * and weekly schedule are populated whenever the app is opened.
 *
 * Every course, section and topic id below belongs to the Phase 02 course
 * sample (`@/features/courses` → createSampleState). Nothing is copied: the
 * planner only stores the ids and reads titles/completion from the course
 * store. A unit test fails if any of these references stop resolving.
 *
 * All sample ids start with `sample-`, which is how the UI decides whether to
 * show the "illustrative data" label.
 */

export const SAMPLE_ID_PREFIX = 'sample-';

const CREATED = '2026-11-01T09:00:00.000Z';

const subjectSeeds: Array<Omit<Subject, 'createdAt' | 'updatedAt'>> = [
  {
    id: 'sample-subject-maths',
    name: 'Engineering Mathematics',
    description: 'Discrete mathematics, linear algebra and probability for GATE.',
    category: 'mathematics',
    courseId: 'gate-cs',
    sectionId: 'gate-cs-s1',
    priority: 'medium',
    targetDate: '2026-12-31',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
  {
    id: 'sample-subject-os',
    name: 'Operating Systems',
    description: 'Processes, scheduling, synchronization and memory management.',
    category: 'computer-science',
    courseId: 'btech-cs',
    sectionId: 'btech-cs-s5',
    priority: 'high',
    targetDate: '2026-12-20',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
  {
    id: 'sample-subject-dbms',
    name: 'Database Management Systems',
    description: 'ER modelling, SQL, normalization and transactions.',
    category: 'computer-science',
    courseId: 'btech-cs',
    sectionId: 'btech-cs-s6',
    priority: 'high',
    targetDate: '2027-01-15',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
  {
    id: 'sample-subject-cn',
    name: 'Computer Networks',
    description: 'Layering, addressing, routing and transport protocols.',
    category: 'computer-science',
    courseId: 'gate-cs',
    sectionId: 'gate-cs-s4',
    priority: 'medium',
    targetDate: '2027-01-10',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
  {
    id: 'sample-subject-dsa',
    name: 'Data Structures & Algorithms',
    description: 'Algorithm design techniques and graph algorithms.',
    category: 'computer-science',
    courseId: 'gate-cs',
    sectionId: 'gate-cs-s5',
    priority: 'medium',
    targetDate: '2027-01-25',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
  {
    id: 'sample-subject-toc',
    name: 'Theory of Computation',
    description: 'Automata, grammars, Turing machines and decidability.',
    category: 'computer-science',
    courseId: 'gate-cs',
    sectionId: 'gate-cs-s6',
    priority: 'low',
    targetDate: '2027-02-05',
    manualTotalTopics: null,
    manualCompletedTopics: null,
  },
];

interface SessionSeed {
  /** Day offset from today. */
  day: number;
  start: string;
  end: string;
  title: string;
  subject: string;
  course: string;
  topic?: string;
  status: StudySession['status'];
  /** Completed sessions: minutes studied (defaults to the planned duration). */
  actual?: number;
  priority?: StudySession['priority'];
  description?: string;
}

const S = {
  maths: ['sample-subject-maths', 'gate-cs'],
  os: ['sample-subject-os', 'btech-cs'],
  dbms: ['sample-subject-dbms', 'btech-cs'],
  cn: ['sample-subject-cn', 'gate-cs'],
  dsa: ['sample-subject-dsa', 'gate-cs'],
  toc: ['sample-subject-toc', 'gate-cs'],
} as const;

const seed = (
  day: number,
  start: string,
  end: string,
  title: string,
  subject: keyof typeof S,
  status: StudySession['status'],
  extra: Partial<SessionSeed> = {},
): SessionSeed => ({
  day,
  start,
  end,
  title,
  subject: S[subject][0],
  course: S[subject][1],
  status,
  ...extra,
});

/** Recent history (past days) — mostly completed, a few skipped. */
const historySeeds: SessionSeed[] = [
  seed(-20, '18:00', '19:30', 'Logic & set theory practice', 'maths', 'completed', {
    topic: 'gate-cs-s1-t1',
  }),
  seed(-19, '07:00', '08:00', 'Processes & threads notes', 'os', 'completed', {
    topic: 'btech-cs-s5-t1',
  }),
  seed(-18, '18:30', '20:00', 'Combinatorics problem set', 'maths', 'completed', {
    topic: 'gate-cs-s1-t3',
    actual: 80,
  }),
  seed(-16, '19:00', '20:00', 'Layering concepts reading', 'cn', 'completed', {
    topic: 'gate-cs-s4-t1',
  }),
  seed(-15, '07:00', '08:30', 'CPU scheduling algorithms', 'os', 'completed', {
    topic: 'btech-cs-s5-t2',
  }),
  seed(-14, '18:00', '19:00', 'Graph theory exercises', 'maths', 'skipped', {
    topic: 'gate-cs-s1-t4',
  }),
  seed(-13, '18:00', '19:30', 'Graph theory exercises', 'maths', 'completed', {
    topic: 'gate-cs-s1-t4',
    actual: 95,
  }),
  seed(-12, '19:00', '20:30', 'Flow & error control', 'cn', 'completed', {
    topic: 'gate-cs-s4-t2',
  }),
  seed(-11, '07:00', '08:00', 'Semaphores & monitors', 'os', 'completed', {
    topic: 'btech-cs-s5-t3',
    actual: 55,
  }),
  seed(-9, '18:00', '19:30', 'Linear algebra revision', 'maths', 'completed', {
    topic: 'gate-cs-s1-t5',
  }),
  seed(-8, '10:00', '12:00', 'Deadlock problems', 'os', 'completed', {
    topic: 'btech-cs-s5-t4',
    actual: 110,
  }),
  seed(-7, '17:00', '18:00', 'Probability basics', 'maths', 'completed', {
    topic: 'gate-cs-s1-t6',
  }),
  seed(-6, '19:00', '20:30', 'IPv4 & subnetting drills', 'cn', 'completed', {
    topic: 'gate-cs-s4-t3',
  }),
  seed(-5, '07:00', '08:00', 'ER modelling warm-up', 'dbms', 'skipped', {
    topic: 'btech-cs-s6-t1',
  }),
  seed(-4, '18:00', '19:30', 'Paging walkthrough', 'os', 'completed', {
    topic: 'btech-cs-s5-t5',
    actual: 85,
  }),
  seed(-3, '18:30', '19:30', 'Finite automata intro', 'toc', 'completed', {
    topic: 'gate-cs-s6-t1',
  }),
  seed(-2, '07:00', '08:30', 'Sorting algorithm review', 'dsa', 'completed', {
    topic: 'gate-cs-s5-t1',
  }),
  seed(-2, '19:00', '20:00', 'Routing algorithms', 'cn', 'completed', {
    topic: 'gate-cs-s4-t4',
    actual: 50,
  }),
  seed(-1, '18:00', '19:00', 'Normalization basics', 'dbms', 'skipped', {
    topic: 'btech-cs-s6-t4',
  }),
  seed(-1, '19:30', '21:00', 'Paging numericals', 'os', 'completed', { topic: 'btech-cs-s5-t5' }),
];

/** Today and the days ahead. */
const plannedSeeds: SessionSeed[] = [
  seed(0, '07:00', '08:30', 'Virtual memory concepts', 'os', 'completed', {
    topic: 'btech-cs-s5-t6',
    priority: 'high',
    description: 'Demand paging, page replacement (FIFO, LRU, Optimal) and thrashing.',
  }),
  seed(0, '16:00', '17:30', 'SQL joins practice', 'dbms', 'planned', {
    topic: 'btech-cs-s6-t3',
    priority: 'high',
    description: 'Inner, outer and self joins on the university schema.',
  }),
  seed(0, '19:00', '20:00', 'TCP congestion control', 'cn', 'planned', {
    topic: 'gate-cs-s4-t5',
    description: 'Slow start, congestion avoidance and fast recovery.',
  }),
  seed(1, '07:00', '08:00', 'Hashing problems', 'dsa', 'planned', { topic: 'gate-cs-s5-t2' }),
  seed(1, '18:00', '19:30', 'Relational algebra', 'dbms', 'planned', { topic: 'btech-cs-s6-t2' }),
  seed(2, '18:00', '19:30', 'File systems', 'os', 'planned', {
    topic: 'btech-cs-s5-t7',
    priority: 'high',
  }),
  // Intentional overlap, so the conflict indicator is visible in the sample.
  seed(2, '19:00', '20:00', 'Context-free grammars', 'toc', 'planned', { topic: 'gate-cs-s6-t2' }),
  seed(3, '07:00', '08:30', 'Greedy algorithms', 'dsa', 'planned', { topic: 'gate-cs-s5-t4' }),
  seed(4, '10:00', '12:00', 'DBMS weekly revision', 'dbms', 'planned', { priority: 'high' }),
  seed(4, '15:00', '16:00', 'DNS, HTTP & email', 'cn', 'planned', { topic: 'gate-cs-s4-t6' }),
  seed(5, '18:00', '19:00', 'Turing machines', 'toc', 'planned', { topic: 'gate-cs-s6-t3' }),
  seed(6, '09:00', '11:00', 'OS mock test review', 'os', 'planned', { priority: 'high' }),
  seed(8, '18:00', '19:30', 'Transactions & concurrency', 'dbms', 'planned', {
    topic: 'btech-cs-s6-t5',
  }),
  seed(9, '07:00', '08:30', 'Dynamic programming', 'dsa', 'planned', { topic: 'gate-cs-s5-t5' }),
];

function toSession(entry: SessionSeed, index: number, today: string): StudySession {
  const date = addDays(today, entry.day);
  const [sh, sm] = entry.start.split(':').map(Number) as [number, number];
  const [eh, em] = entry.end.split(':').map(Number) as [number, number];
  const planned = eh * 60 + em - (sh * 60 + sm);
  const completed = entry.status === 'completed';
  return {
    id: `sample-session-${index + 1}`,
    title: entry.title,
    subjectId: entry.subject,
    courseId: entry.course,
    topicId: entry.topic ?? null,
    date,
    startTime: entry.start,
    endTime: entry.end,
    priority: entry.priority ?? 'medium',
    description: entry.description ?? '',
    status: entry.status,
    startedAt: completed ? `${date}T${entry.start}:00` : null,
    completedAt: completed ? `${date}T${entry.end}:00` : null,
    actualMinutes: completed ? (entry.actual ?? planned) : null,
    createdAt: CREATED,
    updatedAt: CREATED,
  };
}

function buildEvents(today: string): AcademicEvent[] {
  const event = (
    id: string,
    values: Omit<AcademicEvent, 'id' | 'createdAt' | 'updatedAt'>,
  ): AcademicEvent => ({
    id: `sample-event-${id}`,
    ...values,
    createdAt: CREATED,
    updatedAt: CREATED,
  });
  return [
    event('os-assignment', {
      title: 'OS scheduling assignment due',
      type: 'assignment-deadline',
      startDate: addDays(today, 3),
      endDate: null,
      allDay: false,
      startTime: '23:00',
      endTime: null,
      description: 'Submit the CPU scheduling simulation and report.',
      courseId: 'btech-cs',
      subjectId: 'sample-subject-os',
      priority: 'high',
      status: 'scheduled',
    }),
    event('cn-revision', {
      title: 'Computer Networks revision block',
      type: 'revision',
      startDate: addDays(today, 5),
      endDate: null,
      allDay: false,
      startTime: '14:00',
      endTime: '17:00',
      description: 'Revise layers 2–4 using the formula sheet.',
      courseId: 'gate-cs',
      subjectId: 'sample-subject-cn',
      priority: 'medium',
      status: 'scheduled',
    }),
    event('dbms-project', {
      title: 'DBMS mini project sprint',
      type: 'project',
      startDate: addDays(today, 7),
      endDate: addDays(today, 9),
      allDay: true,
      startTime: null,
      endTime: null,
      description: 'Library management schema, queries and report.',
      courseId: 'btech-cs',
      subjectId: 'sample-subject-dbms',
      priority: 'medium',
      status: 'scheduled',
    }),
    event('gate-mock', {
      title: 'GATE CS full-length mock test',
      type: 'examination',
      startDate: addDays(today, 10),
      endDate: null,
      allDay: false,
      startTime: '09:30',
      endTime: '12:30',
      description: '65 questions, 3 hours. Treat it as the real exam.',
      courseId: 'gate-cs',
      subjectId: null,
      priority: 'high',
      status: 'scheduled',
    }),
    event('study-group', {
      title: 'Peer study group',
      type: 'general',
      startDate: addDays(startOfWeek(today), 5),
      endDate: null,
      allDay: false,
      startTime: '11:00',
      endTime: '12:00',
      description: 'Weekly doubt-clearing discussion.',
      courseId: null,
      subjectId: null,
      priority: 'low',
      status: 'scheduled',
    }),
    event('maths-quiz', {
      title: 'Engineering Mathematics quiz',
      type: 'examination',
      startDate: addDays(today, -6),
      endDate: null,
      allDay: false,
      startTime: '10:00',
      endTime: '11:00',
      description: 'Discrete mathematics and probability.',
      courseId: 'gate-cs',
      subjectId: 'sample-subject-maths',
      priority: 'medium',
      status: 'completed',
    }),
  ];
}

function buildMilestones(today: string): Milestone[] {
  const milestone = (
    id: string,
    values: Omit<Milestone, 'id' | 'createdAt' | 'updatedAt'>,
  ): Milestone => ({
    id: `sample-milestone-${id}`,
    ...values,
    createdAt: CREATED,
    updatedAt: CREATED,
  });
  return [
    milestone('maths', {
      title: 'Finish Engineering Mathematics syllabus',
      description: 'All six GATE engineering mathematics topics completed.',
      courseId: 'gate-cs',
      subjectId: 'sample-subject-maths',
      targetDate: addDays(today, -5),
      priority: 'medium',
      status: 'completed',
      completedDate: addDays(today, -7),
    }),
    milestone('os', {
      title: 'Complete Operating Systems unit',
      description: 'Remaining: virtual memory and file systems.',
      courseId: 'btech-cs',
      subjectId: 'sample-subject-os',
      targetDate: addDays(today, 6),
      priority: 'high',
      status: 'in-progress',
      completedDate: null,
    }),
    milestone('cn-notes', {
      title: 'Computer Networks short notes',
      description: 'One-page summaries for each layer.',
      courseId: 'gate-cs',
      subjectId: 'sample-subject-cn',
      targetDate: addDays(today, -2),
      priority: 'medium',
      status: 'in-progress',
      completedDate: null,
    }),
    milestone('dbms', {
      title: 'DBMS first pass',
      description: 'Cover ER model through transactions once.',
      courseId: 'btech-cs',
      subjectId: 'sample-subject-dbms',
      targetDate: addDays(today, 20),
      priority: 'high',
      status: 'not-started',
      completedDate: null,
    }),
    milestone('toc', {
      title: 'Theory of Computation basics',
      description: 'Regular and context-free languages.',
      courseId: 'gate-cs',
      subjectId: 'sample-subject-toc',
      targetDate: addDays(today, 12),
      priority: 'low',
      status: 'delayed',
      completedDate: null,
    }),
  ];
}

/** Fresh illustrative planner state relative to `today` (YYYY-MM-DD, local). */
export function createPlannerSample(today: string): PlannerState {
  const sessions = [...historySeeds, ...plannedSeeds].map((entry, index) =>
    toSession(entry, index, today),
  );
  return {
    sessions,
    events: buildEvents(today),
    subjects: subjectSeeds.map((subject) => ({
      ...subject,
      createdAt: CREATED,
      updatedAt: CREATED,
    })),
    milestones: buildMilestones(today),
    timer: null,
  };
}

export function emptyPlannerState(): PlannerState {
  return { sessions: [], events: [], subjects: [], milestones: [], timer: null };
}
