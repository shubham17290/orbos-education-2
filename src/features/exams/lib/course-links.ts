import type { CoursesState } from '@/features/courses';
import type { ExamsState } from '../types';

export function reconcileLearningLinks(state: ExamsState, courses: CoursesState): ExamsState {
  return {
    ...state,
    nodes: state.nodes.map((node) => {
      const courseId = courses.courses.some((c) => c.id === node.courseId) ? node.courseId : null;
      const learningTopicId = courses.topics.some(
        (t) => t.id === node.learningTopicId && t.courseId === courseId,
      )
        ? node.learningTopicId
        : null;
      const resourceIds = node.resourceIds.filter((id) =>
        courses.resources.some((r) => r.id === id && r.courseId === courseId),
      );
      return { ...node, courseId, learningTopicId, resourceIds };
    }),
  };
}
