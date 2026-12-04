import { z } from 'zod';

export const CATEGORIES = [
  'competitive',
  'university',
  'entrance',
  'government',
  'certification',
  'other',
] as const;
export const EXAM_STATUSES = [
  'not-started',
  'preparing',
  'revision',
  'completed',
  'archived',
] as const;
export const TOPIC_STATUSES = [
  'not-started',
  'in-progress',
  'completed',
  'needs-revision',
] as const;
export const PRIORITIES = ['low', 'medium', 'high'] as const;
export const NODE_KINDS = ['subject', 'unit', 'topic', 'subtopic'] as const;
export const QUESTION_TYPES = ['MCQ', 'MSQ', 'NAT', 'Descriptive', 'Other'] as const;
export const REVISION_STATUSES = ['pending', 'scheduled', 'completed'] as const;

export function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export const dateSchema = z.string().refine(isRealDate, 'Enter a real calendar date.');
const optionalDate = dateSchema.nullable();
const text = z.string().trim().max(2000);
const title = z.string().trim().min(1, 'A title is required.').max(140);
const id = z.string().min(1);
const optionalId = id.nullable();
const nonnegative = z.number().finite().min(0);
const count = nonnegative.int();
const optionalCount = count.nullable();
const meta = {
  id,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  origin: z.enum(['sample', 'session']),
};

export const examinationSchema = z
  .object({
    ...meta,
    name: title,
    category: z.enum(CATEGORIES),
    organization: z.string().trim().max(160),
    description: text,
    examDate: optionalDate,
    registrationDeadline: optionalDate,
    durationMinutes: z.number().finite().positive().nullable(),
    maximumMarks: z.number().finite().positive().nullable(),
    negativeMarking: z.string().trim().max(500),
    preparationStart: optionalDate,
    status: z.enum(EXAM_STATUSES),
    mockTarget: count.nullable(),
  })
  .superRefine((exam, ctx) => {
    if (exam.examDate && exam.preparationStart && exam.examDate < exam.preparationStart)
      ctx.addIssue({
        code: 'custom',
        path: ['examDate'],
        message: 'Examination date cannot precede preparation start.',
      });
    if (exam.registrationDeadline && exam.examDate && exam.registrationDeadline > exam.examDate)
      ctx.addIssue({
        code: 'custom',
        path: ['registrationDeadline'],
        message: 'Registration deadline cannot be after the examination.',
      });
  });
export const syllabusNodeSchema = z.object({
  ...meta,
  examId: id,
  parentId: optionalId,
  kind: z.enum(NODE_KINDS),
  title,
  description: text,
  order: count,
  status: z.enum(TOPIC_STATUSES),
  priority: z.enum(PRIORITIES),
  estimatedHours: nonnegative.nullable(),
  actualHours: nonnegative.nullable(),
  lastStudied: optionalDate,
  notes: text,
  courseId: optionalId,
  learningTopicId: optionalId,
  resourceIds: z.array(id),
});
export const pyqSchema = z
  .object({
    ...meta,
    examId: id,
    subjectId: id,
    topicId: id,
    year: z.number().int().min(1900).max(2100),
    reference: title,
    questionType: z.enum(QUESTION_TYPES),
    attemptDate: dateSchema,
    status: z.enum(['attempted', 'reviewed', 'skipped']),
    outcome: z.enum(['correct', 'incorrect', 'unknown']),
    minutes: nonnegative.nullable(),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    notes: text,
  })
  .refine((record) => record.status !== 'skipped' || record.outcome === 'unknown', {
    path: ['outcome'],
    message: 'Skipped questions cannot have a scored outcome.',
  });
export const mockTestSchema = z
  .object({
    ...meta,
    examId: id,
    title,
    provider: z.string().trim().max(160),
    testDate: dateSchema,
    maximumMarks: z.number().finite().positive('Maximum marks must be positive.'),
    marks: z.number().finite(),
    totalQuestions: optionalCount,
    attempted: optionalCount,
    correct: optionalCount,
    incorrect: optionalCount,
    unattempted: optionalCount,
    minutes: nonnegative,
    notes: text,
  })
  .superRefine((mock, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (mock.marks > mock.maximumMarks)
      issue('marks', 'Marks obtained cannot exceed maximum marks.');
    if (
      mock.attempted !== null &&
      mock.totalQuestions !== null &&
      mock.attempted > mock.totalQuestions
    )
      issue('attempted', 'Attempted questions cannot exceed total questions.');
    if (
      mock.correct !== null &&
      mock.incorrect !== null &&
      mock.attempted !== null &&
      mock.correct + mock.incorrect !== mock.attempted
    )
      issue('correct', 'Correct + incorrect must equal attempted when all are supplied.');
    for (const key of ['correct', 'incorrect'] as const) {
      if (mock[key] !== null && mock.attempted !== null && mock[key] > mock.attempted)
        issue(key, 'Answer count cannot exceed attempts.');
      if (mock[key] !== null && mock.totalQuestions !== null && mock[key] > mock.totalQuestions)
        issue(key, 'Answer count cannot exceed total questions.');
    }
    if (
      mock.unattempted !== null &&
      mock.totalQuestions !== null &&
      mock.unattempted > mock.totalQuestions
    )
      issue('unattempted', 'Unattempted questions cannot exceed total questions.');
    if (
      mock.attempted !== null &&
      mock.unattempted !== null &&
      mock.totalQuestions !== null &&
      mock.attempted + mock.unattempted !== mock.totalQuestions
    )
      issue('unattempted', 'Attempted + unattempted must equal total questions.');
    if (
      mock.correct !== null &&
      mock.incorrect !== null &&
      mock.totalQuestions !== null &&
      mock.correct + mock.incorrect > mock.totalQuestions
    )
      issue('correct', 'Answer counts cannot exceed total questions.');
    if (mock.totalQuestions !== null && mock.unattempted !== null) {
      for (const key of ['correct', 'incorrect'] as const)
        if (mock[key] !== null && mock[key] + mock.unattempted > mock.totalQuestions)
          issue(key, 'Answer and unattempted counts cannot exceed total questions.');
      if (
        mock.correct !== null &&
        mock.incorrect !== null &&
        mock.correct + mock.incorrect + mock.unattempted !== mock.totalQuestions
      )
        issue(
          'unattempted',
          'Correct + incorrect + unattempted must equal total questions when all are supplied.',
        );
    }
  });
export const revisionSchema = z
  .object({
    ...meta,
    examId: id,
    subjectId: id,
    topicId: id,
    revisionDate: dateSchema,
    status: z.enum(REVISION_STATUSES),
    notes: text,
    nextDate: optionalDate,
    completedAt: z.iso.datetime().nullable(),
  })
  .superRefine((revision, ctx) => {
    if (revision.nextDate && revision.nextDate <= revision.revisionDate)
      ctx.addIssue({
        code: 'custom',
        path: ['nextDate'],
        message: 'Follow-up date must be after this revision.',
      });
    if ((revision.status === 'completed') !== (revision.completedAt !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Completed status and completion timestamp must agree.',
      });
  });

/** Planner-owned study-session input; relationships are checked by the integration boundary. */
export const preparationRequestSchema = z.object({
  examId: id,
  subjectId: optionalId,
  topicId: optionalId,
  title,
  scheduledDate: dateSchema,
  priority: z.enum(PRIORITIES),
  status: z.enum(['planned', 'in-progress', 'completed']),
  description: text,
});
