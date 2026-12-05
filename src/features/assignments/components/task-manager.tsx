'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePlanner } from '@/features/planner';
import { useWork } from '../state/provider';
import type { OwnerType, Task } from '../types';
import { PRIORITIES, TASK_STATUSES } from '../schemas';
import { label, taskOverdue, workHref } from '../lib/derived';
import { useWorkActions } from './actions';
import { Add, Blank, Heading, Status, displayDate, useWorkToday } from './shared';
export function TaskManager({
  ownerType,
  ownerId,
  readOnly = false,
}: {
  ownerType?: OwnerType;
  ownerId?: string;
  readOnly?: boolean;
}) {
  const { state, commit } = useWork();
  const actions = useWorkActions();
  const planner = usePlanner();
  const today = useWorkToday();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [view, setView] = useState('list');
  const [group, setGroup] = useState('status');
  const all = state.tasks.filter(
    (t) => !ownerId || (t.ownerId === ownerId && t.ownerType === ownerType),
  );
  const shown = all.filter(
    (t) =>
      t.title.toLowerCase().includes(query.toLowerCase()) &&
      (status === 'all' || t.status === status) &&
      (priority === 'all' || t.priority === priority),
  );
  const groupKey = (t: Task) =>
    group === 'priority'
      ? t.priority
      : group === 'deadline'
        ? taskOverdue(t, today)
          ? 'overdue'
          : t.dueDate === today
            ? 'due-today'
            : t.dueDate
              ? 'upcoming'
              : 'undated'
        : t.status;
  const keys =
    group === 'priority'
      ? [...PRIORITIES]
      : group === 'deadline'
        ? ['overdue', 'due-today', 'upcoming', 'undated']
        : [...TASK_STATUSES];
  function update(t: Task, patch: Partial<Task>) {
    const next = { ...t, ...patch, updatedAt: new Date().toISOString() };
    next.completedAt =
      next.status === 'completed' ? (t.completedAt ?? new Date().toISOString()) : null;
    const result = commit({ type: 'save', table: 'tasks', record: next });
    if (!result.ok) actions.report(result.error.message);
  }
  function card(t: Task) {
    const parent = (t.ownerType === 'assignment' ? state.assignments : state.projects).find(
      (w) => w.id === t.ownerId,
    );
    const locked = readOnly || parent?.status === 'archived';
    const children = state.tasks.filter((c) => c.parentTaskId === t.id);
    return (
      <article className="aw-task" key={t.id} aria-label={t.title}>
        <div className="aw-card-heading">
          <div>
            <p className="aw-kicker">
              {t.parentTaskId ? 'Subtask' : 'Task'} · {label(t.priority)} priority
            </p>
            <h3>{t.title}</h3>
          </div>
          <Status value={taskOverdue(t, today) ? 'overdue' : t.status} />
        </div>
        <p className="aw-meta">
          <Link href={workHref(t.ownerType, t.ownerId)}>{parent?.title ?? 'Removed parent'}</Link>
          {t.parentTaskId && <> / {state.tasks.find((p) => p.id === t.parentTaskId)?.title}</>}
        </p>
        <p>{t.description || 'No description recorded.'}</p>
        <div className="aw-facts">
          <span>Due {displayDate(t.dueDate)}</span>
          <span>
            {t.actualMinutes ?? '—'} / {t.estimatedMinutes ?? '—'} min actual / estimated
          </span>
          {children.length > 0 && (
            <span>
              {children.filter((c) => c.status === 'completed').length}/{children.length} subtasks
              completed
            </span>
          )}
          {t.completedAt && <span>Completed {new Date(t.completedAt).toLocaleDateString()}</span>}
        </div>
        <div className="aw-task-controls">
          <label>
            Status
            <select
              aria-label={`Status for ${t.title}`}
              disabled={locked}
              value={t.status}
              onChange={(e) => update(t, { status: e.target.value as Task['status'] })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select
              aria-label={`Priority for ${t.title}`}
              disabled={locked}
              value={t.priority}
              onChange={(e) => update(t, { priority: e.target.value as Task['priority'] })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {label(p)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {t.notes && <p className="aw-preserve">{t.notes}</p>}
        {t.examId && (
          <Link className="text-action" href={`/examinations/${t.examId}`}>
            Linked examination preparation →
          </Link>
        )}
        <div className="aw-linked-sessions">
          {t.studySessionIds.map((id) => {
            const s = planner.state.sessions.find((s) => s.id === id);
            return s ? (
              <p key={id}>
                <Link href="/planner/sessions">
                  {s.title} · {s.date} · {label(s.status)}
                </Link>
              </p>
            ) : null;
          })}
        </div>
        {!locked && (
          <div className="aw-actions">
            <button
              className="button secondary"
              onClick={() => actions.edit({ table: 'tasks', id: t.id })}
            >
              Edit task
            </button>
            <button
              className="button secondary"
              onClick={() =>
                actions.edit({
                  table: 'tasks',
                  ownerType: t.ownerType,
                  ownerId: t.ownerId,
                  parentTaskId: t.id,
                })
              }
            >
              Add subtask
            </button>
            <button
              className="button secondary"
              onClick={() =>
                update(t, { status: t.status === 'completed' ? 'to-do' : 'completed' })
              }
            >
              {t.status === 'completed' ? 'Reopen task' : 'Complete task'}
            </button>
            <button
              className="button secondary"
              onClick={() =>
                planner.openDialog({
                  kind: 'session-form',
                  defaults: {
                    date: t.dueDate ?? today,
                    courseId: parent?.courseId ?? undefined,
                    topicId: parent?.topicId ?? undefined,
                  },
                })
              }
            >
              Plan study session
            </button>
            <button
              className="button aw-danger"
              onClick={() => actions.remove('tasks', t.id, t.title)}
            >
              Delete task
            </button>
          </div>
        )}
      </article>
    );
  }
  return (
    <section>
      <Heading
        title="Tasks & subtasks"
        description="Leaf-task completion drives progress. Completing a parent requires its subtasks to be complete; reopening it reopens completed descendants. Plan sessions with the existing planner, then link them in Edit task."
        action={
          !readOnly &&
          state.assignments.length + state.projects.length > 0 && (
            <Add onClick={() => actions.edit({ table: 'tasks', ownerType, ownerId })}>
              Create Task
            </Add>
          )
        }
      />
      <div className="aw-filters">
        <label>
          Search tasks
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          Task status filter
          <select
            aria-label="Task status filter"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Task priority filter
          <select
            aria-label="Task priority filter"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {label(p)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Task view
          <select aria-label="Task view" value={view} onChange={(e) => setView(e.target.value)}>
            <option value="list">List View</option>
            <option value="kanban">Kanban View</option>
          </select>
        </label>
        <label>
          Group tasks by
          <select
            aria-label="Group tasks by"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            <option value="status">Status</option>
            <option value="priority">Priority</option>
            <option value="deadline">Deadline</option>
          </select>
        </label>
      </div>
      {shown.length ? (
        <div className={view === 'kanban' ? 'aw-board' : 'aw-task-groups'}>
          {keys.map((key) => {
            const tasks = shown.filter((t) => groupKey(t) === key);
            if (!tasks.length && view !== 'kanban') return null;
            return (
              <section className="aw-task-group" key={key} aria-label={`${label(key)} tasks`}>
                <h3>
                  {label(key)} <span>{tasks.length}</span>
                </h3>
                {tasks.length ? (
                  tasks.map(card)
                ) : (
                  <p className="aw-muted">No tasks in this column.</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <Blank
          title="No tasks in this view"
          description="Create a task or adjust the search and filters."
        />
      )}
    </section>
  );
}
