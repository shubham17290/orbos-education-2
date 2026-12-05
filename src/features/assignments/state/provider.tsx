'use client';
import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  useRef,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useCourses } from '@/features/courses';
import { useExaminations } from '@/features/exams';
import { usePlanner } from '@/features/planner';
import type { Result } from '@/types';
import { useCalendarSources } from '@/components/calendar/calendar-sources';
import { applyCommand, workReducer } from './reducer';
import { sampleWork } from '../data/sample';
import { reconcileLinks } from '../lib/links';
import { deadlines } from '../lib/derived';
import type { Command, WorkState } from '../types';
import '../assignments.css';
const Context = createContext<{
  state: WorkState;
  commit: (cmd: Command) => Result<{ id: string }>;
  message: string;
} | null>(null);
export function useWork() {
  const v = useContext(Context);
  if (!v) throw new Error('AssignmentsProvider is required');
  return v;
}
export function AssignmentsProvider({ children }: { children: ReactNode }) {
  const { state: courses } = useCourses();
  const { state: exams } = useExaminations();
  const planner = usePlanner();
  const { publish } = useCalendarSources();
  const [raw, dispatch] = useReducer(workReducer, undefined, sampleWork);
  const [message, setMessage] = useState('');
  const state = useMemo(
    () => reconcileLinks(raw, courses, exams, planner.state.sessions),
    [raw, courses, exams, planner.state.sessions],
  );
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const items = useMemo(
    () =>
      deadlines(state).map((d) => ({
        id: d.id,
        title: d.title,
        date: d.date,
        href: d.href,
        kind: d.kind,
        priority: d.priority,
        completed: d.done,
        courseId: d.courseId,
      })),
    [state],
  );
  useEffect(() => {
    publish('academic-work', items);
    return () => publish('academic-work', null);
  }, [publish, items]);
  function commit(cmd: Command): Result<{ id: string }> {
    if (cmd.type === 'save') {
      const r = cmd.record;
      const invalid = (message: string): Result<{ id: string }> => ({
        ok: false,
        error: { code: 'VALIDATION', message },
      });
      if ('courseId' in r) {
        if (r.courseId && !courses.courses.some((c) => c.id === r.courseId))
          return invalid('Choose an existing course.');
        if (
          r.subjectId &&
          !courses.sections.some((s) => s.id === r.subjectId && s.courseId === r.courseId)
        )
          return invalid('Choose a subject from the linked course.');
        if (
          r.topicId &&
          !courses.topics.some(
            (t) =>
              t.id === r.topicId &&
              t.courseId === r.courseId &&
              (!r.subjectId || t.sectionId === r.subjectId),
          )
        )
          return invalid('Choose a topic from the linked subject/course.');
      }
      if ('examId' in r) {
        if (r.examId && !exams.examinations.some((e) => e.id === r.examId))
          return invalid('Choose an existing examination.');
        if (
          r.syllabusTopicId &&
          !exams.nodes.some(
            (n) => n.id === r.syllabusTopicId && n.examId === r.examId && n.kind === 'topic',
          )
        )
          return invalid('Choose a syllabus topic from the linked examination.');
      }
      if (
        'studySessionIds' in r &&
        r.studySessionIds.some((id) => !planner.state.sessions.some((s) => s.id === id))
      )
        return invalid('Choose existing planner sessions.');
      if ('courseResourceId' in r && r.courseResourceId) {
        const owner = (r.ownerType === 'assignment' ? state.assignments : state.projects).find(
          (w) => w.id === r.ownerId,
        );
        if (
          !courses.resources.some(
            (c) => c.id === r.courseResourceId && c.courseId === owner?.courseId,
          )
        )
          return invalid('Choose a resource from the owner’s course.');
      }
    }
    const result = applyCommand(latest.current, cmd, new Date().toISOString(), crypto.randomUUID());
    if (!result.ok) return result;
    latest.current = result.data;
    dispatch(result.data);
    setMessage(
      cmd.type === 'delete'
        ? 'Record deleted for this session.'
        : 'Workspace updated for this session only.',
    );
    return {
      ok: true,
      data: {
        id: cmd.type === 'save' ? cmd.record.id : cmd.type === 'duplicate' ? cmd.newId : cmd.id,
      },
    };
  }
  return (
    <Context.Provider value={{ state, commit, message }}>
      {children}
      <div className="aw-announcement" role="status" aria-live="polite">
        {message}
      </div>
    </Context.Provider>
  );
}
