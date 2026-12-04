import { describe, expect, it } from 'vitest';
import { createSampleState } from '../data/sample-data';
import { getCourseProgress, getCourseSections, getSectionTopics } from '../lib/progress';
import { coursesReducer, type CoursesAction } from '../state/courses-reducer';
import type { CoursesState } from '../types';

let counter = 0;
const meta = () => ({ eventId: `evt-${++counter}`, now: '2026-12-04T12:00:00.000Z' });
const run = (state: CoursesState, ...actions: CoursesAction[]) =>
  actions.reduce(coursesReducer, state);

const empty: CoursesState = {
  courses: [],
  sections: [],
  topics: [],
  resources: [],
  activities: [],
};
const courseInput = {
  title: 'Discrete Mathematics',
  description: '',
  category: 'mathematics' as const,
  instructor: null,
  tone: 'purple' as const,
  icon: 'sigma' as const,
  startDate: null,
  targetDate: null,
  status: 'not-started' as const,
};
const topic = (id: string, sectionId: string, title = id) => ({
  type: 'topic/create' as const,
  id,
  input: {
    title,
    description: '',
    sectionId,
    estimatedMinutes: 30,
    status: 'not-started' as const,
  },
  ...meta(),
});

/** A course with two sections: s1 → t1, t2 · s2 → t3. */
function seeded(): CoursesState {
  return run(
    empty,
    { type: 'course/create', id: 'c1', input: courseInput, ...meta() },
    {
      type: 'section/create',
      id: 's1',
      courseId: 'c1',
      input: { title: 'Logic', description: '' },
      ...meta(),
    },
    {
      type: 'section/create',
      id: 's2',
      courseId: 'c1',
      input: { title: 'Sets', description: '' },
      ...meta(),
    },
    topic('t1', 's1'),
    topic('t2', 's1'),
    topic('t3', 's2'),
    {
      type: 'resource/create',
      id: 'r1',
      courseId: 'c1',
      input: {
        title: 'Notes',
        type: 'notes',
        reference: 'Notebook p. 3',
        description: '',
        topicId: 't1',
      },
      ...meta(),
    },
  );
}

describe('course CRUD', () => {
  it('creates a course and records a session activity', () => {
    const state = run(empty, { type: 'course/create', id: 'c1', input: courseInput, ...meta() });
    expect(state.courses).toHaveLength(1);
    expect(state.activities[0]).toMatchObject({
      type: 'course-created',
      courseId: 'c1',
      origin: 'session',
    });
  });
  it('ignores duplicate ids and unknown targets', () => {
    const state = seeded();
    expect(run(state, { type: 'course/create', id: 'c1', input: courseInput, ...meta() })).toBe(
      state,
    );
    expect(run(state, { type: 'course/update', id: 'nope', input: courseInput, ...meta() })).toBe(
      state,
    );
    expect(
      run(state, { type: 'topic/set-status', id: 'nope', status: 'completed', ...meta() }),
    ).toBe(state);
  });
  it('updates, archives and restores with a derived status', () => {
    let state = run(seeded(), {
      type: 'course/update',
      id: 'c1',
      input: { ...courseInput, title: 'Discrete Maths' },
      ...meta(),
    });
    expect(state.courses[0]?.title).toBe('Discrete Maths');
    state = run(state, { type: 'topic/set-status', id: 't1', status: 'completed', ...meta() });
    state = run(state, { type: 'course/archive', id: 'c1', ...meta() });
    expect(state.courses[0]?.status).toBe('archived');
    state = run(state, { type: 'course/restore', id: 'c1', ...meta() });
    expect(state.courses[0]?.status).toBe('in-progress');
  });
  it('deletes a course with all of its sections, topics, resources and activity', () => {
    const state = run(
      { ...seeded(), courses: [...seeded().courses, ...createSampleState().courses.slice(0, 1)] },
      { type: 'course/delete', id: 'c1' },
    );
    expect(state.courses.map((course) => course.id)).toEqual(['btech-cs']);
    expect(state.sections).toHaveLength(0);
    expect(state.topics).toHaveLength(0);
    expect(state.resources).toHaveLength(0);
    expect(state.activities).toHaveLength(0);
  });
});

describe('sections', () => {
  it('appends sections in order and updates them', () => {
    let state = seeded();
    expect(getCourseSections(state, 'c1').map((section) => section.id)).toEqual(['s1', 's2']);
    state = run(state, {
      type: 'section/update',
      id: 's2',
      input: { title: 'Set Theory', description: 'x' },
      ...meta(),
    });
    expect(state.sections.find((section) => section.id === 's2')).toMatchObject({
      title: 'Set Theory',
      description: 'x',
    });
  });
  it('reorders sections within bounds', () => {
    let state = run(seeded(), { type: 'section/move', id: 's2', direction: 'up', ...meta() });
    expect(getCourseSections(state, 'c1').map((section) => section.id)).toEqual(['s2', 's1']);
    const unchanged = run(state, { type: 'section/move', id: 's2', direction: 'up', ...meta() });
    expect(getCourseSections(unchanged, 'c1').map((section) => section.id)).toEqual(['s2', 's1']);
    state = run(state, { type: 'section/move', id: 's2', direction: 'down', ...meta() });
    expect(getCourseSections(state, 'c1').map((section) => section.id)).toEqual(['s1', 's2']);
  });
  it('deletes a section with its topics but keeps linked resources at course level', () => {
    const state = run(seeded(), { type: 'section/delete', id: 's1', ...meta() });
    expect(state.sections.map((section) => section.id)).toEqual(['s2']);
    expect(state.sections[0]?.order).toBe(0);
    expect(state.topics.map((item) => item.id)).toEqual(['t3']);
    expect(state.resources[0]).toMatchObject({ id: 'r1', topicId: null });
    expect(getCourseProgress(state, 'c1')).toMatchObject({ totalTopics: 1, totalSections: 1 });
  });
});

