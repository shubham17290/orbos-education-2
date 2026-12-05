import type { CoursesState } from '@/features/courses';
import type { ExamsState } from '@/features/exams';
import type { StudySession } from '@/features/planner';
import type { WorkState } from '../types';
/** Resolve stale foreign keys without deleting independently-owned academic work. */
export function reconcileLinks(
  state: WorkState,
  courses: CoursesState,
  exams: ExamsState,
  sessions: readonly StudySession[],
): WorkState {
  const examLinks = (r: { examId: string | null; syllabusTopicId: string | null }) => {
    const examId = exams.examinations.some((e) => e.id === r.examId) ? r.examId : null;
    return {
      examId,
      syllabusTopicId: exams.nodes.some(
        (n) => n.id === r.syllabusTopicId && n.examId === examId && n.kind === 'topic',
      )
        ? r.syllabusTopicId
        : null,
    };
  };
  const workLinks = (r: WorkState['assignments'][number] | WorkState['projects'][number]) => {
    const courseId = courses.courses.some((c) => c.id === r.courseId) ? r.courseId : null;
    return {
      ...r,
      courseId,
      subjectId: courses.sections.some((s) => s.id === r.subjectId && s.courseId === courseId)
        ? r.subjectId
        : null,
      topicId: courses.topics.some(
        (t) =>
          t.id === r.topicId &&
          t.courseId === courseId &&
          (!r.subjectId || t.sectionId === r.subjectId),
      )
        ? r.topicId
        : null,
      ...examLinks(r),
    };
  };
  const assignments = state.assignments.map(workLinks) as WorkState['assignments'];
  const projects = state.projects.map(workLinks) as WorkState['projects'];
  return {
    ...state,
    assignments,
    projects,
    tasks: state.tasks.map((t) => ({
      ...t,
      ...examLinks(t),
      studySessionIds: t.studySessionIds.filter((id) => sessions.some((s) => s.id === id)),
    })),
    resources: state.resources.map((r) => ({
      ...r,
      courseResourceId: courses.resources.some(
        (c) =>
          c.id === r.courseResourceId &&
          c.courseId ===
            (r.ownerType === 'assignment' ? assignments : projects).find((w) => w.id === r.ownerId)
              ?.courseId,
      )
        ? r.courseResourceId
        : null,
    })),
  };
}
