'use client';

import { createContext, useContext } from 'react';
import type { Id, Result } from '@/types';
import type {
  CourseFormValues,
  ResourceFormValues,
  SectionFormValues,
  TopicFormValues,
} from '../schemas';
import type { Course, CoursesState, TopicStatus } from '../types';
import type { Direction } from './courses-reducer';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface CourseFormRequest {
  /** Edit an existing course; omit to create. */
  courseId?: Id;
  /** Navigate to the new course after creation (used from the dashboard). */
  openAfterCreate?: boolean;
}

export interface CoursesContextValue {
  state: CoursesState;

  createCourse: (values: CourseFormValues) => Result<{ id: Id }>;
  updateCourse: (id: Id, values: CourseFormValues) => Result<{ id: Id }>;
  archiveCourse: (id: Id) => void;
  restoreCourse: (id: Id) => void;
  deleteCourse: (id: Id) => void;

  createSection: (courseId: Id, values: SectionFormValues) => Result<{ id: Id }>;
  updateSection: (id: Id, values: SectionFormValues) => Result<{ id: Id }>;
  deleteSection: (id: Id) => void;
  moveSection: (id: Id, direction: Direction) => void;

  createTopic: (values: TopicFormValues) => Result<{ id: Id }>;
  updateTopic: (id: Id, values: TopicFormValues) => Result<{ id: Id }>;
  setTopicStatus: (id: Id, status: TopicStatus) => void;
  deleteTopic: (id: Id) => void;
  moveTopic: (id: Id, direction: Direction) => void;

  createResource: (courseId: Id, values: ResourceFormValues) => Result<{ id: Id }>;
  updateResource: (id: Id, values: ResourceFormValues) => Result<{ id: Id }>;
  deleteResource: (id: Id) => void;

  /** Open the shared create/edit course dialog. */
  openCourseForm: (request?: CourseFormRequest) => void;
  /** Announce feedback through the polite live region. */
  notify: (message: string, tone?: ToastTone) => void;
  findCourse: (id: Id) => Course | undefined;
}

export const CoursesContext = createContext<CoursesContextValue | null>(null);

export function useCourses(): CoursesContextValue {
  const value = useContext(CoursesContext);
  if (!value) throw new Error('useCourses must be used within <CoursesProvider>.');
  return value;
}
