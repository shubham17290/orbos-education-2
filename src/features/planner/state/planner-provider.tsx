'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import type { z } from 'zod';
import { useCourses } from '@/features/courses';
import type { AppError, Id, Result } from '@/types';
import { PlannerDialogs } from '../components/planner-dialogs';
import { createPlannerSample, SAMPLE_ID_PREFIX } from '../data/sample-data';
import { localToday } from '../lib/dates';
import {
  toEventInput,
  toMilestoneInput,
  toSessionInput,
  toSubjectInput,
  type EventInput,
  type MilestoneInput,
  type SessionInput,
  type SubjectInput,
} from '../lib/mappers';
import { timerElapsed } from '../lib/sessions';
import { getSubjectProgress } from '../lib/subjects';
import {
  eventFormSchema,
  milestoneFormSchema,
  sessionFormSchema,
  subjectFormSchema,
} from '../schemas';
import type { MilestoneStatus, PlannerState } from '../types';
import {
  PlannerContext,
  type PlannerContextValue,
  type PlannerDialog,
  type PlannerLookup,
} from './planner-context';
import { initialPlannerState, plannerReducer, type ActionMeta } from './planner-reducer';
import '../planner.css';

function newId(): Id {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function meta(): ActionMeta {
  const now = new Date();
  return { id: newId(), now: now.toISOString(), nowMs: now.getTime(), today: localToday(now) };
}

type FieldErrors = Record<string, string[]>;

function invalid(fieldErrors: FieldErrors): Result<never> {
  const error: AppError = {
    code: 'VALIDATION',
    message: 'Please correct the highlighted fields.',
    fieldErrors,
  };
  return { ok: false, error };
}

function parse<T>(schema: z.ZodType<T>, values: unknown): Result<T> {
  const parsed = schema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join('.') || 'form';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return invalid(fieldErrors);
}

const notFound = (what: string): Result<never> => ({
  ok: false,
  error: { code: 'NOT_FOUND', message: `This ${what} no longer exists.` },
});

// The viewer's local date as an external store: `null` on the server and
// during hydration, so no server/client date mismatch is possible.
function subscribeToday(onChange: () => void) {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
}
const getToday = () => localToday();
const getServerToday = () => null;

/**
 * Session-scoped, in-memory planner store (Phase 03).
 *
 * Must be mounted inside <CoursesProvider>: subjects, sessions, events and
 * milestones reference the shared course store by id and are validated
 * against it. The illustrative sample is generated on the client for the
 * viewer's local date. A full page reload restores the sample — nothing is
 * persisted.
 */
export function PlannerProvider({ children }: { children: ReactNode }) {
  const courses = useCourses();
  const { notify, setTopicStatus } = courses;
  const courseData = courses.state;
  const [state, dispatch] = useReducer(plannerReducer, undefined, initialPlannerState);
  const [seededFor, setSeededFor] = useState<string | null>(null);
  const [dialog, setDialog] = useState<PlannerDialog | null>(null);
  const clientToday = useSyncExternalStore(subscribeToday, getToday, getServerToday);
  const today = clientToday ?? '1970-01-01';
  const stateRef = useRef<PlannerState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Seed once, on the client, relative to the viewer's local date. This is
  // React's "adjust state while rendering" pattern: it runs before paint and
  // never during server rendering or hydration (clientToday is null there).
  if (clientToday && seededFor === null) {
    setSeededFor(clientToday);
    dispatch({ type: 'planner/seed', state: createPlannerSample(clientToday) });
  }
  const ready = seededFor !== null;

  // ------------------------------------------------------------ lookups
  const lookup = useMemo<PlannerLookup>(() => {
    const courseMap = new Map(courseData.courses.map((course) => [course.id, course]));
    const sectionMap = new Map(courseData.sections.map((section) => [section.id, section]));
    const topicMap = new Map(courseData.topics.map((topic) => [topic.id, topic]));
    const subjectMap = new Map(state.subjects.map((subject) => [subject.id, subject]));
    return {
      course: (id) => (id ? courseMap.get(id) : undefined),
      section: (id) => (id ? sectionMap.get(id) : undefined),
      topic: (id) => (id ? topicMap.get(id) : undefined),
      subject: (id) => (id ? subjectMap.get(id) : undefined),
      subjectProgress: (subject) => getSubjectProgress(subject, courseData),
    };
  }, [courseData, state.subjects]);

  // ------------------------------------------------- reference validation
  const checkCourseRefs = useCallback(
    (refs: {
      courseId: Id | null;
      subjectId?: Id | null;
      topicId?: Id | null;
      sectionId?: Id | null;
    }) => {
      const errors: FieldErrors = {};
      const course = refs.courseId
        ? courseData.courses.find((item) => item.id === refs.courseId)
        : undefined;
      if (refs.courseId && !course)
        errors.courseId = ['That course no longer exists. Choose another course.'];
      if (refs.topicId) {
        const topic = courseData.topics.find((item) => item.id === refs.topicId);
        if (!topic || topic.courseId !== refs.courseId)
          errors.topicId = ['Choose a topic from the selected course.'];
      }
      if (refs.sectionId) {
        const section = courseData.sections.find((item) => item.id === refs.sectionId);
        if (!section || section.courseId !== refs.courseId)
          errors.sectionId = ['Choose a section from the selected course.'];
      }
      if (refs.subjectId) {
        const subject = stateRef.current.subjects.find((item) => item.id === refs.subjectId);
        if (!subject) errors.subjectId = ['That subject no longer exists.'];
        else if (subject.courseId && refs.courseId && subject.courseId !== refs.courseId) {
          const linked = courseData.courses.find((item) => item.id === subject.courseId);
          errors.courseId = [
            `${subject.name} belongs to ${linked?.title ?? 'another course'}. Use that course.`,
          ];
        }
      }
      return errors;
    },
    [courseData],
  );

  const validateWith = useCallback(
    <V, I extends { courseId: Id | null }>(
      schema: z.ZodType<V>,
      values: V,
      toInput: (parsed: V) => I,
    ): Result<I> => {
      const parsed = parse(schema, values);
      if (!parsed.ok) return parsed;
      const input = toInput(parsed.data);
      const errors = checkCourseRefs(
        input as I & { subjectId?: Id | null; topicId?: Id | null; sectionId?: Id | null },
      );
      return Object.keys(errors).length > 0 ? invalid(errors) : { ok: true, data: input };
    },
    [checkCourseRefs],
  );

  const exists = (
    collection: keyof Pick<PlannerState, 'sessions' | 'events' | 'subjects' | 'milestones'>,
    id: Id,
  ) => stateRef.current[collection].some((item) => item.id === id);

  // -------------------------------------------------------------- sessions
  const createSession = useCallback<PlannerContextValue['createSession']>(
    (values) => {
      const result = validateWith<typeof values, SessionInput>(
        sessionFormSchema,
        values,
        toSessionInput,
      );
      if (!result.ok) return result;
      const actionMeta = meta();
      dispatch({ type: 'session/create', input: result.data, meta: actionMeta });
      notify(`Study session “${result.data.title}” added.`);
      return { ok: true, data: { id: actionMeta.id } };
    },
    [validateWith, notify],
  );

  const updateSession = useCallback<PlannerContextValue['updateSession']>(
    (id, values) => {
      if (!exists('sessions', id)) return notFound('study session');
      const result = validateWith<typeof values, SessionInput>(
        sessionFormSchema,
        values,
        toSessionInput,
      );
      if (!result.ok) return result;
      dispatch({ type: 'session/update', id, input: result.data, meta: meta() });
      notify(`Study session “${result.data.title}” updated.`);
      return { ok: true, data: { id } };
    },
    [validateWith, notify],
  );

  const sessionTitle = (id: Id) =>
    stateRef.current.sessions.find((session) => session.id === id)?.title ?? 'Session';

  const deleteSession = useCallback(
    (id: Id) => {
      const title = sessionTitle(id);
      dispatch({ type: 'session/delete', id });
      notify(`Study session “${title}” deleted.`, 'info');
    },
    [notify],
  );

  const startSession = useCallback(
    (id: Id) => {
      dispatch({ type: 'session/start', id, meta: meta() });
      notify(`Started “${sessionTitle(id)}”.`, 'info');
    },
    [notify],
  );

  const setTopicCompleted = useCallback(
    (topicId: Id, completed: boolean) =>
      setTopicStatus(topicId, completed ? 'completed' : 'not-started'),
    [setTopicStatus],
  );

  const completeSession = useCallback<PlannerContextValue['completeSession']>(
    (id, actualMinutes, options) => {
      const session = stateRef.current.sessions.find((item) => item.id === id);
      if (!session) return notFound('study session');
      if (!Number.isInteger(actualMinutes) || actualMinutes < 1 || actualMinutes > 1440) {
        return invalid({ actualMinutes: ['Enter the minutes studied (1–1440).'] });
      }
      dispatch({ type: 'session/complete', id, actualMinutes, meta: meta() });
      const topic = session.topicId
        ? courseData.topics.find((item) => item.id === session.topicId)
        : undefined;
      if (options?.completeTopic && topic && topic.status !== 'completed') {
        // Updates the shared Phase 02 course store (course progress and status follow automatically).
        setTopicStatus(topic.id, 'completed');
        notify(`“${session.title}” completed, and topic “${topic.title}” marked complete.`);
      } else {
        notify(`“${session.title}” marked as completed.`);
      }
      return { ok: true, data: { id } };
    },
    [courseData.topics, notify, setTopicStatus],
  );

  const skipSession = useCallback(
    (id: Id) => {
      dispatch({ type: 'session/skip', id, meta: meta() });
      notify(`“${sessionTitle(id)}” cancelled and marked as skipped.`, 'info');
    },
    [notify],
  );

  const reopenSession = useCallback(
    (id: Id) => {
      dispatch({ type: 'session/reopen', id, meta: meta() });
      notify(`“${sessionTitle(id)}” moved back to planned.`, 'info');
    },
    [notify],
  );

  // ---------------------------------------------------------------- events
  const createEvent = useCallback<PlannerContextValue['createEvent']>(
    (values) => {
      const result = validateWith<typeof values, EventInput>(eventFormSchema, values, toEventInput);
      if (!result.ok) return result;
      const actionMeta = meta();
      dispatch({ type: 'event/create', input: result.data, meta: actionMeta });
      notify(`Academic event “${result.data.title}” added.`);
      return { ok: true, data: { id: actionMeta.id } };
    },
    [validateWith, notify],
  );

  const updateEvent = useCallback<PlannerContextValue['updateEvent']>(
    (id, values) => {
      if (!exists('events', id)) return notFound('event');
      const result = validateWith<typeof values, EventInput>(eventFormSchema, values, toEventInput);
      if (!result.ok) return result;
      dispatch({ type: 'event/update', id, input: result.data, meta: meta() });
      notify(`Academic event “${result.data.title}” updated.`);
      return { ok: true, data: { id } };
    },
    [validateWith, notify],
  );

  const deleteEvent = useCallback(
    (id: Id) => {
      const title = stateRef.current.events.find((event) => event.id === id)?.title ?? 'Event';
      dispatch({ type: 'event/delete', id });
      notify(`Academic event “${title}” deleted.`, 'info');
    },
    [notify],
  );

  // -------------------------------------------------------------- subjects
  const createSubject = useCallback<PlannerContextValue['createSubject']>(
    (values) => {
      const result = validateWith<typeof values, SubjectInput>(
        subjectFormSchema,
        values,
        toSubjectInput,
      );
      if (!result.ok) return result;
      const duplicate = stateRef.current.subjects.some(
        (subject) => subject.name.toLowerCase() === result.data.name.toLowerCase(),
      );
      if (duplicate) return invalid({ name: ['A subject with this name already exists.'] });
      const actionMeta = meta();
      dispatch({ type: 'subject/create', input: result.data, meta: actionMeta });
      notify(`Subject “${result.data.name}” added.`);
      return { ok: true, data: { id: actionMeta.id } };
    },
    [validateWith, notify],
  );

  const updateSubject = useCallback<PlannerContextValue['updateSubject']>(
    (id, values) => {
      if (!exists('subjects', id)) return notFound('subject');
      const result = validateWith<typeof values, SubjectInput>(
        subjectFormSchema,
        values,
        toSubjectInput,
      );
      if (!result.ok) return result;
      const duplicate = stateRef.current.subjects.some(
        (subject) =>
          subject.id !== id && subject.name.toLowerCase() === result.data.name.toLowerCase(),
      );
      if (duplicate) return invalid({ name: ['A subject with this name already exists.'] });
      dispatch({ type: 'subject/update', id, input: result.data, meta: meta() });
      notify(`Subject “${result.data.name}” updated.`);
      return { ok: true, data: { id } };
    },
    [validateWith, notify],
  );

  const deleteSubject = useCallback(
    (id: Id) => {
      const name =
        stateRef.current.subjects.find((subject) => subject.id === id)?.name ?? 'Subject';
      dispatch({ type: 'subject/delete', id });
      notify(`Subject “${name}” deleted. Its sessions, events and milestones were kept.`, 'info');
    },
    [notify],
  );

  // ------------------------------------------------------------ milestones
  const createMilestone = useCallback<PlannerContextValue['createMilestone']>(
    (values) => {
      const result = validateWith<typeof values, MilestoneInput>(
        milestoneFormSchema,
        values,
        toMilestoneInput,
      );
      if (!result.ok) return result;
      const actionMeta = meta();
      dispatch({ type: 'milestone/create', input: result.data, meta: actionMeta });
      notify(`Milestone “${result.data.title}” added.`);
      return { ok: true, data: { id: actionMeta.id } };
    },
    [validateWith, notify],
  );

  const updateMilestone = useCallback<PlannerContextValue['updateMilestone']>(
    (id, values) => {
      if (!exists('milestones', id)) return notFound('milestone');
      const result = validateWith<typeof values, MilestoneInput>(
        milestoneFormSchema,
        values,
        toMilestoneInput,
      );
      if (!result.ok) return result;
      dispatch({ type: 'milestone/update', id, input: result.data, meta: meta() });
      notify(`Milestone “${result.data.title}” updated.`);
      return { ok: true, data: { id } };
    },
    [validateWith, notify],
  );

  const setMilestoneStatus = useCallback(
    (id: Id, status: MilestoneStatus) => {
      dispatch({ type: 'milestone/set-status', id, status, meta: meta() });
      const title =
        stateRef.current.milestones.find((milestone) => milestone.id === id)?.title ?? 'Milestone';
      notify(`“${title}” is now ${status.replace('-', ' ')}.`, 'info');
    },
    [notify],
  );

  const deleteMilestone = useCallback(
    (id: Id) => {
      const title =
        stateRef.current.milestones.find((milestone) => milestone.id === id)?.title ?? 'Milestone';
      dispatch({ type: 'milestone/delete', id });
      notify(`Milestone “${title}” deleted.`, 'info');
    },
    [notify],
  );

  // ----------------------------------------------------------------- timer
  const startTimer = useCallback(
    (sessionId: Id) => dispatch({ type: 'timer/start', sessionId, meta: meta() }),
    [],
  );
  const pauseTimer = useCallback(() => dispatch({ type: 'timer/pause', meta: meta() }), []);
  const resumeTimer = useCallback(() => dispatch({ type: 'timer/resume', meta: meta() }), []);
  const discardTimer = useCallback(() => dispatch({ type: 'timer/clear' }), []);
  const stopTimer = useCallback(() => {
    const timer = stateRef.current.timer;
    if (!timer) return;
    const minutes = Math.max(1, Math.round(timerElapsed(timer, Date.now()) / 60_000));
    dispatch({ type: 'timer/pause', meta: meta() });
    setDialog({ kind: 'complete-session', sessionId: timer.sessionId, minutes });
  }, []);

  const openDialog = useCallback((next: PlannerDialog) => setDialog(next), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  const hasSampleData = useMemo(
    () =>
      [state.sessions, state.events, state.subjects, state.milestones].some((list) =>
        list.some((item) => item.id.startsWith(SAMPLE_ID_PREFIX)),
      ),
    [state],
  );

  const value = useMemo<PlannerContextValue>(
    () => ({
      ready,
      state,
      today,
      courseData,
      lookup,
      hasSampleData,
      createSession,
      updateSession,
      deleteSession,
      startSession,
      completeSession,
      skipSession,
      reopenSession,
      createEvent,
      updateEvent,
      deleteEvent,
      createSubject,
      updateSubject,
      deleteSubject,
      createMilestone,
      updateMilestone,
      setMilestoneStatus,
      deleteMilestone,
      setTopicCompleted,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      discardTimer,
      dialog,
      openDialog,
      closeDialog,
    }),
    [
      ready,
      state,
      today,
      courseData,
      lookup,
      hasSampleData,
      createSession,
      updateSession,
      deleteSession,
      startSession,
      completeSession,
      skipSession,
      reopenSession,
      createEvent,
      updateEvent,
      deleteEvent,
      createSubject,
      updateSubject,
      deleteSubject,
      createMilestone,
      updateMilestone,
      setMilestoneStatus,
      deleteMilestone,
      setTopicCompleted,
      startTimer,
      pauseTimer,
      resumeTimer,
      stopTimer,
      discardTimer,
      dialog,
      openDialog,
      closeDialog,
    ],
  );

  return (
    <PlannerContext.Provider value={value}>
      {children}
      {ready && <PlannerDialogs />}
    </PlannerContext.Provider>
  );
}
