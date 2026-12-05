import { describe, it, expect } from 'vitest';
import { createSampleState } from '@/features/courses';
import { sampleExamIds } from '@/features/exams';
import { sourceCalendarItems } from '@/features/planner';
import { sampleWork } from '../data/sample';
import { reconcileLinks } from '../lib/links';
import { deadlines } from '../lib/derived';
import type { ExamsState } from '@/features/exams';
const exams: ExamsState = {
  examinations: sampleExamIds.map((id) => ({ id })) as ExamsState['examinations'],
  nodes: [{ id: 'cs-os-t1', examId: 'gate-cs-2027', kind: 'topic' }] as ExamsState['nodes'],
  pyqs: [],
  mocks: [],
  revisions: [],
  activities: [],
};
describe('shared academic relationships and calendar projection', () => {
  it('all sample course/subject/topic/exam links resolve without copying records', () => {
    const s = sampleWork(),
      c = createSampleState();
    expect(reconcileLinks(s, c, exams, [])).toEqual(s);
    expect('courses' in s).toBe(false);
    expect('events' in s).toBe(false);
  });
  it('removes missing course relationships without deleting academic work', () => {
    const c = createSampleState();
    c.courses = [];
    c.sections = [];
    c.topics = [];
    const n = reconcileLinks(sampleWork(), c, exams, []);
    expect(n.assignments).toHaveLength(2);
    expect(n.assignments[0]?.courseId).toBeNull();
    expect(n.assignments[0]?.subjectId).toBeNull();
    expect(n.assignments[0]?.topicId).toBeNull();
  });
  it('cleans examination/syllabus IDs if the original examination is deleted', () => {
    const n = reconcileLinks(
      sampleWork(),
      createSampleState(),
      { ...exams, examinations: [], nodes: [] },
      [],
    );
    expect(n.assignments[0]?.examId).toBeNull();
    expect(n.assignments[0]?.syllabusTopicId).toBeNull();
    expect(n.tasks).toHaveLength(5);
  });
  it('retains the exam when only a linked syllabus topic is removed', () => {
    const n = reconcileLinks(sampleWork(), createSampleState(), { ...exams, nodes: [] }, []);
    expect(n.assignments[0]?.examId).toBe('gate-cs-2027');
    expect(n.assignments[0]?.syllabusTopicId).toBeNull();
  });
  it('cleans deleted planner session associations without storing copies', () => {
    const s = sampleWork();
    s.tasks[0]!.studySessionIds = ['deleted-session'];
    const n = reconcileLinks(s, createSampleState(), exams, []);
    expect(n.tasks[0]?.studySessionIds).toEqual([]);
    expect('sessions' in n).toBe(false);
  });
  it('projects original deadlines with stable IDs, source links and critical priority mapping', () => {
    const s = sampleWork();
    s.assignments[0]!.priority = 'critical';
    const sources = deadlines(s).map((d) => ({
      id: d.id,
      title: d.title,
      date: d.date,
      href: d.href,
      kind: d.kind,
      priority: d.priority,
      completed: d.done,
      courseId: d.courseId,
    }));
    const items = sourceCalendarItems(sources, '2026-12-01', '2026-12-31');
    const item = items.find((i) => i.id === 'assignment:os-report');
    expect(item?.kind).toBe('external');
    expect(item?.priority).toBe('high');
    expect(item?.sourceHref).toBe('/assignments/os-report');
    expect(items).toHaveLength(sources.length);
  });
  it('calendar range excludes other dates and never creates event records', () => {
    const before = JSON.stringify(sampleWork());
    expect(sourceCalendarItems([], '2026-12-01', '2026-12-31')).toEqual([]);
    const s = sampleWork();
    const sources = deadlines(s).map((d) => ({ ...d, completed: d.done }));
    expect(sourceCalendarItems(sources, '2027-01-01', '2027-01-31')).toEqual([]);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('projection updates dates and completion from the current original entity', () => {
    const s = sampleWork();
    s.assignments[0]!.dueDate = '2026-12-30';
    s.assignments[0]!.status = 'submitted';
    const sources = deadlines(s).map((d) => ({ ...d, completed: d.done }));
    const items = sourceCalendarItems(sources, '2026-12-01', '2026-12-31');
    expect(items.find((i) => i.id === 'assignment:os-report')).toMatchObject({
      startDate: '2026-12-30',
      status: 'completed',
    });
  });
});
