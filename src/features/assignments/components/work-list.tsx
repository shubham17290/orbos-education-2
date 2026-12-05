'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ProgressBar } from '@/components/ui/primitives';
import { useCourses } from '@/features/courses';
import { useWork } from '../state/provider';
import type { Assignment, OwnerType, Project } from '../types';
import { ASSIGNMENT_STATUSES, PROJECT_STATUSES } from '../schemas';
import {
  assignmentDone,
  assignmentOverdue,
  dayDifference,
  label,
  progress,
  workHref,
} from '../lib/derived';
import { useWorkActions } from './actions';
import { Add, Blank, Heading, Status, displayDate, useWorkToday } from './shared';
export function WorkList({
  type,
  completedOnly = false,
}: {
  type: OwnerType;
  completedOnly?: boolean;
}) {
  const { state, commit } = useWork();
  const { state: courses } = useCourses();
  const { edit, remove, report } = useWorkActions();
  const today = useWorkToday();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [subject, setSubject] = useState('all');
  const [deadline, setDeadline] = useState('all');
  const rows = (type === 'assignment' ? state.assignments : state.projects).filter(
    (w) =>
      (!completedOnly ||
        (type === 'assignment' ? assignmentDone(w as Assignment) : w.status === 'completed')) &&
      `${w.title} ${w.description}`.toLowerCase().includes(query.toLowerCase()) &&
      (status === 'all' ||
        (status === 'overdue' &&
          type === 'assignment' &&
          assignmentOverdue(w as Assignment, today)) ||
        w.status === status) &&
      (subject === 'all' || w.subjectId === subject) &&
      (deadline === 'all' ||
        (deadline === 'undated' && !w.dueDate) ||
        (!!w.dueDate &&
          !!today &&
          ((deadline === 'overdue' &&
            w.dueDate < today &&
            !(type === 'assignment'
              ? assignmentDone(w as Assignment)
              : ['completed', 'archived'].includes(w.status))) ||
            (deadline === 'today' && w.dueDate === today) ||
            (deadline === 'week' &&
              dayDifference(w.dueDate, today) >= 0 &&
              dayDifference(w.dueDate, today) <= 7)))),
  );
  function archive(w: Project) {
    const r = commit({
      type: 'save',
      table: 'projects',
      record: {
        ...w,
        status: w.status === 'archived' ? 'planning' : 'archived',
        updatedAt: new Date().toISOString(),
      },
    });
    if (!r.ok) report(r.error.message);
  }
  return (
    <section>
      <Heading
        title={
          completedOnly
            ? type === 'assignment'
              ? 'Completed assignments'
              : 'Completed projects'
            : type === 'assignment'
              ? 'My Assignments'
              : 'Projects'
        }
        description={
          type === 'assignment'
            ? 'Keep instructions, tasks and submission records together.'
            : 'Turn objectives into manageable tasks and track real progress.'
        }
        action={
          !completedOnly && (
            <Add
              onClick={() => edit({ table: type === 'assignment' ? 'assignments' : 'projects' })}
            >
              Create {type === 'assignment' ? 'Assignment' : 'Project'}
            </Add>
          )
        }
      />
      <div className="aw-filters">
        <label>
          Search {type === 'assignment' ? 'assignments' : 'projects'}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          {label(type)} status filter
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            {(type === 'assignment' ? [...ASSIGNMENT_STATUSES, 'overdue'] : PROJECT_STATUSES).map(
              (s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ),
            )}
          </select>
        </label>
        <label>
          {label(type)} subject filter
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="all">All subjects</option>
            {courses.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} · {courses.courses.find((c) => c.id === s.courseId)?.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          {label(type)} deadline filter
          <select value={deadline} onChange={(e) => setDeadline(e.target.value)}>
            {['all', 'today', 'week', 'overdue', 'undated'].map((d) => (
              <option key={d} value={d}>
                {d === 'week' ? 'Next 7 days' : label(d)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {rows.length ? (
        <div className="aw-work-grid">
          {rows.map((w) => {
            const p = progress(state, type, w.id);
            const overdue =
              type === 'assignment'
                ? assignmentOverdue(w as Assignment, today)
                : !!today &&
                  !!w.dueDate &&
                  w.dueDate < today &&
                  !['completed', 'archived'].includes(w.status);
            return (
              <article className="aw-work-card" key={w.id}>
                <div className="aw-card-heading">
                  <p className="aw-kicker">
                    {label(w.category)} · {w.origin === 'sample' ? 'Sample' : 'This session'}
                  </p>
                  <Status value={overdue ? 'overdue' : w.status} />
                </div>
                <h3>
                  <Link href={workHref(type, w.id)}>{w.title}</Link>
                </h3>
                <p>{w.description || 'Add a description to give this work context.'}</p>
                <p className="aw-meta">
                  {courses.courses.find((c) => c.id === w.courseId)?.title ?? 'No course linked'} ·{' '}
                  {label(w.priority)} priority
                </p>
                <div className="aw-progress-label">
                  <span>
                    {p.completed}/{p.total} leaf tasks
                  </span>
                  <strong>{p.percent}%</strong>
                </div>
                <ProgressBar value={p.percent} label={`${w.title} task progress`} />
                <div className="aw-card-date">
                  <span>Due {displayDate(w.dueDate)}</span>
                  <span>{label(w.status)}</span>
                </div>
                <div className="aw-actions">
                  <Link className="button primary" href={workHref(type, w.id)}>
                    View {type}
                  </Link>
                  <button
                    className="button secondary"
                    onClick={() =>
                      edit({ table: type === 'assignment' ? 'assignments' : 'projects', id: w.id })
                    }
                  >
                    Edit {type}
                  </button>
                  {type === 'assignment' ? (
                    <button
                      className="button secondary"
                      onClick={() => {
                        const result = commit({
                          type: 'duplicate',
                          id: w.id,
                          newId: crypto.randomUUID(),
                        });
                        if (!result.ok) report(result.error.message);
                      }}
                    >
                      Duplicate
                    </button>
                  ) : (
                    <button className="button secondary" onClick={() => archive(w as Project)}>
                      {w.status === 'archived' ? 'Restore' : 'Archive'}
                    </button>
                  )}
                  <button
                    className="button aw-danger"
                    onClick={() =>
                      remove(type === 'assignment' ? 'assignments' : 'projects', w.id, w.title)
                    }
                  >
                    Delete {type}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Blank
          title={`No ${type === 'assignment' ? 'assignments' : 'projects'} in this view`}
          description="Create work or adjust the search and filters."
        />
      )}
    </section>
  );
}
