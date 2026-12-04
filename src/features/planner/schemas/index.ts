import { z } from 'zod';
import { COURSE_CATEGORIES } from '@/features/courses';
import {
  EVENT_STATUSES,
  EVENT_TYPES,
  MILESTONE_STATUSES,
  PRIORITIES,
  SESSION_STATUSES,
} from '../constants';
import { isValidDate, isValidTime, minutesBetween } from '../lib/dates';

/**
 * Planner form schemas. As in Phase 02, every field value stays a string (or
 * boolean for checkboxes) exactly as inputs produce it; `lib/mappers.ts`
 * converts to domain values. The provider re-validates with the same schemas
 * and additionally checks references against the course store.
 */

const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => value !== '', { message: `${label} is required.` })
    .refine((value) => value === '' || isValidDate(value), { message: 'Enter a valid date.' });

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === '' || isValidDate(value), { message: 'Enter a valid date.' });

const requiredTime = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => value !== '', { message: `${label} is required.` })
    .refine((value) => value === '' || isValidTime(value), {
      message: 'Enter a valid time (HH:MM).',
    });

const optionalId = z.string();
const description = z.string().trim().max(500, 'Description must be 500 characters or fewer.');
const wholeNumber = /^\d+$/;

// ---------------------------------------------------------------- sessions

export const sessionFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Session title must be at least 2 characters.')
      .max(120, 'Session title must be 120 characters or fewer.'),
    subjectId: optionalId,
    courseId: optionalId,
    topicId: optionalId,
    date: requiredDate('Study date'),
    startTime: requiredTime('Start time'),
    endTime: requiredTime('End time'),
    priority: z.enum(PRIORITIES),
    description,
    status: z.enum(SESSION_STATUSES),
    /** Minutes actually studied — the completion record for completed sessions. */
    actualMinutes: z.string().trim(),
  })
  .superRefine((value, ctx) => {
    if (isValidTime(value.startTime) && isValidTime(value.endTime)) {
      if (minutesBetween(value.startTime, value.endTime) <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['endTime'],
          message: 'End time must be after the start time (sessions cannot cross midnight).',
        });
      }
    }
    if (value.topicId && !value.courseId) {
      ctx.addIssue({
        code: 'custom',
        path: ['topicId'],
        message: 'Choose a course before choosing a topic.',
      });
    }
    if (value.status === 'completed') {
      const minutes = Number(value.actualMinutes);
      if (!wholeNumber.test(value.actualMinutes) || minutes < 1 || minutes > 1440) {
        ctx.addIssue({
          code: 'custom',
          path: ['actualMinutes'],
          message: 'A completed session needs the minutes studied (1–1440).',
        });
      }
    } else if (value.actualMinutes !== '' && !wholeNumber.test(value.actualMinutes)) {
      ctx.addIssue({ code: 'custom', path: ['actualMinutes'], message: 'Enter whole minutes.' });
    }
  });

export type SessionFormValues = z.infer<typeof sessionFormSchema>;

// ------------------------------------------------------------------ events

export const eventFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Event title must be at least 2 characters.')
      .max(120, 'Event title must be 120 characters or fewer.'),
    type: z.enum(EVENT_TYPES, { message: 'Choose an event type.' }),
    startDate: requiredDate('Start date'),
    endDate: optionalDate,
    allDay: z.boolean(),
    startTime: z.string().trim(),
    endTime: z.string().trim(),
    description,
    courseId: optionalId,
    subjectId: optionalId,
    priority: z.enum(PRIORITIES),
    status: z.enum(EVENT_STATUSES),
  })
  .superRefine((value, ctx) => {
    if (value.endDate && isValidDate(value.startDate) && value.endDate < value.startDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'End date cannot be before the start date.',
      });
    }
    if (value.allDay) return;
    if (!value.startTime) {
      ctx.addIssue({
        code: 'custom',
        path: ['startTime'],
        message: 'Start time is required unless the event is all day.',
      });
    } else if (!isValidTime(value.startTime)) {
      ctx.addIssue({ code: 'custom', path: ['startTime'], message: 'Enter a valid time (HH:MM).' });
    }
    if (value.endTime && !isValidTime(value.endTime)) {
      ctx.addIssue({ code: 'custom', path: ['endTime'], message: 'Enter a valid time (HH:MM).' });
    }
    const singleDay = !value.endDate || value.endDate === value.startDate;
    if (
      singleDay &&
      isValidTime(value.startTime) &&
      isValidTime(value.endTime) &&
      minutesBetween(value.startTime, value.endTime) <= 0
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['endTime'],
        message: 'End time must be after the start time.',
      });
    }
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

// ---------------------------------------------------------------- subjects

export const subjectFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Subject name must be at least 2 characters.')
      .max(100, 'Subject name must be 100 characters or fewer.'),
    description,
    category: z.enum(COURSE_CATEGORIES, { message: 'Choose a category.' }),
    courseId: optionalId,
    sectionId: optionalId,
    priority: z.enum(PRIORITIES),
    targetDate: optionalDate,
    manualTotalTopics: z.string().trim(),
    manualCompletedTopics: z.string().trim(),
  })
  .superRefine((value, ctx) => {
    if (value.sectionId && !value.courseId) {
      ctx.addIssue({
        code: 'custom',
        path: ['sectionId'],
        message: 'Choose a course before choosing a section.',
      });
    }
    if (value.courseId) return; // counts come from the linked course
    const total = value.manualTotalTopics;
    const done = value.manualCompletedTopics;
    if (total !== '' && (!wholeNumber.test(total) || Number(total) > 1000)) {
      ctx.addIssue({
        code: 'custom',
        path: ['manualTotalTopics'],
        message: 'Enter a whole number from 0 to 1000.',
      });
    }
    if (done !== '' && !wholeNumber.test(done)) {
      ctx.addIssue({
        code: 'custom',
        path: ['manualCompletedTopics'],
        message: 'Enter a whole number.',
      });
    } else if (done !== '' && Number(done) > Number(total || 0)) {
      ctx.addIssue({
        code: 'custom',
        path: ['manualCompletedTopics'],
        message: 'Completed topics cannot exceed total topics.',
      });
    }
  });

export type SubjectFormValues = z.infer<typeof subjectFormSchema>;

// -------------------------------------------------------------- milestones

export const milestoneFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Milestone title must be at least 2 characters.')
      .max(120, 'Milestone title must be 120 characters or fewer.'),
    description,
    courseId: optionalId,
    subjectId: optionalId,
    targetDate: requiredDate('Target date'),
    priority: z.enum(PRIORITIES),
    status: z.enum(MILESTONE_STATUSES),
    completedDate: optionalDate,
  })
  .superRefine((value, ctx) => {
    if (value.status === 'completed' && !value.completedDate) {
      ctx.addIssue({
        code: 'custom',
        path: ['completedDate'],
        message: 'A completed milestone needs its completion date.',
      });
    }
  });

export type MilestoneFormValues = z.infer<typeof milestoneFormSchema>;
