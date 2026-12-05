import type { Assignment, OwnerType, Project, Task, WorkState } from '../types';
export const label = (v: string) => v.replaceAll('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export const localDay = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const dayDifference = (date: string, today: string) =>
  Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);
export const assignmentDone = (a: Assignment) =>
  ['completed', 'submitted', 'evaluated'].includes(a.status);
export const latestSubmission = (state: WorkState, id: string) =>
  state.submissions.filter((s) => s.assignmentId === id).at(-1);
export function ownerTasks(state: WorkState, type: OwnerType, id: string) {
  return state.tasks.filter((t) => t.ownerType === type && t.ownerId === id);
}
export function progress(state: WorkState, type: OwnerType, id: string) {
  const tasks = ownerTasks(state, type, id);
  const leaves = tasks.filter((t) => !tasks.some((c) => c.parentTaskId === t.id));
  const done = leaves.filter((t) => t.status === 'completed').length;
  const assignment = type === 'assignment' ? state.assignments.find((a) => a.id === id) : undefined;
  return {
    total: leaves.length,
    completed: done,
    percent: leaves.length
      ? pct(done, leaves.length)
      : assignment && assignmentDone(assignment)
        ? 100
        : 0,
  };
}
export const taskOverdue = (t: Task, today: string) =>
  !!today && !!t.dueDate && t.dueDate < today && t.status !== 'completed';
export const assignmentOverdue = (a: Assignment, today: string) =>
  !!today && !!a.dueDate && a.dueDate < today && !assignmentDone(a);
export interface Deadline {
  id: string;
  kind: OwnerType | 'task';
  title: string;
  date: string;
  priority: Task['priority'];
  done: boolean;
  href: string;
  courseId: string | null;
}
export const workHref = (type: OwnerType, id: string) =>
  type === 'assignment' ? `/assignments/${id}` : `/projects/${id}`;
export function deadlines(state: WorkState): Deadline[] {
  return [
    ...state.assignments
      .filter((a) => a.dueDate)
      .map((a) => ({
        id: `assignment:${a.id}`,
        kind: 'assignment' as const,
        title: a.title,
        date: a.dueDate!,
        priority: a.priority,
        done: assignmentDone(a),
        href: workHref('assignment', a.id),
        courseId: a.courseId,
      })),
    ...state.projects
      .filter((p) => p.dueDate && p.status !== 'archived')
      .map((p) => ({
        id: `project:${p.id}`,
        kind: 'project' as const,
        title: p.title,
        date: p.dueDate!,
        priority: p.priority,
        done: p.status === 'completed',
        href: workHref('project', p.id),
        courseId: p.courseId,
      })),
    ...state.tasks
      .filter(
        (t) =>
          t.dueDate &&
          !(
            t.ownerType === 'project' &&
            state.projects.find((p) => p.id === t.ownerId)?.status === 'archived'
          ),
      )
      .map((t) => ({
        id: `task:${t.id}`,
        kind: 'task' as const,
        title: t.title,
        date: t.dueDate!,
        priority: t.priority,
        done: t.status === 'completed',
        href: workHref(t.ownerType, t.ownerId),
        courseId:
          (t.ownerType === 'assignment' ? state.assignments : state.projects).find(
            (w) => w.id === t.ownerId,
          )?.courseId ?? null,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}
export function workAnalytics(state: WorkState, today: string) {
  const s = state.submissions.filter((r) => r.submittedDate && r.status !== 'not-submitted');
  const latest = state.assignments
    .map((a) => ({ a, s: latestSubmission(state, a.id) }))
    .filter(
      (r) =>
        r.s?.submittedDate &&
        ['submitted', 'under-evaluation', 'evaluated'].includes(r.s.status) &&
        r.a.dueDate,
    );
  const onTime = latest.filter((r) => r.s!.submittedDate! <= r.a.dueDate!).length;
  const active = state.projects.filter((p) => p.status !== 'archived');
  return {
    assignments: {
      total: state.assignments.length,
      completed: state.assignments.filter(assignmentDone).length,
      pending: state.assignments.filter((a) => !assignmentDone(a)).length,
      submitted: state.assignments.filter((a) => ['submitted', 'evaluated'].includes(a.status))
        .length,
      overdue: state.assignments.filter((a) => assignmentOverdue(a, today)).length,
      onTime: latest.length ? pct(onTime, latest.length) : null,
      submissionRecords: s.length,
    },
    projects: {
      total: state.projects.length,
      active: active.filter((p) => !['completed', 'on-hold'].includes(p.status)).length,
      completed: active.filter((p) => p.status === 'completed').length,
      onHold: active.filter((p) => p.status === 'on-hold').length,
      average: active.length
        ? Math.round(
            active.reduce((n, p) => n + progress(state, 'project', p.id).percent, 0) /
              active.length,
          )
        : null,
    },
    tasks: {
      total: state.tasks.length,
      completed: state.tasks.filter((t) => t.status === 'completed').length,
      inProgress: state.tasks.filter((t) => t.status === 'in-progress').length,
      blocked: state.tasks.filter((t) => t.status === 'blocked').length,
      overdue: state.tasks.filter((t) => taskOverdue(t, today)).length,
    },
  };
}
export function weeklyTrends(state: WorkState, today: string) {
  if (!today) return [];
  return Array.from({ length: 4 }, (_, i) => {
    const from = addDays(today, -(3 - i) * 7 - 6),
      to = addDays(from, 6);
    return {
      from,
      to,
      tasks: state.tasks.filter(
        (t) =>
          t.completedAt &&
          localDay(new Date(t.completedAt)) >= from &&
          localDay(new Date(t.completedAt)) <= to,
      ).length,
      assignments: state.activities.filter(
        (a) =>
          a.message === 'Assignment completed' &&
          localDay(new Date(a.at)) >= from &&
          localDay(new Date(a.at)) <= to,
      ).length,
    };
  });
}
export function projectTaskHistory(state: WorkState, p: Project) {
  return state.activities
    .filter(
      (a) => a.ownerType === 'project' && a.ownerId === p.id && a.message.startsWith('Progress:'),
    )
    .map((a) => ({ at: a.at, percent: Number(a.message.slice(9)) }))
    .reverse();
}
