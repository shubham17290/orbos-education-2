import { describe, expect, it, vi } from 'vitest';
import { createSampleState } from '@/features/courses';
import { createExamSampleState } from '../data/sample-data';
import { reconcileLearningLinks } from '../lib/course-links';
import {
  examinationMilestones,
  schedulePreparation,
  type ExaminationPlannerAdapter,
  type PreparationRequest,
} from '../integrations/planner';
const state = createExamSampleState();
const request: PreparationRequest = {
  examId: 'gate-cs-2027',
  subjectId: 'cs-os',
  topicId: 'cs-os-t1',
  title: 'Practice scheduling',
  scheduledDate: '2026-12-08',
  priority: 'high',
  status: 'planned',
  description: 'Review notes in a single planner session.',
};
describe('cross-module boundaries', () => {
  it('all seeded references point to existing courses, topics and resources', () => {
    const courses = createSampleState();
    expect(reconcileLearningLinks(state, courses)).toEqual(state);
    for (const node of state.nodes)
      if (node.learningTopicId)
        expect(
          courses.topics.some((t) => t.id === node.learningTopicId && t.courseId === node.courseId),
        ).toBe(true);
  });
  it('removes unresolved course/topic/resource links without duplicating or deleting syllabus records', () => {
    const courses = createSampleState();
    courses.courses = courses.courses.filter((c) => c.id !== 'gate-cs');
    const next = reconcileLearningLinks(state, courses);
    expect(next.nodes).toHaveLength(state.nodes.length);
    expect(
      next.nodes
        .filter((n) => n.examId === 'gate-cs-2027')
        .every(
          (n) => n.courseId === null && n.learningTopicId === null && n.resourceIds.length === 0,
        ),
    ).toBe(true);
    expect(state.nodes.find((n) => n.id === 'cs-os')?.courseId).toBe('gate-cs');
  });
  it('cleans deleted topic/resource links while retaining the course association', () => {
    const courses = createSampleState();
    courses.topics = [];
    courses.resources = [];
    const next = reconcileLearningLinks(state, courses);
    expect(next.nodes.every((n) => n.learningTopicId === null && n.resourceIds.length === 0)).toBe(
      true,
    );
    expect(next.nodes.find((n) => n.id === 'cs-os')?.courseId).toBe('gate-cs');
  });
  it('returns a clear unavailable result rather than simulating a planner session', () => {
    const result = schedulePreparation(state, null, request);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain('No session was created');
  });
  it('delegates a valid preparation activity to exactly one existing planner action', () => {
    const createSession = vi.fn(() => ({ ok: true as const, data: { id: 'planner-session-1' } }));
    const adapter: ExaminationPlannerAdapter = {
      activities: [],
      createSession,
      syncMilestones: vi.fn(),
    };
    expect(schedulePreparation(state, adapter, request)).toEqual({
      ok: true,
      data: { id: 'planner-session-1' },
    });
    expect(createSession).toHaveBeenCalledExactlyOnceWith(request);
    expect('preparationActivities' in state).toBe(false);
  });
  it.each([
    { topicId: 'da-stats-t1' },
    { subjectId: 'cs-db' },
    { examId: 'missing' },
    { scheduledDate: '2026-02-30' },
    { title: '  ' },
  ])('rejects inconsistent planner requests %j', (patch) => {
    const createSession = vi.fn(() => ({ ok: true as const, data: { id: 'x' } }));
    const adapter = { activities: [], createSession, syncMilestones: vi.fn() };
    expect(schedulePreparation(state, adapter, { ...request, ...patch }).ok).toBe(false);
    expect(createSession).not.toHaveBeenCalled();
  });
  it('exposes stable exam/revision calendar source ids and omits completed revision milestones', () => {
    const milestones = examinationMilestones(state);
    expect(milestones.some((m) => m.id === 'examination:gate-cs-2027')).toBe(true);
    expect(milestones.some((m) => m.id === 'exam-revision:rev-4')).toBe(false);
    expect(new Set(milestones.map((m) => m.id)).size).toBe(milestones.length);
    expect(examinationMilestones(state)).toEqual(milestones);
  });
  it('removes archived or deleted exam milestones in the next projection', () => {
    const next = {
      ...state,
      examinations: state.examinations.map((e) =>
        e.id === 'gate-cs-2027' ? { ...e, status: 'archived' as const } : e,
      ),
    };
    expect(examinationMilestones(next).some((m) => m.examId === 'gate-cs-2027')).toBe(false);
  });
});
