import { createSampleState } from '@/features/courses';
import type { Examination, ExamsState, SyllabusNode } from '../types';

export const sampleExamIds = ['gate-cs-2027', 'gate-da-2027', 'semester-5', 'cloud-certification'];
const stamp = '2026-12-01T09:00:00.000Z';
const base = { createdAt: stamp, updatedAt: stamp, origin: 'sample' as const };
export function createExamSampleState(): ExamsState {
  const courses = createSampleState();
  const examinations: Examination[] = [
    {
      id: 'gate-cs-2027',
      ...base,
      name: 'GATE CS 2027',
      category: 'competitive',
      organization: 'Illustrative examination organizer',
      description:
        'A sample computer science preparation workspace. Dates are illustrative targets, not an official schedule.',
      examDate: '2027-02-06',
      registrationDeadline: null,
      durationMinutes: 180,
      maximumMarks: 100,
      negativeMarking:
        'Configure from the official examination instructions; no marking rule is assumed.',
      preparationStart: '2026-09-01',
      status: 'preparing',
      mockTarget: 8,
    },
    {
      id: 'gate-da-2027',
      ...base,
      name: 'GATE DA 2027',
      category: 'competitive',
      organization: 'Illustrative examination organizer',
      description:
        'Data science and artificial intelligence preparation. Verify all dates and marking details independently.',
      examDate: '2027-02-13',
      registrationDeadline: null,
      durationMinutes: 180,
      maximumMarks: 100,
      negativeMarking: '',
      preparationStart: '2026-10-01',
      status: 'revision',
      mockTarget: 6,
    },
    {
      id: 'semester-5',
      ...base,
      name: 'B.Tech Semester Examination',
      category: 'university',
      organization: 'Your university · sample',
      description: 'A sample semester examination with independently configurable maximum marks.',
      examDate: '2026-12-18',
      registrationDeadline: '2026-12-10',
      durationMinutes: 180,
      maximumMarks: 75,
      negativeMarking: '',
      preparationStart: '2026-11-01',
      status: 'preparing',
      mockTarget: null,
    },
    {
      id: 'cloud-certification',
      ...base,
      name: 'Cloud Fundamentals Certification',
      category: 'certification',
      organization: 'Sample certification provider',
      description: 'An example completed workspace. No official questions or results are provided.',
      examDate: null,
      registrationDeadline: null,
      durationMinutes: 90,
      maximumMarks: null,
      negativeMarking: '',
      preparationStart: '2026-08-01',
      status: 'completed',
      mockTarget: null,
    },
  ];
  const nodes: SyllabusNode[] = [];
  const add = (
    examId: string,
    kind: SyllabusNode['kind'],
    id: string,
    title: string,
    parentId: string | null,
    order: number,
    status: SyllabusNode['status'] = 'not-started',
    courseId: string | null = null,
  ) => {
    const courseTopic = courseId
      ? courses.topics.find(
          (t) => t.courseId === courseId && t.title.toLowerCase() === title.toLowerCase(),
        )
      : undefined;
    nodes.push({
      ...base,
      id,
      examId,
      kind,
      title,
      parentId,
      order,
      status,
      description: 'Illustrative syllabus item; customize this to your own syllabus.',
      priority: order === 0 ? 'high' : 'medium',
      estimatedHours: kind === 'topic' ? 3 : null,
      actualHours: kind === 'topic' && status === 'completed' ? 2.5 : null,
      lastStudied: status === 'completed' ? '2026-12-02' : null,
      notes: '',
      courseId,
      learningTopicId: courseTopic?.id ?? null,
      resourceIds:
        kind === 'subject' && courseId
          ? courses.resources
              .filter((r) => r.courseId === courseId)
              .slice(0, 1)
              .map((r) => r.id)
          : [],
    });
  };
  const seedSubject = (
    examId: string,
    key: string,
    title: string,
    unit: string,
    titles: string[],
    done: number,
    courseId: string,
  ) => {
    add(
      examId,
      'subject',
      key,
      title,
      null,
      nodes.filter((n) => n.examId === examId && n.kind === 'subject').length,
      'in-progress',
      courseId,
    );
    add(examId, 'unit', `${key}-unit`, unit, key, 0, 'in-progress', courseId);
    titles.forEach((title, index) =>
      add(
        examId,
        'topic',
        `${key}-t${index + 1}`,
        title,
        `${key}-unit`,
        index,
        index < done ? 'completed' : index === done ? 'needs-revision' : 'not-started',
        courseId,
      ),
    );
  };
  seedSubject(
    'gate-cs-2027',
    'cs-os',
    'Operating Systems',
    'Processes & memory',
    ['Process Scheduling', 'Deadlocks', 'Memory Management', 'Virtual Memory'],
    2,
    'gate-cs',
  );
  seedSubject(
    'gate-cs-2027',
    'cs-db',
    'Database Management',
    'Relational foundations',
    ['Relational Algebra', 'Normalization', 'Transactions'],
    1,
    'gate-cs',
  );
  seedSubject(
    'gate-cs-2027',
    'cs-math',
    'Engineering Mathematics',
    'Discrete structures',
    ['Graph Theory', 'Combinatorics', 'Probability'],
    1,
    'gate-cs',
  );
  seedSubject(
    'gate-da-2027',
    'da-stats',
    'Probability & Statistics',
    'Distributions',
    ['Conditional Probability', 'Random Variables', 'Hypothesis Testing'],
    2,
    'gate-da',
  );
  seedSubject(
    'gate-da-2027',
    'da-ml',
    'Machine Learning',
    'Supervised learning',
    ['Linear Regression', 'Classification', 'Model Evaluation'],
    1,
    'gate-da',
  );
  seedSubject(
    'semester-5',
    'sem-os',
    'Operating Systems',
    'Core concepts',
    ['Process Scheduling', 'Deadlocks', 'File Systems'],
    1,
    'btech-cs',
  );
  seedSubject(
    'cloud-certification',
    'cloud',
    'Cloud Concepts',
    'Foundations',
    ['Cloud Service Models', 'Shared Responsibility'],
    2,
    'mern-stack',
  );
  add(
    'gate-cs-2027',
    'subtopic',
    'cs-os-sub1',
    'Safe states',
    'cs-os-t2',
    0,
    'completed',
    'gate-cs',
  );
  const pyqs: ExamsState['pyqs'] = Array.from({ length: 9 }, (_, i) => ({
    id: `practice-${i + 1}`,
    ...base,
    examId: 'gate-cs-2027',
    subjectId: i < 5 ? 'cs-os' : 'cs-db',
    topicId: i < 5 ? 'cs-os-t1' : 'cs-db-t1',
    year: 2022 + (i % 3),
    reference: `Personal practice reference ${i + 1} (illustrative)`,
    questionType: 'MCQ',
    attemptDate: `2026-12-0${1 + (i % 3)}`,
    status: i === 8 ? 'skipped' : i < 3 ? 'reviewed' : 'attempted',
    outcome: i === 8 ? 'unknown' : i % 3 === 0 ? 'incorrect' : 'correct',
    minutes: 3 + (i % 4),
    difficulty: i % 2 ? 'medium' : 'hard',
    notes: 'Tracking example only. No official question text or answer is included.',
  }));
  const mocks: ExamsState['mocks'] = [52, 61, 68, 72].map((marks, i) => ({
    id: `cs-mock-${i + 1}`,
    ...base,
    examId: 'gate-cs-2027',
    title: `Practice assessment ${i + 1}`,
    provider: 'Illustrative personal record',
    testDate: `2026-11-${String(7 + i * 7).padStart(2, '0')}`,
    maximumMarks: 100,
    marks,
    totalQuestions: 50,
    attempted: 40,
    correct: 28 + i * 2,
    incorrect: 12 - i * 2,
    unattempted: 10,
    minutes: 165 + i * 3,
    notes: 'Sample score, not an actual performance result.',
  }));
  mocks.push({
    id: 'sem-mock-1',
    ...base,
    examId: 'semester-5',
    title: 'Semester practice paper',
    provider: 'Illustrative university practice',
    testDate: '2026-12-02',
    maximumMarks: 75,
    marks: 51,
    totalQuestions: null,
    attempted: null,
    correct: null,
    incorrect: null,
    unattempted: null,
    minutes: 150,
    notes: 'An example of a different marking scale.',
  });
  const revisions: ExamsState['revisions'] = [
    {
      id: 'rev-1',
      ...base,
      examId: 'gate-cs-2027',
      subjectId: 'cs-os',
      topicId: 'cs-os-t2',
      revisionDate: '2026-12-02',
      status: 'pending',
      notes: 'Review deadlock prevention.',
      nextDate: null,
      completedAt: null,
    },
    {
      id: 'rev-2',
      ...base,
      examId: 'gate-cs-2027',
      subjectId: 'cs-math',
      topicId: 'cs-math-t1',
      revisionDate: '2026-12-04',
      status: 'scheduled',
      notes: 'Review notes and examples.',
      nextDate: null,
      completedAt: null,
    },
    {
      id: 'rev-3',
      ...base,
      examId: 'gate-cs-2027',
      subjectId: 'cs-os',
      topicId: 'cs-os-t1',
      revisionDate: '2026-12-08',
      status: 'scheduled',
      notes: 'Compare scheduling strategies.',
      nextDate: null,
      completedAt: null,
    },
    {
      id: 'rev-4',
      ...base,
      examId: 'gate-cs-2027',
      subjectId: 'cs-db',
      topicId: 'cs-db-t1',
      revisionDate: '2026-12-01',
      status: 'completed',
      notes: 'Sample completed revision.',
      nextDate: null,
      completedAt: '2026-12-01T10:00:00.000Z',
    },
  ];
  return {
    examinations,
    nodes,
    pyqs,
    mocks,
    revisions,
    activities: [
      {
        id: 'exam-sample-event',
        examId: 'gate-cs-2027',
        message: 'Added a practice assessment · illustrative',
        occurredAt: stamp,
        origin: 'sample',
      },
    ],
  };
}