describe('topics and progress', () => {
  it('marks topics complete and incomplete, updating progress immediately', () => {
    let state = run(seeded(), {
      type: 'topic/set-status',
      id: 't1',
      status: 'completed',
      ...meta(),
    });
    expect(getCourseProgress(state, 'c1')).toMatchObject({ completedTopics: 1, percent: 33 });
    expect(state.courses[0]).toMatchObject({ status: 'in-progress', lastStudiedTopicId: 't1' });
    expect(state.activities[0]?.type).toBe('topic-completed');

    state = run(state, { type: 'topic/set-status', id: 't1', status: 'not-started', ...meta() });
    expect(getCourseProgress(state, 'c1')).toMatchObject({ completedTopics: 0, percent: 0 });
    expect(state.activities[0]?.type).toBe('topic-reopened');
    expect(state.topics.find((item) => item.id === 't1')?.completedAt).toBeNull();
  });

  it('completes the course when the last topic is completed, and reverts when reopened', () => {
    let state = run(
      seeded(),
      ...['t1', 't2', 't3'].map((id) => ({
        type: 'topic/set-status' as const,
        id,
        status: 'completed' as const,
        ...meta(),
      })),
    );
    expect(state.courses[0]?.status).toBe('completed');
    expect(state.activities.filter((entry) => entry.type === 'course-completed')).toHaveLength(1);
    expect(getCourseProgress(state, 'c1').completedSections).toBe(2);

    state = run(state, { type: 'topic/set-status', id: 't3', status: 'in-progress', ...meta() });
    expect(state.courses[0]?.status).toBe('in-progress');
  });

  it('adding a topic to a completed course brings it back in progress', () => {
    let state = run(
      seeded(),
      ...['t1', 't2', 't3'].map((id) => ({
        type: 'topic/set-status' as const,
        id,
        status: 'completed' as const,
        ...meta(),
      })),
    );
    state = run(state, topic('t4', 's2'));
    expect(state.courses[0]?.status).toBe('in-progress');
    expect(getCourseProgress(state, 'c1').percent).toBe(75);
  });

  it('deleting the last incomplete topic completes the course', () => {
    let state = run(
      seeded(),
      ...['t1', 't2'].map((id) => ({
        type: 'topic/set-status' as const,
        id,
        status: 'completed' as const,
        ...meta(),
      })),
    );
    state = run(state, { type: 'topic/delete', id: 't3', ...meta() });
    expect(state.courses[0]?.status).toBe('completed');
    expect(getCourseProgress(state, 'c1').percent).toBe(100);
  });

  it('moves a topic to another section when edited and reorders within a section', () => {
    let state = run(seeded(), {
      type: 'topic/update',
      id: 't1',
      input: {
        title: 'Propositions',
        description: '',
        sectionId: 's2',
        estimatedMinutes: null,
        status: 'not-started',
      },
      ...meta(),
    });
    expect(getSectionTopics(state, 's1').map((item) => item.id)).toEqual(['t2']);
    expect(getSectionTopics(state, 's2').map((item) => item.id)).toEqual(['t3', 't1']);
    state = run(state, { type: 'topic/move', id: 't1', direction: 'up', ...meta() });
    expect(getSectionTopics(state, 's2').map((item) => item.id)).toEqual(['t1', 't3']);
  });

  it('rejects a topic that targets a section of another course', () => {
    const state = seeded();
    expect(run(state, topic('tx', 'missing-section'))).toBe(state);
  });

  it('deleting a topic keeps its resources at course level', () => {
    const state = run(seeded(), { type: 'topic/delete', id: 't1', ...meta() });
    expect(state.resources[0]).toMatchObject({ topicId: null });
  });
});

describe('resources', () => {
  it('creates, updates and deletes resources', () => {
    let state = seeded();
    expect(state.activities[0]?.type).toBe('resource-added');
    state = run(state, {
      type: 'resource/update',
      id: 'r1',
      input: {
        title: 'Lecture notes',
        type: 'pdf',
        reference: 'https://example.org/notes.pdf',
        description: '',
        topicId: null,
      },
      ...meta(),
    });
    expect(state.resources[0]).toMatchObject({
      title: 'Lecture notes',
      type: 'pdf',
      topicId: null,
    });
    state = run(state, { type: 'resource/delete', id: 'r1' });
    expect(state.resources).toHaveLength(0);
  });
  it('drops a topic link that belongs to another course', () => {
    const state = run(seeded(), {
      type: 'resource/create',
      id: 'r2',
      courseId: 'c1',
      input: {
        title: 'Elsewhere',
        type: 'book',
        reference: 'Somewhere',
        description: '',
        topicId: 'other-course-topic',
      },
      ...meta(),
    });
    expect(state.resources.find((resource) => resource.id === 'r2')?.topicId).toBeNull();
  });
});
