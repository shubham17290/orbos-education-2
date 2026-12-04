import { describe, expect, it } from 'vitest';
import { createSampleState, getCourseProgress, type CoursesState } from '@/features/courses';
import { createPlannerSample } from '../data/sample-data';
import { getSubjectProgress } from '../lib/subjects';
import type { Subject } from '../types';

/**
 * Course → Subject → Topic → Session integration with the REAL Phase 02
 * course store (public API only — no copies of course data).
 */
const courses = createSampleState();
const planner = createPlannerSample('2026-12-04');

function completeTopic(state: CoursesState, topicId: string): CoursesState {
  // Mirrors what the shared course store does on `setTopicStatus(id, 'completed')`.
  return {
    ...state,
    topics: state.topics.map((topic) =>
      topic.id === topicId
        ? { ...topic, status: 'completed', completedAt: '2026-12-04T12:00:00.000Z' }
        : topic,
    ),
  };
}

describe('planner references into the course store', () => {
  it('every sample subject, session, event and milestone points at an existing course record', () => {
    const courseIds = new Set(courses.courses.map((c) => c.id));
    const sectionIds = new Set(courses.sections.map((s) => s.id));
    const topics = new Map(courses.topics.map((t) => [t.id, t]));
    const subjectIds = new Set(planner.subjects.map((s) => s.id));

    for (const subject of planner.subjects) {
      expect(courseIds.has(subject.courseId!)).toBe(true);
      expect(sectionIds.has(subject.sectionId!)).toBe(true);
    }
    for (const session of planner.sessions) {
      if (session.courseId) expect(courseIds.has(session.courseId)).toBe(true);
      if (session.subjectId) expect(subjectIds.has(session.subjectId)).toBe(true);
      if (session.topicId) {
        // The topic exists AND belongs to the session's course.
        expect(topics.get(session.topicId)?.courseId).toBe(session.courseId);
      }
      // A session's course matches its subject's course (Course → Subject → Session chain).
      const subject = planner.subjects.find((s) => s.id === session.subjectId);
      if (subject?.courseId) expect(session.courseId).toBe(subject.courseId);
    }
    for (const item of [...planner.events, ...planner.milestones]) {
      if (item.courseId) expect(courseIds.has(item.courseId)).toBe(true);
      if (item.subjectId) expect(subjectIds.has(item.subjectId)).toBe(true);
    }
  });

  it('stores ids only — no course or topic records are duplicated in planner state', () => {
    const json = JSON.stringify(planner);
    expect(json).not.toContain('"sections"');
    expect(json).not.toContain('"topics"');
    // Topic-only fields never appear in planner records…
    expect(json).not.toContain('"estimatedMinutes"');
    expect(json).not.toContain('"order"');
    // …and topic titles are read from the course store, not stored (session titles are free text).
    expect(json).not.toContain('Synchronization & semaphores');
  });

  it('includes the six example subjects', () => {
    expect(planner.subjects.map((s) => s.name)).toEqual([
      'Engineering Mathematics',
      'Operating Systems',
      'Database Management Systems',
      'Computer Networks',
      'Data Structures & Algorithms',
      'Theory of Computation',
    ]);
  });
});

describe('subject progress uses Phase 02 topic completion', () => {
  const os = planner.subjects.find((s) => s.id === 'sample-subject-os')!;

  it('derives counts from the linked course section', () => {
    const progress = getSubjectProgress(os, courses);
    expect(progress.source).toBe('section');
    expect(progress.section?.title).toBe('Operating Systems');
    expect(progress).toMatchObject({ totalTopics: 7, completedTopics: 4, percent: 57 });
    expect(progress.topics.map((t) => t.id)).toEqual(
      Array.from({ length: 7 }, (_, i) => `btech-cs-s5-t${i + 1}`),
    );
  });

  it('updates as soon as a topic is completed in the course store, and the course agrees', () => {
    const before = getCourseProgress(courses, 'btech-cs');
    const updated = completeTopic(courses, 'btech-cs-s5-t5');
    expect(getSubjectProgress(os, updated)).toMatchObject({ completedTopics: 5, percent: 71 });
    expect(getCourseProgress(updated, 'btech-cs').completedTopics).toBe(before.completedTopics + 1);
  });

  it('uses every topic of the course when no section is chosen', () => {
    const whole: Subject = { ...os, sectionId: null };
    expect(getSubjectProgress(whole, courses)).toMatchObject({
      source: 'course',
      totalTopics: 40,
      completedTopics: 24,
    });
  });

  it('falls back to manual counts for unlinked subjects', () => {
    const manual: Subject = {
      ...os,
      courseId: null,
      sectionId: null,
      manualTotalTopics: 5,
      manualCompletedTopics: 2,
    };
    expect(getSubjectProgress(manual, courses)).toMatchObject({
      source: 'manual',
      totalTopics: 5,
      completedTopics: 2,
      percent: 40,
    });
  });

  it('reports a removed course or section instead of crashing', () => {
    const withoutCourse: CoursesState = {
      ...courses,
      courses: courses.courses.filter((c) => c.id !== 'btech-cs'),
      sections: courses.sections.filter((s) => s.courseId !== 'btech-cs'),
      topics: courses.topics.filter((t) => t.courseId !== 'btech-cs'),
    };
    expect(getSubjectProgress(os, withoutCourse)).toMatchObject({
      source: 'missing',
      totalTopics: 0,
      percent: 0,
    });
    expect(getSubjectProgress({ ...os, sectionId: 'gate-cs-s1' }, courses).source).toBe('missing');
  });
});
