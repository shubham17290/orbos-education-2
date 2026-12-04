import type { Result } from '@/types';
import type { ExamsState, PreparationActivity } from '../types';
import { preparationRequestSchema } from '../schemas';
import { subjectOf } from '../lib/analytics';

export type PreparationRequest = Omit<PreparationActivity, 'id' | 'studySessionId'>;
export interface ExamMilestone {
  id: string;
  examId: string;
  title: string;
  date: string;
  kind: 'examination' | 'revision';
  href: string;
}
/**
 * Integration port only. Implement with Phase 03's existing session actions;
 * do not mount a second scheduler or store copies of study sessions here.
 */
export interface ExaminationPlannerAdapter {
  activities: readonly PreparationActivity[];
  createSession: (request: PreparationRequest) => Result<{ id: string }>;
  /** Upsert these stable source IDs; remove stale owned milestones. Never modify unrelated planner entries. */
  syncMilestones: (milestones: ExamMilestone[]) => void;
}
export function examinationMilestones(state: ExamsState): ExamMilestone[] {
  const active = state.examinations.filter((exam) => exam.status !== 'archived');
  const ids = new Set(active.map((e) => e.id));
  return [
    ...active
      .filter((e) => e.examDate)
      .map((e) => ({
        id: `examination:${e.id}`,
        examId: e.id,
        title: e.name,
        date: e.examDate!,
        kind: 'examination' as const,
        href: `/examinations/${e.id}`,
      })),
    ...state.revisions
      .filter((r) => ids.has(r.examId) && r.status !== 'completed')
      .map((r) => ({
        id: `exam-revision:${r.id}`,
        examId: r.examId,
        title: `Revision: ${state.nodes.find((n) => n.id === r.topicId)?.title ?? 'Topic'}`,
        date: r.revisionDate,
        kind: 'revision' as const,
        href: `/examinations/${r.examId}#revision`,
      })),
  ];
}
export function schedulePreparation(
  state: ExamsState,
  adapter: ExaminationPlannerAdapter | null,
  request: PreparationRequest,
): Result<{ id: string }> {
  if (!adapter)
    return {
      ok: false,
      error: {
        code: 'CONFLICT',
        message:
          'Examination preparation is not yet linked to the Academic Planner. No session was created.',
      },
    };
  const parsed = preparationRequestSchema.safeParse(request);
  if (!parsed.success)
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Enter a valid title, date, priority, status, and preparation details.',
      },
    };
  request = parsed.data;
  const exam = state.examinations.find((e) => e.id === request.examId);
  const subject = request.subjectId ? state.nodes.find((n) => n.id === request.subjectId) : null;
  const topic = request.topicId ? state.nodes.find((n) => n.id === request.topicId) : null;
  if (
    !exam ||
    exam.status === 'archived' ||
    (request.subjectId && (!subject || subject.examId !== exam.id || subject.kind !== 'subject')) ||
    (request.topicId &&
      (!topic ||
        topic.kind !== 'topic' ||
        topic.examId !== exam.id ||
        subjectOf(state.nodes, topic.id)?.id !== request.subjectId))
  )
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message:
          'Choose a valid examination, date, subject, and topic for this preparation session.',
      },
    };
  return adapter.createSession({ ...request, title: request.title.trim() });
}
