import type { Id, ISODateTimeString } from '@/types';
import { RESOURCE_TYPE_LABELS } from '../constants';
import type { CourseInput, ResourceInput, SectionInput, TopicInput } from '../lib/mappers';
import { deriveStatusFromProgress, summarizeTopics } from '../lib/progress';
import type {
  ActivityType,
  Course,
  CoursesState,
  LearningActivity,
  Topic,
  TopicStatus,
} from '../types';

/**
 * Pure reducer for the in-memory course store.
 *
 * Ids (`id`, `eventId`) and timestamps (`now`) are supplied by the caller so the
 * reducer stays deterministic and unit-testable. Unknown or inconsistent
 * references leave the state unchanged.
 */
interface Meta {
  /** Unique id for this event; activity ids derive from it. */
  eventId: Id;
  now: ISODateTimeString;
}

export type Direction = 'up' | 'down';

export type CoursesAction =
  | ({ type: 'course/create'; id: Id; input: CourseInput } & Meta)
  | ({ type: 'course/update'; id: Id; input: CourseInput } & Meta)
  | ({ type: 'course/archive'; id: Id } & Meta)
  | ({ type: 'course/restore'; id: Id } & Meta)
  | { type: 'course/delete'; id: Id }
  | ({ type: 'section/create'; id: Id; courseId: Id; input: SectionInput } & Meta)
  | ({ type: 'section/update'; id: Id; input: SectionInput } & Meta)
  | ({ type: 'section/delete'; id: Id } & Meta)
  | ({ type: 'section/move'; id: Id; direction: Direction } & Meta)
  | ({ type: 'topic/create'; id: Id; input: TopicInput } & Meta)
  | ({ type: 'topic/update'; id: Id; input: TopicInput } & Meta)
  | ({ type: 'topic/set-status'; id: Id; status: TopicStatus } & Meta)
  | ({ type: 'topic/delete'; id: Id } & Meta)
  | ({ type: 'topic/move'; id: Id; direction: Direction } & Meta)
  | ({ type: 'resource/create'; id: Id; courseId: Id; input: ResourceInput } & Meta)
  | ({ type: 'resource/update'; id: Id; input: ResourceInput } & Meta)
  | { type: 'resource/delete'; id: Id };

function activity(
  meta: Meta,
  suffix: string,
  courseId: Id,
  type: ActivityType,
  description: string,
): LearningActivity {
  return {
    id: `${meta.eventId}:${suffix}`,
    courseId,
    type,
    description,
    occurredAt: meta.now,
    origin: 'session',
  };
}

function prepend(state: CoursesState, ...entries: LearningActivity[]): CoursesState {
  return entries.length ? { ...state, activities: [...entries, ...state.activities] } : state;
}

function updateCourse(state: CoursesState, id: Id, patch: Partial<Course>): CoursesState {
  return {
    ...state,
    courses: state.courses.map((course) => (course.id === id ? { ...course, ...patch } : course)),
  };
}

function nextOrder(items: ReadonlyArray<{ order: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.order + 1), 0);
}

/** Re-number `order` 0..n-1 for the items matching `belongs`, preserving relative order. */
function normaliseOrder<T extends { id: Id; order: number }>(
  items: T[],
  belongs: (item: T) => boolean,
): T[] {
  const ordered = items.filter(belongs).sort((a, b) => a.order - b.order);
  const positions = new Map(ordered.map((item, index) => [item.id, index]));
  return items.map((item) => {
    const position = positions.get(item.id);
    return position === undefined || position === item.order ? item : { ...item, order: position };
  });
}

function swapWithNeighbour<T extends { id: Id; order: number }>(
  items: T[],
  id: Id,
  direction: Direction,
  sameGroup: (a: T, b: T) => boolean,
): T[] {
  const target = items.find((item) => item.id === id);
  if (!target) return items;
  const siblings = items
    .filter((item) => sameGroup(item, target))
    .sort((a, b) => a.order - b.order);
  const index = siblings.findIndex((item) => item.id === id);
  const neighbour = siblings[direction === 'up' ? index - 1 : index + 1];
  if (!neighbour) return items;
  return items.map((item) => {
    if (item.id === target.id) return { ...item, order: neighbour.order };
    if (item.id === neighbour.id) return { ...item, order: target.order };
    return item;
  });
}

