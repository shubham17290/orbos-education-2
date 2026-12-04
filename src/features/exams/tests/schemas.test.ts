import { describe, expect, it } from 'vitest';
import { createExamSampleState } from '../data/sample-data';
import {
  examinationSchema,
  isRealDate,
  mockTestSchema,
  pyqSchema,
  revisionSchema,
  syllabusNodeSchema,
} from '../schemas';
const state = createExamSampleState();
const exam = state.examinations[0]!;
const mock = state.mocks[0]!;
const revision = state.revisions[0]!;
const pyq = state.pyqs[0]!;
describe('examination schemas', () => {
  it('validates every illustrative entity', () => {
    for (const record of state.examinations)
      expect(examinationSchema.safeParse(record).success, record.name).toBe(true);
    for (const record of state.nodes)
      expect(syllabusNodeSchema.safeParse(record).success, record.title).toBe(true);
    for (const record of state.pyqs) expect(pyqSchema.safeParse(record).success).toBe(true);
    for (const record of state.mocks) expect(mockTestSchema.safeParse(record).success).toBe(true);
    for (const record of state.revisions)
      expect(revisionSchema.safeParse(record).success).toBe(true);
  });
  it('requires a nonblank examination name', () => {
    expect(examinationSchema.safeParse({ ...exam, name: '  ' }).success).toBe(false);
  });
  it('rejects impossible dates, accepting leap dates', () => {
    expect(isRealDate('2026-02-30')).toBe(false);
    expect(isRealDate('2024-02-29')).toBe(true);
    expect(isRealDate('2026-02-29')).toBe(false);
    expect(isRealDate('2026-2-01')).toBe(false);
  });
  it('rejects examination before preparation start', () => {
    expect(examinationSchema.safeParse({ ...exam, examDate: '2026-08-01' }).success).toBe(false);
  });
  it('rejects registration deadlines after the exam', () => {
    expect(
      examinationSchema.safeParse({ ...exam, registrationDeadline: '2027-03-01' }).success,
    ).toBe(false);
  });
  it('safely accepts unknown optional examination configuration', () => {
    expect(
      examinationSchema.safeParse({
        ...exam,
        examDate: null,
        preparationStart: null,
        registrationDeadline: null,
        maximumMarks: null,
        durationMinutes: null,
        mockTarget: null,
        negativeMarking: '',
      }).success,
    ).toBe(true);
  });
  it('does not impose a particular negative marking formula', () => {
    expect(
      examinationSchema.parse({
        ...exam,
        maximumMarks: 75,
        negativeMarking: 'Section A: no penalty. Section B: penalty per provider rules.',
      }).maximumMarks,
    ).toBe(75);
  });
  it('rejects nonpositive maximum marks and duration', () => {
    expect(examinationSchema.safeParse({ ...exam, maximumMarks: 0 }).success).toBe(false);
    expect(examinationSchema.safeParse({ ...exam, durationMinutes: -1 }).success).toBe(false);
  });
  it('rejects mock scores above their own maximum', () => {
    expect(mockTestSchema.safeParse({ ...mock, marks: 101 }).success).toBe(false);
    expect(mockTestSchema.safeParse({ ...mock, maximumMarks: 0 }).success).toBe(false);
  });
  it('allows negative marks for configurable penalty schemes', () => {
    expect(mockTestSchema.safeParse({ ...mock, marks: -5 }).success).toBe(true);
  });
  it('rejects negative time and noninteger counts', () => {
    expect(mockTestSchema.safeParse({ ...mock, minutes: -1 }).success).toBe(false);
    expect(mockTestSchema.safeParse({ ...mock, totalQuestions: 50.5 }).success).toBe(false);
  });
  it.each([
    { attempted: 51 },
    { correct: 39 },
    { unattempted: 9 },
    { attempted: null, correct: 40, incorrect: 5, unattempted: 10 },
    { attempted: null, correct: 49, incorrect: null, unattempted: 10 },
  ])('rejects contradictory attempt statistics %j', (patch) => {
    expect(mockTestSchema.safeParse({ ...mock, ...patch }).success).toBe(false);
  });
  it('handles partial unknown question statistics without inventing them', () => {
    expect(
      mockTestSchema.safeParse({
        ...mock,
        totalQuestions: null,
        attempted: null,
        correct: null,
        incorrect: null,
        unattempted: null,
      }).success,
    ).toBe(true);
  });
  it('requires skipped PYQ outcomes to stay unknown', () => {
    expect(pyqSchema.safeParse({ ...pyq, status: 'skipped', outcome: 'correct' }).success).toBe(
      false,
    );
  });
  it('validates revision chronology and completion state', () => {
    expect(revisionSchema.safeParse({ ...revision, nextDate: '2026-12-01' }).success).toBe(false);
    expect(
      revisionSchema.safeParse({ ...revision, status: 'completed', completedAt: null }).success,
    ).toBe(false);
    expect(revisionSchema.safeParse({ ...revision, revisionDate: 'bad' }).success).toBe(false);
  });
  it('rejects invalid topic hours and invalid references', () => {
    expect(syllabusNodeSchema.safeParse({ ...state.nodes[0], actualHours: -1 }).success).toBe(
      false,
    );
    expect(syllabusNodeSchema.safeParse({ ...state.nodes[0], courseId: '' }).success).toBe(false);
  });
});
