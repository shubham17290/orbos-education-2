import { describe, expect, it } from 'vitest';
import { toCourseFormValues, toCourseInput, toTopicInput } from '../lib/mappers';
import {
  courseFormSchema,
  isSafeHttpUrl,
  resourceFormSchema,
  sectionFormSchema,
  topicFormSchema,
} from '../schemas';

const validCourse = {
  ...toCourseFormValues(),
  title: 'Discrete Mathematics',
  category: 'mathematics',
};

describe('course form schema', () => {
  it('accepts a minimal valid course', () => {
    expect(courseFormSchema.safeParse(validCourse).success).toBe(true);
  });
  it('requires a meaningful title and trims whitespace', () => {
    const result = courseFormSchema.safeParse({ ...validCourse, title: '   ab  ' });
    expect(result.success).toBe(false);
    expect(courseFormSchema.parse({ ...validCourse, title: '  Graph Theory  ' }).title).toBe(
      'Graph Theory',
    );
  });
  it('rejects unknown categories and statuses', () => {
    expect(courseFormSchema.safeParse({ ...validCourse, category: 'astrology' }).success).toBe(
      false,
    );
    expect(courseFormSchema.safeParse({ ...validCourse, status: 'paused' }).success).toBe(false);
  });
  it('validates calendar dates and their order', () => {
    expect(courseFormSchema.safeParse({ ...validCourse, startDate: '2027-02-30' }).success).toBe(
      false,
    );
    const inverted = courseFormSchema.safeParse({
      ...validCourse,
      startDate: '2027-03-01',
      targetDate: '2027-01-01',
    });
    expect(inverted.success).toBe(false);
    expect(inverted.error?.issues[0]?.path).toEqual(['targetDate']);
    expect(
      courseFormSchema.safeParse({
        ...validCourse,
        startDate: '2027-01-01',
        targetDate: '2027-01-01',
      }).success,
    ).toBe(true);
  });
  it('maps empty optional fields to null domain values', () => {
    const input = toCourseInput(courseFormSchema.parse(validCourse));
    expect(input).toMatchObject({ instructor: null, startDate: null, targetDate: null });
  });
});

describe('section and topic schemas', () => {
  it('requires a section title', () => {
    expect(sectionFormSchema.safeParse({ title: '', description: '' }).success).toBe(false);
    expect(sectionFormSchema.safeParse({ title: 'Unit 1', description: '' }).success).toBe(true);
  });
  it('accepts an empty or bounded whole-number duration', () => {
    const base = { title: 'Heaps', description: '', sectionId: 's1', status: 'not-started' };
    for (const ok of ['', '5', '45', '600'])
      expect(topicFormSchema.safeParse({ ...base, estimatedMinutes: ok }).success).toBe(true);
    for (const bad of ['4', '601', '1.5', 'abc', '-10'])
      expect(topicFormSchema.safeParse({ ...base, estimatedMinutes: bad }).success).toBe(false);
    expect(toTopicInput({ ...base, estimatedMinutes: '' } as never).estimatedMinutes).toBeNull();
    expect(toTopicInput({ ...base, estimatedMinutes: '45' } as never).estimatedMinutes).toBe(45);
  });
});

describe('resource schema and safe URLs', () => {
  const base = { title: 'React docs', type: 'documentation', description: '', topicId: '' };
  it('only treats absolute http(s) URLs as safe', () => {
    expect(isSafeHttpUrl('https://react.dev/learn')).toBe(true);
    expect(isSafeHttpUrl('http://example.org')).toBe(true);
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,hi',
      'ftp://files.example.org',
      'react.dev',
      'https://localhost',
    ])
      expect(isSafeHttpUrl(bad)).toBe(false);
  });
  it('requires a safe URL for link-based types', () => {
    expect(resourceFormSchema.safeParse({ ...base, reference: 'https://react.dev' }).success).toBe(
      true,
    );
    expect(
      resourceFormSchema.safeParse({ ...base, reference: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(resourceFormSchema.safeParse({ ...base, reference: 'react docs' }).success).toBe(false);
  });
  it('allows plain references for books, notes and PDFs but never unsafe schemes', () => {
    const book = { ...base, type: 'book' };
    expect(resourceFormSchema.safeParse({ ...book, reference: 'CLRS, chapter 6' }).success).toBe(
      true,
    );
    expect(resourceFormSchema.safeParse({ ...book, reference: 'Notes: page 4' }).success).toBe(
      true,
    );
    expect(resourceFormSchema.safeParse({ ...book, reference: '' }).success).toBe(false);
    expect(
      resourceFormSchema.safeParse({ ...book, reference: 'javascript:alert(1)' }).success,
    ).toBe(false);
    expect(resourceFormSchema.safeParse({ ...book, reference: 'www.example.com' }).success).toBe(
      false,
    );
  });
});
