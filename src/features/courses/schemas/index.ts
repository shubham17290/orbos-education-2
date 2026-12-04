import { z } from 'zod';
import {
  COURSE_CATEGORIES,
  COURSE_ICONS,
  COURSE_STATUSES,
  COURSE_TONES,
  LINK_RESOURCE_TYPES,
  RESOURCE_TYPES,
  TOPIC_STATUSES,
} from '../constants';

/**
 * Form schemas. Field values stay strings (as HTML inputs produce them) so the
 * input and output types are identical for React Hook Form; conversion to
 * domain values (null, numbers) happens in `lib/mappers.ts`.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === '' || (ISO_DATE.test(value) && isRealDate(value)), {
    message: 'Enter a valid date.',
  });

function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export const courseFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Course title must be at least 3 characters.')
      .max(120, 'Course title must be 120 characters or fewer.'),
    description: z.string().trim().max(600, 'Description must be 600 characters or fewer.'),
    category: z.enum(COURSE_CATEGORIES, { message: 'Choose a category.' }),
    instructor: z.string().trim().max(120, 'Instructor or source must be 120 characters or fewer.'),
    tone: z.enum(COURSE_TONES),
    icon: z.enum(COURSE_ICONS),
    startDate: optionalDate,
    targetDate: optionalDate,
    status: z.enum(COURSE_STATUSES, { message: 'Choose a status.' }),
  })
  .refine((value) => !value.startDate || !value.targetDate || value.targetDate >= value.startDate, {
    path: ['targetDate'],
    message: 'Target completion date cannot be before the start date.',
  });

export type CourseFormValues = z.infer<typeof courseFormSchema>;

export const sectionFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Section title must be at least 2 characters.')
    .max(120, 'Section title must be 120 characters or fewer.'),
  description: z.string().trim().max(400, 'Description must be 400 characters or fewer.'),
});

export type SectionFormValues = z.infer<typeof sectionFormSchema>;

export const topicFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Topic title must be at least 2 characters.')
    .max(140, 'Topic title must be 140 characters or fewer.'),
  description: z.string().trim().max(400, 'Description must be 400 characters or fewer.'),
  sectionId: z.string().min(1, 'Choose a section.'),
  estimatedMinutes: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === '' || (/^\d+$/.test(value) && Number(value) >= 5 && Number(value) <= 600),
      { message: 'Enter a whole number of minutes between 5 and 600, or leave it empty.' },
    ),
  status: z.enum(TOPIC_STATUSES),
});

export type TopicFormValues = z.infer<typeof topicFormSchema>;

const LINK_TYPES: readonly string[] = LINK_RESOURCE_TYPES;

/** True for absolute http(s) URLs — the only links the UI will open. */
export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

/**
 * Looks like the user attempted a URL: `scheme://…`, a script-capable scheme
 * (`javascript:`, `data:`…), or `www.…`. Plain references such as
 * "Notes: page 4" are not treated as URLs.
 */
function looksLikeUrl(value: string): boolean {
  return (
    /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ||
    /^\s*(javascript|data|vbscript|file|blob|about):/i.test(value) ||
    /^www\./i.test(value)
  );
}

export const resourceFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Resource title must be at least 2 characters.')
      .max(140, 'Resource title must be 140 characters or fewer.'),
    type: z.enum(RESOURCE_TYPES, { message: 'Choose a resource type.' }),
    reference: z.string().trim().max(500, 'URL or reference must be 500 characters or fewer.'),
    description: z.string().trim().max(400, 'Description must be 400 characters or fewer.'),
    topicId: z.string(),
  })
  .superRefine((value, ctx) => {
    const { reference, type } = value;
    if (LINK_TYPES.includes(type)) {
      if (!isSafeHttpUrl(reference)) {
        ctx.addIssue({
          code: 'custom',
          path: ['reference'],
          message: 'Enter a full web address starting with https:// or http://.',
        });
      }
      return;
    }
    if (reference === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['reference'],
        message: 'Add a web address or a reference, such as a book chapter or notebook page.',
      });
      return;
    }
    if (looksLikeUrl(reference) && !isSafeHttpUrl(reference)) {
      ctx.addIssue({
        code: 'custom',
        path: ['reference'],
        message: 'Only web addresses starting with https:// or http:// are supported.',
      });
    }
  });

export type ResourceFormValues = z.infer<typeof resourceFormSchema>;
