import { z } from 'zod';
export const ASSIGNMENT_CATEGORIES = [
  'theory',
  'programming',
  'laboratory',
  'practical',
  'research',
  'documentation',
  'other',
] as const;
export const PROJECT_CATEGORIES = [
  'university-mini',
  'university-major',
  'software-development',
  'research',
  'programming',
  'personal-learning',
  'other',
] as const;
export const ASSIGNMENT_STATUSES = [
  'not-started',
  'in-progress',
  'completed',
  'submitted',
  'evaluated',
] as const;
export const PROJECT_STATUSES = [
  'planning',
  'not-started',
  'in-progress',
  'on-hold',
  'completed',
  'archived',
] as const;
export const TASK_STATUSES = [
  'to-do',
  'in-progress',
  'under-review',
  'completed',
  'blocked',
] as const;
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export const SUBMISSION_STATUSES = [
  'not-submitted',
  'submitted',
  'under-evaluation',
  'evaluated',
  'resubmission-required',
] as const;
export const RESOURCE_TYPES = [
  'pdf',
  'documentation',
  'website',
  'github-repository',
  'video',
  'research-paper',
  'notes',
  'other',
] as const;
export const validDate = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(`${s}T00:00:00Z`)) &&
  new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const daySchema = z.string().refine(validDate, 'Enter a real calendar date.');
export const safeUrl = (s: string) => {
  try {
    const u = new URL(s);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
  } catch {
    return false;
  }
};
const url = z
  .string()
  .trim()
  .refine((s) => s === '' || safeUrl(s), 'Use an http(s) URL without credentials.');
const id = z.string().min(1);
const optionalId = id.nullable();
const title = z.string().trim().min(1, 'A title is required.').max(140);
const text = z.string().trim().max(4000);
const minutes = z.number().finite().nonnegative().nullable();
const meta = {
  id,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  origin: z.enum(['sample', 'session']),
};
const links = {
  courseId: optionalId,
  subjectId: optionalId,
  topicId: optionalId,
  examId: optionalId,
  syllabusTopicId: optionalId,
};
const work = {
  ...meta,
  ...links,
  title,
  description: text,
  priority: z.enum(PRIORITIES),
  startDate: daySchema.nullable(),
  dueDate: daySchema.nullable(),
};
const dates = (v: { startDate: string | null; dueDate: string | null }, ctx: z.RefinementCtx) => {
  if (v.startDate && v.dueDate && v.dueDate < v.startDate)
    ctx.addIssue({
      code: 'custom',
      path: ['dueDate'],
      message: 'Deadline cannot precede the start date.',
    });
};
export const assignmentSchema = z
  .object({
    ...work,
    category: z.enum(ASSIGNMENT_CATEGORIES),
    status: z.enum(ASSIGNMENT_STATUSES),
    estimatedMinutes: minutes,
    instructions: text,
  })
  .superRefine(dates);
export const projectSchema = z
  .object({
    ...work,
    category: z.enum(PROJECT_CATEGORIES),
    status: z.enum(PROJECT_STATUSES),
    objectives: text,
    technologyStack: z.string().trim().max(500),
    repositoryUrl: url,
    documentationUrl: url,
  })
  .superRefine(dates);
const owner = { ownerType: z.enum(['assignment', 'project']), ownerId: id };
export const taskSchema = z
  .object({
    ...meta,
    ...owner,
    title,
    description: text,
    parentTaskId: optionalId,
    priority: z.enum(PRIORITIES),
    startDate: daySchema.nullable(),
    dueDate: daySchema.nullable(),
    estimatedMinutes: minutes,
    actualMinutes: minutes,
    status: z.enum(TASK_STATUSES),
    completedAt: z.iso.datetime().nullable(),
    notes: text,
    examId: optionalId,
    syllabusTopicId: optionalId,
    studySessionIds: z.array(id).max(100),
  })
  .superRefine((v, ctx) => {
    dates(v, ctx);
    if ((v.status === 'completed') !== !!v.completedAt)
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Completed tasks require completion information; open tasks cannot retain it.',
      });
  });
export const submissionSchema = z
  .object({
    ...meta,
    assignmentId: id,
    submittedDate: daySchema.nullable(),
    status: z.enum(SUBMISSION_STATUSES),
    notes: text,
    url,
    version: z.string().trim().max(50),
    marks: z.number().finite().nonnegative().nullable(),
    maximumMarks: z.number().finite().positive().nullable(),
    feedback: text,
  })
  .superRefine((v, ctx) => {
    if (v.status !== 'not-submitted' && !v.submittedDate)
      ctx.addIssue({
        code: 'custom',
        path: ['submittedDate'],
        message: 'Record the submission date.',
      });
    if (v.marks !== null && (v.maximumMarks === null || v.marks > v.maximumMarks))
      ctx.addIssue({
        code: 'custom',
        path: ['marks'],
        message: 'Marks require a maximum and cannot exceed it.',
      });
    if ((v.marks !== null || v.feedback) && v.status !== 'evaluated')
      ctx.addIssue({
        code: 'custom',
        path: ['status'],
        message: 'Choose Evaluated to record marks or feedback.',
      });
  });
export const resourceSchema = z
  .object({
    ...meta,
    ...owner,
    title,
    type: z.enum(RESOURCE_TYPES),
    url,
    description: text,
    courseResourceId: optionalId,
  })
  .superRefine((v, ctx) => {
    if (!v.courseResourceId && !safeUrl(v.url))
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'Enter a safe resource URL or choose an existing course resource.',
      });
  });