/**
 * Keep the course lifecycle status coherent with its curriculum after any
 * topic change. Archived courses are left untouched.
 */
function syncCourseStatus(state: CoursesState, courseId: Id, meta: Meta): CoursesState {
  const course = state.courses.find((item) => item.id === courseId);
  if (!course || course.status === 'archived') return state;
  const summary = summarizeTopics(state.topics.filter((topic) => topic.courseId === courseId));
  const allDone = summary.hasTopics && summary.completedTopics === summary.totalTopics;

  if (allDone && course.status !== 'completed') {
    const next = updateCourse(state, courseId, { status: 'completed', updatedAt: meta.now });
    return prepend(
      next,
      activity(
        meta,
        'course-completed',
        courseId,
        'course-completed',
        `Completed all ${summary.totalTopics} topics in “${course.title}”`,
      ),
    );
  }
  if (course.status === 'completed' && !allDone && summary.hasTopics) {
    return updateCourse(state, courseId, {
      status: deriveStatusFromProgress(summary),
      updatedAt: meta.now,
    });
  }
  if (
    course.status === 'not-started' &&
    (summary.completedTopics > 0 || summary.inProgressTopics > 0)
  ) {
    return updateCourse(state, courseId, { status: 'in-progress', updatedAt: meta.now });
  }
  return state;
}

/** Apply a topic status transition, recording study time and history. */
function applyTopicStatus(
  state: CoursesState,
  topic: Topic,
  status: TopicStatus,
  meta: Meta,
): CoursesState {
  if (topic.status === status) return state;
  let next: CoursesState = {
    ...state,
    topics: state.topics.map((item) =>
      item.id === topic.id
        ? {
            ...item,
            status,
            completedAt: status === 'completed' ? meta.now : null,
            updatedAt: meta.now,
          }
        : item,
    ),
  };
  if (status !== 'not-started') {
    next = updateCourse(next, topic.courseId, {
      lastStudiedAt: meta.now,
      lastStudiedTopicId: topic.id,
    });
  }
  if (status === 'completed') {
    next = prepend(
      next,
      activity(
        meta,
        'topic-completed',
        topic.courseId,
        'topic-completed',
        `Completed “${topic.title}”`,
      ),
    );
  } else if (topic.status === 'completed') {
    next = prepend(
      next,
      activity(
        meta,
        'topic-reopened',
        topic.courseId,
        'topic-reopened',
        `Reopened “${topic.title}”`,
      ),
    );
  }
  return next;
}

function resolveTopicId(state: CoursesState, courseId: Id, topicId: Id | null): Id | null {
  if (!topicId) return null;
  return state.topics.some((topic) => topic.id === topicId && topic.courseId === courseId)
    ? topicId
    : null;
}

