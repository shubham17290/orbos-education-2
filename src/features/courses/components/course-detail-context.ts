'use client';

import { createContext, useContext } from 'react';
import type { Id } from '@/types';
import type { CourseTab } from '../hooks/use-hash-tab';
import type { Course } from '../types';

/** Dialog launchers shared by the course detail tabs (avoids prop drilling). */
export interface CourseDetailActions {
  course: Course;
  readOnly: boolean;
  addSection: () => void;
  editSection: (id: Id) => void;
  deleteSection: (id: Id) => void;
  addTopic: (sectionId: Id) => void;
  editTopic: (id: Id) => void;
  deleteTopic: (id: Id) => void;
  addResource: (topicId?: Id) => void;
  editResource: (id: Id) => void;
  deleteResource: (id: Id) => void;
  showTab: (tab: CourseTab) => void;
}

export const CourseDetailContext = createContext<CourseDetailActions | null>(null);

export function useCourseDetail(): CourseDetailActions {
  const value = useContext(CourseDetailContext);
  if (!value) throw new Error('useCourseDetail must be used within the course detail page.');
  return value;
}
