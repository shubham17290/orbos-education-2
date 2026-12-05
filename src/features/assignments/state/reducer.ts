import type { Result } from '@/types';
import {
  assignmentSchema,
  projectSchema,
  taskSchema,
  submissionSchema,
  resourceSchema,
} from '../schemas';
import type { Command, OwnerType, Task, WorkState } from '../types';
import { latestSubmission, progress } from '../lib/derived';
const schemas = {
  assignments: assignmentSchema,
  projects: projectSchema,
  tasks: taskSchema,
  submissions: submissionSchema,
  resources: resourceSchema,
};
const fail = (message: string): Result<WorkState> => ({
  ok: false,
  error: { code: 'VALIDATION', message },
});
export function descendants(tasks: Task[], id: string) {
  const ids = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const t of tasks)
      if (t.parentTaskId && ids.has(t.parentTaskId) && !ids.has(t.id)) {
        ids.add(t.id);
        changed = true;
      }
  }
  return ids;
}
export function applyCommand(
  state: WorkState,
  cmd: Command,
  now: string,
  eventId: string,
): Result<WorkState> {
  let next: WorkState = { ...state };
  let ownerType: OwnerType;
  let ownerId: string;
  let message: string;
  if (cmd.type === 'duplicate') {
    const a = state.assignments.find((a) => a.id === cmd.id);
    if (!a) return fail('Assignment not found.');
    if (state.assignments.some((a) => a.id === cmd.newId) || !cmd.newId)
      return fail('Choose a unique identifier.');
    const record = {
      ...a,
      id: cmd.newId,
      title: `${a.title.slice(0, 130)} (copy)`,
      status: 'not-started' as const,
      createdAt: now,
      updatedAt: now,
      origin: 'session' as const,
    };
    next.assignments = [...state.assignments, record];
    ownerType = 'assignment';
    ownerId = record.id;
    message = 'Duplicated assignment (configuration only)';
  } else if (cmd.type === 'delete') {
    const record = state[cmd.table].find((r) => r.id === cmd.id);
    if (!record) return fail('This record no longer exists.');
    ownerType =
      cmd.table === 'assignments'
        ? 'assignment'
        : cmd.table === 'projects'
          ? 'project'
          : 'assignmentId' in record
            ? 'assignment'
            : 'ownerType' in record
              ? record.ownerType
              : 'assignment';
    ownerId =
      cmd.table === 'assignments' || cmd.table === 'projects'
        ? record.id
        : 'assignmentId' in record
          ? record.assignmentId
          : 'ownerId' in record
            ? record.ownerId
            : '';
    if (
      ownerType === 'project' &&
      cmd.table !== 'projects' &&
      state.projects.find((p) => p.id === ownerId)?.status === 'archived'
    )
      return fail('Restore the project before changing its records.');
    if (cmd.table === 'assignments' || cmd.table === 'projects') {
      next = {
        ...state,
        [cmd.table]: state[cmd.table].filter((w) => w.id !== record.id),
        tasks: state.tasks.filter((t) => !(t.ownerType === ownerType && t.ownerId === ownerId)),
        resources: state.resources.filter(
          (r) => !(r.ownerType === ownerType && r.ownerId === ownerId),
        ),
        submissions:
          ownerType === 'assignment'
            ? state.submissions.filter((s) => s.assignmentId !== ownerId)
            : state.submissions,
        activities: state.activities.filter(
          (a) => !(a.ownerType === ownerType && a.ownerId === ownerId),
        ),
      };
    } else if (cmd.table === 'tasks') {
      const ids = descendants(state.tasks, record.id);
      next.tasks = state.tasks.filter((t) => !ids.has(t.id));
    } else next = { ...state, [cmd.table]: state[cmd.table].filter((r) => r.id !== record.id) };
    message = 'Deleted record and owned dependants';
  } else {
    const parsed = schemas[cmd.table].safeParse(cmd.record);
    if (!parsed.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const i of parsed.error.issues)
        (fieldErrors[i.path.join('.') || 'form'] ??= []).push(i.message);
      return {
        ok: false,
        error: {
          code: 'VALIDATION',
          message: 'Please correct the highlighted fields.',
          fieldErrors,
        },
      };
    }
    const record = { ...parsed.data, origin: 'session' as const, updatedAt: now };
    const existing = state[cmd.table].find((r) => r.id === record.id);
    ownerType =
      cmd.table === 'assignments'
        ? 'assignment'
        : cmd.table === 'projects'
          ? 'project'
          : 'assignmentId' in record
            ? 'assignment'
            : 'ownerType' in record
              ? record.ownerType
              : 'assignment';
    ownerId = ['assignments', 'projects'].includes(cmd.table)
      ? record.id
      : 'assignmentId' in record
        ? record.assignmentId
        : 'ownerId' in record
          ? record.ownerId
          : '';
    if (existing) {
      if (
        'ownerId' in existing &&
        'ownerId' in record &&
        (existing.ownerId !== record.ownerId || existing.ownerType !== record.ownerType)
      )
        return fail('A record cannot move to another owner.');
      if (
        'assignmentId' in existing &&
        'assignmentId' in record &&
        existing.assignmentId !== record.assignmentId
      )
        return fail('A submission cannot move to another assignment.');
    }
    const owner = (ownerType === 'assignment' ? state.assignments : state.projects).find(
      (w) => w.id === ownerId,
    );
    if (!['assignments', 'projects'].includes(cmd.table) && !owner)
      return fail('Choose an existing assignment or project.');
    if (ownerType === 'project' && cmd.table !== 'projects' && owner?.status === 'archived')
      return fail('Restore the project before changing its records.');
    if (cmd.table === 'tasks') {
      const t = record as Task;
      const parent = state.tasks.find((p) => p.id === t.parentTaskId);
      if (
        t.parentTaskId &&
        (!parent ||
          parent.ownerType !== t.ownerType ||
          parent.ownerId !== t.ownerId ||
          descendants(state.tasks, t.id).has(parent.id))
      )
        return fail('Subtasks need a same-owner parent and cannot create a cycle.');
      if (existing && 'parentTaskId' in existing && existing.parentTaskId !== t.parentTaskId)
        return fail('Task ancestry cannot change after creation.');
      if (
        t.status === 'completed' &&
        state.tasks.some((c) => c.parentTaskId === t.id && c.status !== 'completed')
      )
        return fail('Complete the subtasks before completing this task.');
    }
    if (
      cmd.table === 'assignments' &&
      'status' in record &&
      ['submitted', 'evaluated'].includes(record.status)
    ) {
      const s = latestSubmission(state, record.id);
      if (
        !s ||
        !['submitted', 'under-evaluation', 'evaluated'].includes(s.status) ||
        (record.status === 'evaluated' && s.status !== 'evaluated')
      )
        return fail('Use the submission workflow to record a submitted or evaluated assignment.');
    }
    if (cmd.table === 'projects' && 'status' in record && record.status === 'completed') {
      const p = progress(state, 'project', record.id);
      if (!p.total || p.completed !== p.total)
        return fail('Complete all project task leaves before marking the project completed.');
    }
    next = {
      ...state,
      [cmd.table]: existing
        ? state[cmd.table].map((r) => (r.id === record.id ? record : r))
        : [...state[cmd.table], record],
    };
    message = `${existing ? 'Updated' : 'Created'} ${cmd.table === 'tasks' ? 'task' : cmd.table === 'submissions' ? 'submission' : cmd.table === 'resources' ? 'resource' : ownerType}`;
  }
  // Reopening an aggregate task also reopens its completed descendants, so the
  // explicit Reopen action cannot immediately be undone by the roll-up below.
  if (
    cmd.type === 'save' &&
    cmd.table === 'tasks' &&
    cmd.record.status !== 'completed' &&
    state.tasks.find((t) => t.id === cmd.record.id)?.status === 'completed'
  ) {
    const ids = descendants(state.tasks, cmd.record.id);
    next = {
      ...next,
      tasks: next.tasks.map((t) =>
        ids.has(t.id) && t.id !== cmd.record.id && t.status === 'completed'
          ? { ...t, status: 'to-do', completedAt: null, updatedAt: now, origin: 'session' }
          : t,
      ),
    };
  }
  // Roll up child completion without counting parent tasks twice. Reopen ancestors when needed.
  for (let i = 0; i < next.tasks.length; i++) {
    let changed = false;
    next = {
      ...next,
      tasks: next.tasks.map((t) => {
        const children = next.tasks.filter((c) => c.parentTaskId === t.id);
        if (!children.length) return t;
        const all = children.every((c) => c.status === 'completed');
        if (all && t.status !== 'completed') {
          changed = true;
          return { ...t, status: 'completed', completedAt: now };
        }
        if (!all && t.status === 'completed') {
          changed = true;
          return { ...t, status: 'in-progress', completedAt: null };
        }
        return t;
      }),
    };
    if (!changed) break;
  }
  next = {
    ...next,
    assignments: next.assignments.map((a) => {
      const s = latestSubmission(next, a.id);
      if (s) {
        const status =
          s.status === 'evaluated'
            ? 'evaluated'
            : s.status === 'submitted' || s.status === 'under-evaluation'
              ? 'submitted'
              : s.status === 'resubmission-required'
                ? 'in-progress'
                : a.status === 'submitted' || a.status === 'evaluated'
                  ? 'in-progress'
                  : a.status;
        return { ...a, status };
      }
      if (a.status === 'submitted' || a.status === 'evaluated')
        return { ...a, status: 'in-progress' };
      const p = progress(next, 'assignment', a.id);
      return p.total && p.completed === p.total
        ? { ...a, status: 'completed' }
        : p.total && a.status === 'completed'
          ? { ...a, status: 'in-progress' }
          : a;
    }),
    projects: next.projects.map((p) =>
      p.status === 'completed' && progress(next, 'project', p.id).percent !== 100
        ? { ...p, status: 'in-progress' }
        : p,
    ),
  };
  if (
    !(ownerType === 'assignment' ? next.assignments : next.projects).some((w) => w.id === ownerId)
  )
    return { ok: true, data: next };
  const at = { id: eventId, ownerType, ownerId, at: now, origin: 'session' as const };
  const events = [{ ...at, message }, ...next.activities];
  if (
    ownerType === 'project' &&
    progress(state, ownerType, ownerId).percent !== progress(next, ownerType, ownerId).percent
  )
    events.unshift({
      ...at,
      id: `${eventId}:progress`,
      message: `Progress:${progress(next, ownerType, ownerId).percent}`,
    });
  if (
    ownerType === 'assignment' &&
    state.assignments.find((a) => a.id === ownerId)?.status !== 'completed' &&
    next.assignments.find((a) => a.id === ownerId)?.status === 'completed'
  )
    events.unshift({ ...at, id: `${eventId}:complete`, message: 'Assignment completed' });
  return { ok: true, data: { ...next, activities: events.slice(0, 500) } };
}
export function workReducer(_state: WorkState, next: WorkState) {
  return next;
}
export const emptyState = (): WorkState => ({
  assignments: [],
  projects: [],
  tasks: [],
  submissions: [],
  resources: [],
  activities: [],
});