export function coursesReducer(state: CoursesState, action: CoursesAction): CoursesState {
  switch (action.type) {
    // ----------------------------------------------------------------- courses
    case 'course/create': {
      if (state.courses.some((course) => course.id === action.id)) return state;
      const course: Course = {
        id: action.id,
        ...action.input,
        lastStudiedAt: null,
        lastStudiedTopicId: null,
        createdAt: action.now,
        updatedAt: action.now,
      };
      return prepend(
        { ...state, courses: [course, ...state.courses] },
        activity(
          action,
          'course-created',
          course.id,
          'course-created',
          `Created “${course.title}”`,
        ),
      );
    }
    case 'course/update': {
      const course = state.courses.find((item) => item.id === action.id);
      if (!course) return state;
      const next = updateCourse(state, action.id, { ...action.input, updatedAt: action.now });
      return action.input.status === 'archived' && course.status !== 'archived'
        ? prepend(
            next,
            activity(
              action,
              'course-archived',
              course.id,
              'course-archived',
              `Archived “${action.input.title}”`,
            ),
          )
        : next;
    }
    case 'course/archive': {
      const course = state.courses.find((item) => item.id === action.id);
      if (!course || course.status === 'archived') return state;
      return prepend(
        updateCourse(state, action.id, { status: 'archived', updatedAt: action.now }),
        activity(
          action,
          'course-archived',
          course.id,
          'course-archived',
          `Archived “${course.title}”`,
        ),
      );
    }
    case 'course/restore': {
      const course = state.courses.find((item) => item.id === action.id);
      if (!course || course.status !== 'archived') return state;
      const summary = summarizeTopics(state.topics.filter((topic) => topic.courseId === course.id));
      return updateCourse(state, action.id, {
        status: deriveStatusFromProgress(summary),
        updatedAt: action.now,
      });
    }
    case 'course/delete': {
      if (!state.courses.some((course) => course.id === action.id)) return state;
      const keep = <T extends { courseId: Id }>(item: T) => item.courseId !== action.id;
      return {
        courses: state.courses.filter((course) => course.id !== action.id),
        sections: state.sections.filter(keep),
        topics: state.topics.filter(keep),
        resources: state.resources.filter(keep),
        activities: state.activities.filter(keep),
      };
    }

    // ---------------------------------------------------------------- sections
    case 'section/create': {
      const course = state.courses.find((item) => item.id === action.courseId);
      if (!course || state.sections.some((section) => section.id === action.id)) return state;
      const siblings = state.sections.filter((section) => section.courseId === course.id);
      return prepend(
        {
          ...state,
          sections: [
            ...state.sections,
            {
              id: action.id,
              courseId: course.id,
              ...action.input,
              order: nextOrder(siblings),
              createdAt: action.now,
              updatedAt: action.now,
            },
          ],
        },
        activity(
          action,
          'section-added',
          course.id,
          'section-added',
          `Added section “${action.input.title}” to “${course.title}”`,
        ),
      );
    }
    case 'section/update': {
      if (!state.sections.some((section) => section.id === action.id)) return state;
      return {
        ...state,
        sections: state.sections.map((section) =>
          section.id === action.id
            ? { ...section, ...action.input, updatedAt: action.now }
            : section,
        ),
      };
    }
    case 'section/delete': {
      const section = state.sections.find((item) => item.id === action.id);
      if (!section) return state;
      const removedTopicIds = new Set(
        state.topics.filter((topic) => topic.sectionId === section.id).map((topic) => topic.id),
      );
      const courses = state.courses.map((course) =>
        course.lastStudiedTopicId && removedTopicIds.has(course.lastStudiedTopicId)
          ? { ...course, lastStudiedTopicId: null }
          : course,
      );
      const next: CoursesState = {
        ...state,
        courses,
        sections: normaliseOrder(
          state.sections.filter((item) => item.id !== section.id),
          (item) => item.courseId === section.courseId,
        ),
        topics: state.topics.filter((topic) => !removedTopicIds.has(topic.id)),
        // Resources survive at course level rather than being deleted silently.
        resources: state.resources.map((resource) =>
          resource.topicId && removedTopicIds.has(resource.topicId)
            ? { ...resource, topicId: null, updatedAt: action.now }
            : resource,
        ),
      };
      return syncCourseStatus(next, section.courseId, action);
    }
    case 'section/move':
      return {
        ...state,
        sections: swapWithNeighbour(
          state.sections,
          action.id,
          action.direction,
          (a, b) => a.courseId === b.courseId,
        ),
      };

    // ------------------------------------------------------------------ topics
    case 'topic/create': {
      const section = state.sections.find((item) => item.id === action.input.sectionId);
      if (!section || state.topics.some((topic) => topic.id === action.id)) return state;
      const siblings = state.topics.filter((topic) => topic.sectionId === section.id);
      const created: Topic = {
        id: action.id,
        courseId: section.courseId,
        sectionId: section.id,
        title: action.input.title,
        description: action.input.description,
        estimatedMinutes: action.input.estimatedMinutes,
        status: 'not-started',
        order: nextOrder(siblings),
        completedAt: null,
        createdAt: action.now,
        updatedAt: action.now,
      };
      let next = prepend(
        { ...state, topics: [...state.topics, created] },
        activity(
          action,
          'topic-added',
          section.courseId,
          'topic-added',
          `Added topic “${created.title}” to “${section.title}”`,
        ),
      );
      next = applyTopicStatus(next, created, action.input.status, action);
      return syncCourseStatus(next, section.courseId, action);
    }
    case 'topic/update': {
      const topic = state.topics.find((item) => item.id === action.id);
      const section = state.sections.find((item) => item.id === action.input.sectionId);
      if (!topic || !section || section.courseId !== topic.courseId) return state;
      const moved = section.id !== topic.sectionId;
      const updated: Topic = {
        ...topic,
        title: action.input.title,
        description: action.input.description,
        estimatedMinutes: action.input.estimatedMinutes,
        sectionId: section.id,
        order: moved
          ? nextOrder(state.topics.filter((item) => item.sectionId === section.id))
          : topic.order,
        updatedAt: action.now,
      };
      let topics = state.topics.map((item) => (item.id === topic.id ? updated : item));
      if (moved) topics = normaliseOrder(topics, (item) => item.sectionId === topic.sectionId);
      let next: CoursesState = { ...state, topics };
      next = applyTopicStatus(next, updated, action.input.status, action);
      return syncCourseStatus(next, topic.courseId, action);
    }
    case 'topic/set-status': {
      const topic = state.topics.find((item) => item.id === action.id);
      if (!topic) return state;
      return syncCourseStatus(
        applyTopicStatus(state, topic, action.status, action),
        topic.courseId,
        action,
      );
    }
    case 'topic/delete': {
      const topic = state.topics.find((item) => item.id === action.id);
      if (!topic) return state;
      const next: CoursesState = {
        ...state,
        courses: state.courses.map((course) =>
          course.lastStudiedTopicId === topic.id ? { ...course, lastStudiedTopicId: null } : course,
        ),
        topics: normaliseOrder(
          state.topics.filter((item) => item.id !== topic.id),
          (item) => item.sectionId === topic.sectionId,
        ),
        resources: state.resources.map((resource) =>
          resource.topicId === topic.id
            ? { ...resource, topicId: null, updatedAt: action.now }
            : resource,
        ),
      };
      return syncCourseStatus(next, topic.courseId, action);
    }
    case 'topic/move':
      return {
        ...state,
        topics: swapWithNeighbour(
          state.topics,
          action.id,
          action.direction,
          (a, b) => a.sectionId === b.sectionId,
        ),
      };

    // --------------------------------------------------------------- resources
    case 'resource/create': {
      const course = state.courses.find((item) => item.id === action.courseId);
      if (!course || state.resources.some((resource) => resource.id === action.id)) return state;
      return prepend(
        {
          ...state,
          resources: [
            {
              id: action.id,
              courseId: course.id,
              ...action.input,
              topicId: resolveTopicId(state, course.id, action.input.topicId),
              createdAt: action.now,
              updatedAt: action.now,
            },
            ...state.resources,
          ],
        },
        activity(
          action,
          'resource-added',
          course.id,
          'resource-added',
          `Added ${RESOURCE_TYPE_LABELS[action.input.type].toLowerCase()} “${action.input.title}”`,
        ),
      );
    }
    case 'resource/update': {
      const resource = state.resources.find((item) => item.id === action.id);
      if (!resource) return state;
      return {
        ...state,
        resources: state.resources.map((item) =>
          item.id === action.id
            ? {
                ...item,
                ...action.input,
                topicId: resolveTopicId(state, item.courseId, action.input.topicId),
                updatedAt: action.now,
              }
            : item,
        ),
      };
    }
    case 'resource/delete':
      return { ...state, resources: state.resources.filter((item) => item.id !== action.id) };
  }
}
