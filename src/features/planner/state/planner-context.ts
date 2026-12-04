'use client';

import { createContext, useContext } from 'react';
import type { Course, CourseSection, CoursesState, Topic } from '@/features/courses';
import type { Id, Result } from '@/types';
import type { SessionDefaults } from '../lib/mappers';
import type { SubjectProgress } from '../lib/subjects';
import type {
  EventFormValues,
  MilestoneFormValues,
  SessionFormValues,
  SubjectFormValues,
} from '../schemas';
import type { MilestoneStatus, PlannerState, Subject } from '../types';

export type DeleteTarget =
  | { kind: 'session'; id: Id }
  | { kind: 'event'; id: Id }
  | { kind: 'subject'; id: Id }
  | { kind: 'milestone'; id: Id };

/** The one planner dialog currently open (dialogs replace each other, never stack). */
export type PlannerDialog =
  | { kind: 'session-form'; sessionId?: Id; defaults?: Partial<SessionDefaults> }
  | { kind: 'event-form'; eventId?: Id; date?: string; courseId?: Id; subjectId?: Id }
  | { kind: 'subject-form'; subjectId?: Id; courseId?: Id }
  | { kind: 'milestone-form'; milestoneId?: Id; courseId?: Id; subjectId?: Id }
  | { kind: 'session-details'; sessionId: Id }
  | { kind: 'event-details'; eventId: Id }
  | { kind: 'subject-details'; subjectId: Id }
  | { kind: 'milestone-details'; milestoneId: Id }
  | { kind: 'complete-session'; sessionId: Id; minutes?: number }
  | { kind: 'confirm-delete'; target: DeleteTarget };

export interface PlannerLookup {
  course: (id: Id | null) => Course | undefined;
  section: (id: Id | null) => CourseSection | undefined;
  topic: (id: Id | null) => Topic | undefined;
  subject: (id: Id | null) => Subject | undefined;
  subjectProgress: (subject: Subject) => SubjectProgress;
}

export interface PlannerContextValue {
  /** False until the client has seeded the planner for the viewer's local date. */
  ready: boolean;
  state: PlannerState;
  /** The viewer's local calendar date (refreshed every minute). */
  today: string;
  /** Read-only view of the shared Phase 02 course store. */
  courseData: CoursesState;
  lookup: PlannerLookup;
  hasSampleData: boolean;

  createSession: (values: SessionFormValues) => Result<{ id: Id }>;
  updateSession: (id: Id, values: SessionFormValues) => Result<{ id: Id }>;
  deleteSession: (id: Id) => void;
  startSession: (id: Id) => void;
  /** Completes a session; optionally marks its Phase 02 topic as completed too. */
  completeSession: (
    id: Id,
    actualMinutes: number,
    options?: { completeTopic?: boolean },
  ) => Result<{ id: Id }>;
  skipSession: (id: Id) => void;
  reopenSession: (id: Id) => void;

  createEvent: (values: EventFormValues) => Result<{ id: Id }>;
  updateEvent: (id: Id, values: EventFormValues) => Result<{ id: Id }>;
  deleteEvent: (id: Id) => void;

  createSubject: (values: SubjectFormValues) => Result<{ id: Id }>;
  updateSubject: (id: Id, values: SubjectFormValues) => Result<{ id: Id }>;
  deleteSubject: (id: Id) => void;

  createMilestone: (values: MilestoneFormValues) => Result<{ id: Id }>;
  updateMilestone: (id: Id, values: MilestoneFormValues) => Result<{ id: Id }>;
  setMilestoneStatus: (id: Id, status: MilestoneStatus) => void;
  deleteMilestone: (id: Id) => void;

  /** Mark a Phase 02 topic complete / incomplete in the shared course store. */
  setTopicCompleted: (topicId: Id, completed: boolean) => void;

  startTimer: (sessionId: Id) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  /** Stops the stopwatch and opens the completion dialog with the elapsed minutes. */
  stopTimer: () => void;
  discardTimer: () => void;

  dialog: PlannerDialog | null;
  openDialog: (dialog: PlannerDialog) => void;
  closeDialog: () => void;
}

export const PlannerContext = createContext<PlannerContextValue | null>(null);

export function usePlanner(): PlannerContextValue {
  const value = useContext(PlannerContext);
  if (!value) throw new Error('usePlanner must be used within <PlannerProvider>.');
  return value;
}
