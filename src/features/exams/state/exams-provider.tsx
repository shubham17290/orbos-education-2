'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useCourses } from '@/features/courses';
import type { Result } from '@/types';
import { createExamSampleState } from '../data/sample-data';
import { applyExamCommand, examsReducer } from './exams-reducer';
import {
  examinationMilestones,
  schedulePreparation,
  type ExaminationPlannerAdapter,
  type PreparationRequest,
} from '../integrations/planner';
import type { ExamCommand, ExamsState } from '../types';
import '../exams.css';
import { reconcileLearningLinks } from '../lib/course-links';

interface ExamsContextValue {
  state: ExamsState;
  commit: (command: ExamCommand) => Result<{ id: string }>;
  message: string;
  planner: ExaminationPlannerAdapter | null;
  schedule: (request: PreparationRequest) => Result<{ id: string }>;
}
const Context = createContext<ExamsContextValue | null>(null);
export function useExaminations() {
  const value = useContext(Context);
  if (!value) throw new Error('ExaminationsProvider is required.');
  return value;
}
export function ExaminationsProvider({
  children,
  planner = null,
}: {
  children: ReactNode;
  planner?: ExaminationPlannerAdapter | null;
}) {
  const { state: courses } = useCourses();
  const [raw, dispatch] = useReducer(examsReducer, undefined, createExamSampleState);
  const [message, setMessage] = useState('');
  const state = useMemo(() => reconcileLearningLinks(raw, courses), [raw, courses]);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  useEffect(() => {
    planner?.syncMilestones(examinationMilestones(state));
  }, [planner, state]);
  function commit(command: ExamCommand): Result<{ id: string }> {
    if (command.type === 'save' && command.table === 'nodes') {
      const node = command.record;
      if (
        (node.courseId && !courses.courses.some((c) => c.id === node.courseId)) ||
        (node.learningTopicId &&
          !courses.topics.some(
            (t) => t.id === node.learningTopicId && t.courseId === node.courseId,
          )) ||
        node.resourceIds.some(
          (id) => !courses.resources.some((r) => r.id === id && r.courseId === node.courseId),
        )
      )
        return {
          ok: false,
          error: {
            code: 'VALIDATION',
            message: 'Choose existing resources and a learning topic from the linked course.',
          },
        };
    }
    const result = applyExamCommand(latest.current, command, {
      eventId: crypto.randomUUID(),
      now: new Date().toISOString(),
    });
    if (!result.ok) return result;
    latest.current = result.data;
    dispatch(result.data);
    const id = command.type === 'save' ? command.record.id : command.id;
    setMessage(
      command.type === 'delete'
        ? 'Record deleted. Related records were cleaned up.'
        : command.type === 'move'
          ? 'Syllabus order updated.'
          : 'Changes saved for this session only.',
    );
    return { ok: true, data: { id } };
  }
  function schedule(request: PreparationRequest) {
    return schedulePreparation(latest.current, planner, request);
  }
  return (
    <Context.Provider value={{ state, commit, message, planner, schedule }}>
      {children}
      <div className="em-announcement" role="status" aria-live="polite">
        {message}
      </div>
    </Context.Provider>
  );
}
