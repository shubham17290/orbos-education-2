import { describe, expect, it } from 'vitest';
import { courses as dashboardCourses } from '@/data/dashboard';
import { createSampleState, sampleCourseIds } from '../data/sample-data';
import { getCourseProgress } from '../lib/progress';

describe('illustrative sample data', () => {
  const state = createSampleState();

  it('stays in sync with the Phase 01 dashboard courses', () => {
    for (const course of dashboardCourses) {
      expect(sampleCourseIds).toContain(course.id);
      const progress = getCourseProgress(state, course.id);
      expect(progress.completedTopics, course.id).toBe(course.completed);
      expect(progress.totalTopics, course.id).toBe(course.total);
    }
  });

  it('has unique ids and consistent references', () => {
    for (const key of ['courses', 'sections', 'topics', 'resources', 'activities'] as const) {
      const ids = state[key].map((item) => item.id);
      expect(new Set(ids).size, key).toBe(ids.length);
    }
    const courseIds = new Set(state.courses.map((course) => course.id));
    const sectionIds = new Map(state.sections.map((section) => [section.id, section.courseId]));
    for (const topic of state.topics) expect(sectionIds.get(topic.sectionId)).toBe(topic.courseId);
    for (const resource of state.resources) {
      expect(courseIds.has(resource.courseId)).toBe(true);
      if (resource.topicId)
        expect(state.topics.find((topic) => topic.id === resource.topicId)?.courseId).toBe(
          resource.courseId,
        );
    }
    for (const entry of state.activities) {
      expect(courseIds.has(entry.courseId)).toBe(true);
      expect(entry.origin).toBe('sample');
    }
  });

  it('returns a fresh copy each time', () => {
    const a = createSampleState();
    const b = createSampleState();
    expect(a).toEqual(b);
    expect(a.courses).not.toBe(b.courses);
  });
});
