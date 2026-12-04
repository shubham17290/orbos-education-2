'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import type { z } from 'zod';
import type { AppError, Id, Result } from '@/types';
import { CourseFormDialog } from '../components/course-form-dialog';
import { ToastRegion } from '../components/toast-region';
import { createSampleState } from '../data/sample-data';
import { toCourseInput, toResourceInput, toSectionInput, toTopicInput } from '../lib/mappers';
import {
  courseFormSchema,
  resourceFormSchema,
  sectionFormSchema,
  topicFormSchema,
} from '../schemas';
import type { TopicStatus } from '../types';
import {
  CoursesContext,
  type CourseFormRequest,
  type CoursesContextValue,
  type Toast,
  type ToastTone,
} from './courses-context';
import { coursesReducer, type CoursesAction, type Direction } from './courses-reducer';
import '../courses.css';

function newId(): Id {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function meta() {
  return { eventId: newId(), now: new Date().toISOString() };
}

function validate<T>(schema: z.ZodType<T>, values: unknown): Result<T> {
  const parsed = schema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join('.') || 'form';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  const error: AppError = {
    code: 'VALIDATION',
    message: 'Please correct the highlighted fields.',
    fieldErrors,
  };
  return { ok: false, error };
}

/**
 * Session-scoped, in-memory course store.
 *
 * Mounted in the workspace layout so data survives client-side navigation
 * between the dashboard and course pages. A full page reload restores the
 * illustrative sample data — nothing is persisted.
 */
export function CoursesProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(coursesReducer, undefined, createSampleState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [formRequest, setFormRequest] = useState<CourseFormRequest | null>(null);
  const router = useRouter();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    setToasts((current) => [...current.slice(-2), { id: newId(), message, tone }]);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const run = useCallback((action: CoursesAction) => dispatch(action), []);

  const value = useMemo<CoursesContextValue>(() => {
    const findCourse = (id: Id) => stateRef.current.courses.find((course) => course.id === id);
    const titleOf = (collection: 'sections' | 'topics' | 'resources', id: Id) =>
      stateRef.current[collection].find((item) => item.id === id)?.title ?? 'Item';

    return {
      state,
      findCourse: (id) => state.courses.find((course) => course.id === id),

      createCourse(values) {
        const result = validate(courseFormSchema, values);
        if (!result.ok) return result;
        const id = newId();
        run({ type: 'course/create', id, input: toCourseInput(result.data), ...meta() });
        notify(`“${result.data.title}” was added to your courses.`);
        return { ok: true, data: { id } };
      },
      updateCourse(id, values) {
        const result = validate(courseFormSchema, values);
        if (!result.ok) return result;
        if (!findCourse(id))
          return {
            ok: false,
            error: { code: 'NOT_FOUND', message: 'This course no longer exists.' },
          };
        run({ type: 'course/update', id, input: toCourseInput(result.data), ...meta() });
        notify(`“${result.data.title}” was updated.`);
        return { ok: true, data: { id } };
      },
      archiveCourse(id) {
        const course = findCourse(id);
        if (!course) return;
        run({ type: 'course/archive', id, ...meta() });
        notify(
          `“${course.title}” was archived. Choose the Archived filter to find it again.`,
          'info',
        );
      },
      restoreCourse(id) {
        const course = findCourse(id);
        if (!course) return;
        run({ type: 'course/restore', id, ...meta() });
        notify(`“${course.title}” was restored.`);
      },
      deleteCourse(id) {
        const course = findCourse(id);
        if (!course) return;
        run({ type: 'course/delete', id });
        notify(`“${course.title}” was deleted.`, 'info');
      },

      createSection(courseId, values) {
        const result = validate(sectionFormSchema, values);
        if (!result.ok) return result;
        const id = newId();
        run({
          type: 'section/create',
          id,
          courseId,
          input: toSectionInput(result.data),
          ...meta(),
        });
        notify(`Section “${result.data.title}” was added.`);
        return { ok: true, data: { id } };
      },
      updateSection(id, values) {
        const result = validate(sectionFormSchema, values);
        if (!result.ok) return result;
        run({ type: 'section/update', id, input: toSectionInput(result.data), ...meta() });
        notify(`Section “${result.data.title}” was updated.`);
        return { ok: true, data: { id } };
      },
      deleteSection(id) {
        const title = titleOf('sections', id);
        run({ type: 'section/delete', id, ...meta() });
        notify(`Section “${title}” was deleted.`, 'info');
      },
      moveSection(id: Id, direction: Direction) {
        run({ type: 'section/move', id, direction, ...meta() });
      },

      createTopic(values) {
        const result = validate(topicFormSchema, values);
        if (!result.ok) return result;
        const id = newId();
        run({ type: 'topic/create', id, input: toTopicInput(result.data), ...meta() });
        notify(`Topic “${result.data.title}” was added.`);
        return { ok: true, data: { id } };
      },
      updateTopic(id, values) {
        const result = validate(topicFormSchema, values);
        if (!result.ok) return result;
        run({ type: 'topic/update', id, input: toTopicInput(result.data), ...meta() });
        notify(`Topic “${result.data.title}” was updated.`);
        return { ok: true, data: { id } };
      },
      setTopicStatus(id: Id, status: TopicStatus) {
        const title = titleOf('topics', id);
        run({ type: 'topic/set-status', id, status, ...meta() });
        notify(
          status === 'completed'
            ? `“${title}” marked as completed.`
            : status === 'in-progress'
              ? `“${title}” marked as in progress.`
              : `“${title}” marked as not started.`,
        );
      },
      deleteTopic(id) {
        const title = titleOf('topics', id);
        run({ type: 'topic/delete', id, ...meta() });
        notify(`Topic “${title}” was deleted.`, 'info');
      },
      moveTopic(id: Id, direction: Direction) {
        run({ type: 'topic/move', id, direction, ...meta() });
      },

      createResource(courseId, values) {
        const result = validate(resourceFormSchema, values);
        if (!result.ok) return result;
        const id = newId();
        run({
          type: 'resource/create',
          id,
          courseId,
          input: toResourceInput(result.data),
          ...meta(),
        });
        notify(`Resource “${result.data.title}” was added.`);
        return { ok: true, data: { id } };
      },
      updateResource(id, values) {
        const result = validate(resourceFormSchema, values);
        if (!result.ok) return result;
        run({ type: 'resource/update', id, input: toResourceInput(result.data), ...meta() });
        notify(`Resource “${result.data.title}” was updated.`);
        return { ok: true, data: { id } };
      },
      deleteResource(id) {
        const title = titleOf('resources', id);
        run({ type: 'resource/delete', id });
        notify(`Resource “${title}” was deleted.`, 'info');
      },

      openCourseForm: (request = {}) => setFormRequest(request),
      notify,
    };
  }, [state, run, notify]);

  return (
    <CoursesContext.Provider value={value}>
      {children}
      <CourseFormDialog
        request={formRequest}
        onClose={() => setFormRequest(null)}
        onCreated={(id) => {
          if (formRequest?.openAfterCreate) router.push(`/courses/${id}`);
        }}
      />
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </CoursesContext.Provider>
  );
}
