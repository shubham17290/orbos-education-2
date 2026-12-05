import { describe, expect, it } from 'vitest';
import { sampleWork } from '../data/sample';
import { applyCommand, emptyState } from '../state/reducer';
import {
  progress,
  workAnalytics,
  deadlines,
  assignmentOverdue,
  dayDifference,
  weeklyTrends,
} from '../lib/derived';
import {
  assignmentSchema,
  projectSchema,
  taskSchema,
  submissionSchema,
  resourceSchema,
  validDate,
  safeUrl,
} from '../schemas';
import type { Command, WorkState } from '../types';
const now = '2026-12-04T12:00:00Z';
const run = (state: WorkState, cmd: Command) => {
  const result = applyCommand(state, cmd, now, `event-${state.activities.length}`);
  if (!result.ok) throw new Error(result.error.message);
  return result.data;
};
describe('academic work entities and CRUD', () => {
  it('validates all illustrative assignments, projects and tasks', () => {
    const s = sampleWork();
    for (const a of s.assignments) expect(assignmentSchema.safeParse(a).success).toBe(true);
    for (const p of s.projects) expect(projectSchema.safeParse(p).success).toBe(true);
    for (const t of s.tasks) expect(taskSchema.safeParse(t).success).toBe(true);
  });
  it('creates edits and deletes assignments without mutating inputs', () => {
    const s = sampleWork(),
      before = JSON.stringify(s);
    let n = run(s, {
      type: 'save',
      table: 'assignments',
      record: { ...s.assignments[0]!, id: 'new', title: 'Own academic work' },
    });
    expect(n.assignments).toHaveLength(3);
    n = run(n, {
      type: 'save',
      table: 'assignments',
      record: { ...n.assignments.at(-1)!, title: 'Edited' },
    });
    expect(n.assignments.at(-1)?.title).toBe('Edited');
    n = run(n, { type: 'delete', table: 'assignments', id: 'new' });
    expect(n.assignments).toHaveLength(2);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('duplicates configuration without copying task or submission history', () => {
    const s = sampleWork();
    const n = run(s, { type: 'duplicate', id: s.assignments[0]!.id, newId: 'copy' });
    expect(n.assignments.at(-1)?.title).toContain('(copy)');
    expect(n.assignments.at(-1)?.status).toBe('not-started');
    expect(n.tasks).toEqual(s.tasks);
    expect(n.submissions).toEqual([]);
  });
  it('creates edits archives restores and deletes a project', () => {
    const s = sampleWork();
    let n = run(s, {
      type: 'save',
      table: 'projects',
      record: { ...s.projects[0]!, id: 'own-project', title: 'Own research' },
    });
    n = run(n, {
      type: 'save',
      table: 'projects',
      record: { ...n.projects.at(-1)!, status: 'archived' },
    });
    expect(n.projects.at(-1)?.status).toBe('archived');
    n = run(n, {
      type: 'save',
      table: 'projects',
      record: { ...n.projects.at(-1)!, status: 'planning' },
    });
    n = run(n, { type: 'delete', table: 'projects', id: 'own-project' });
    expect(n.projects).toHaveLength(1);
  });
  it('rejects missing required titles, invalid dates and reversed date ranges', () => {
    const a = sampleWork().assignments[0]!;
    for (const patch of [{ title: '  ' }, { startDate: '2026-02-30' }, { dueDate: '2026-11-30' }])
      expect(assignmentSchema.safeParse({ ...a, ...patch }).success).toBe(false);
    expect(validDate('2024-02-29')).toBe(true);
    expect(validDate('2026-02-29')).toBe(false);
    expect(validDate('bad')).toBe(false);
  });
  it('requires safe external URLs and bounded marks', () => {
    expect(safeUrl('javascript:alert(1)')).toBe(false);
    expect(safeUrl('https://user:pass@example.org')).toBe(false);
    expect(safeUrl('https://example.org/doc')).toBe(true);
    const p = sampleWork().projects[0]!;
    expect(projectSchema.safeParse({ ...p, repositoryUrl: 'data:text/html,bad' }).success).toBe(
      false,
    );
  });
  it('rejects missing records and duplicate IDs', () => {
    const s = sampleWork();
    expect(applyCommand(s, { type: 'delete', table: 'tasks', id: 'missing' }, now, 'x').ok).toBe(
      false,
    );
    expect(
      applyCommand(s, { type: 'duplicate', id: 'os-report', newId: 'os-report' }, now, 'x').ok,
    ).toBe(false);
  });
});
describe('tasks, subtasks and derived parent progress', () => {
  it('counts leaf tasks only', () => {
    const s = sampleWork();
    expect(progress(s, 'project', 'study-companion')).toEqual({
      total: 2,
      completed: 1,
      percent: 50,
    });
    expect(progress(s, 'assignment', 'os-report').percent).toBe(50);
  });
  it('rolls up parents on subtask completion and reopens them consistently', () => {
    let s = sampleWork();
    const leaf = s.tasks.find((t) => t.id === 'project-tests')!;
    s = run(s, {
      type: 'save',
      table: 'tasks',
      record: { ...leaf, status: 'completed', completedAt: now },
    });
    expect(s.tasks.find((t) => t.id === 'project-build')?.status).toBe('completed');
    expect(progress(s, 'project', 'study-companion').percent).toBe(100);
    s = run(s, {
      type: 'save',
      table: 'tasks',
      record: { ...leaf, status: 'blocked', completedAt: null },
    });
    expect(s.tasks.find((t) => t.id === 'project-build')?.status).toBe('in-progress');
    expect(progress(s, 'project', 'study-companion').percent).toBe(50);
  });
  it('rejects completing a parent while subtasks remain open', () => {
    const s = sampleWork(),
      t = s.tasks.find((t) => t.id === 'project-build')!;
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'tasks', record: { ...t, status: 'completed', completedAt: now } },
        now,
        'x',
      ).ok,
    ).toBe(false);
  });
  it('rejects self/cross-owner parents, missing owners and ancestry edits', () => {
    const s = sampleWork(),
      t = s.tasks[0]!;
    for (const patch of [
      { id: 'new', parentTaskId: 'project-build' },
      { id: 'new', parentTaskId: 'new' },
      { id: 'new', ownerId: 'missing' },
      { parentTaskId: 'lab-results' },
    ])
      expect(
        applyCommand(s, { type: 'save', table: 'tasks', record: { ...t, ...patch } }, now, 'x').ok,
      ).toBe(false);
  });
  it('prevents cycles involving an existing descendant', () => {
    const s = sampleWork(),
      t = s.tasks.find((t) => t.id === 'project-build')!;
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'tasks', record: { ...t, parentTaskId: 'project-tests' } },
        now,
        'x',
      ).ok,
    ).toBe(false);
  });
  it('cascades subtask deletion, preserving unrelated tasks', () => {
    const s = run(sampleWork(), { type: 'delete', table: 'tasks', id: 'project-build' });
    expect(s.tasks.some((t) => t.id === 'project-tests')).toBe(false);
    expect(s.tasks.some((t) => t.id === 'lab-results')).toBe(true);
  });
  it('requires consistent completion info and nonnegative durations', () => {
    const t = sampleWork().tasks[1]!;
    for (const patch of [
      { status: 'completed', completedAt: null },
      { status: 'in-progress', completedAt: now },
      { actualMinutes: -1 },
      { dueDate: '2026-11-01' },
    ])
      expect(taskSchema.safeParse({ ...t, ...patch }).success).toBe(false);
  });
  it('rejects completed projects until every leaf is complete; reopening a task reopens a completed project', () => {
    let s = sampleWork();
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'projects', record: { ...s.projects[0]!, status: 'completed' } },
        now,
        'x',
      ).ok,
    ).toBe(false);
    s = run(s, {
      type: 'save',
      table: 'tasks',
      record: {
        ...s.tasks.find((t) => t.id === 'project-tests')!,
        status: 'completed',
        completedAt: now,
      },
    });
    s = run(s, {
      type: 'save',
      table: 'projects',
      record: { ...s.projects[0]!, status: 'completed' },
    });
    expect(s.projects[0]?.status).toBe('completed');
    s = run(s, {
      type: 'save',
      table: 'tasks',
      record: {
        ...s.tasks.find((t) => t.id === 'project-tests')!,
        status: 'to-do',
        completedAt: null,
      },
    });
    expect(s.projects[0]?.status).toBe('in-progress');
  });
  it('empty projects cannot claim completed progress', () => {
    const s = sampleWork();
    s.tasks = [];
    expect(progress(s, 'project', 'study-companion').percent).toBe(0);
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'projects', record: { ...s.projects[0]!, status: 'completed' } },
        now,
        'x',
      ).ok,
    ).toBe(false);
  });
  it('blocks child edits in archived projects', () => {
    let s = sampleWork();
    s = run(s, {
      type: 'save',
      table: 'projects',
      record: { ...s.projects[0]!, status: 'archived' },
    });
    expect(
      applyCommand(s, { type: 'delete', table: 'tasks', id: 'project-build' }, now, 'x').ok,
    ).toBe(false);
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'tasks', record: s.tasks.find((t) => t.id === 'project-tests')! },
        now,
        'x',
      ).ok,
    ).toBe(false);
  });
  it('completing the last assignment task updates progress and lifecycle', () => {
    let s = sampleWork();
    s = run(s, {
      type: 'save',
      table: 'tasks',
      record: {
        ...s.tasks.find((t) => t.id === 'lab-results')!,
        status: 'completed',
        completedAt: now,
      },
    });
    expect(progress(s, 'assignment', 'os-report').percent).toBe(100);
    expect(s.assignments[0]?.status).toBe('completed');
  });
});
const submission = (id = 'submission-1') => ({
  id,
  assignmentId: 'os-report',
  createdAt: now,
  updatedAt: now,
  origin: 'session' as const,
  status: 'submitted' as const,
  submittedDate: '2026-12-04',
  notes: 'External submission record',
  url: 'https://example.org/report',
  version: '1',
  marks: null,
  maximumMarks: null,
  feedback: '',
});
describe('submission and resource workflows', () => {
  it('marks submitted, evaluated and resubmission-required assignments consistently', () => {
    let s = sampleWork();
    s = run(s, { type: 'save', table: 'submissions', record: submission() });
    expect(s.assignments[0]?.status).toBe('submitted');
    s = run(s, {
      type: 'save',
      table: 'submissions',
      record: {
        ...submission(),
        status: 'evaluated',
        marks: 8,
        maximumMarks: 10,
        feedback: 'Clear observations',
      },
    });
    expect(s.assignments[0]?.status).toBe('evaluated');
    s = run(s, {
      type: 'save',
      table: 'submissions',
      record: { ...submission('submission-2'), status: 'resubmission-required' },
    });
    expect(s.assignments[0]?.status).toBe('in-progress');
    expect(s.submissions).toHaveLength(2);
    s = run(s, { type: 'delete', table: 'submissions', id: 'submission-2' });
    expect(s.assignments[0]?.status).toBe('evaluated');
  });
  it('requires dates and consistent evaluation marks', () => {
    for (const patch of [
      { submittedDate: null },
      { submittedDate: '2026-13-01' },
      { status: 'evaluated', marks: 11, maximumMarks: 10 },
      { status: 'evaluated', marks: 1, maximumMarks: null },
      { marks: 1, maximumMarks: 10 },
    ])
      expect(submissionSchema.safeParse({ ...submission(), ...patch }).success).toBe(false);
  });
  it('prevents fake submitted states without submission evidence', () => {
    const s = sampleWork();
    expect(
      applyCommand(
        s,
        {
          type: 'save',
          table: 'assignments',
          record: { ...s.assignments[0]!, status: 'submitted' },
        },
        now,
        'x',
      ).ok,
    ).toBe(false);
  });
  it('resource CRUD uses safe URLs and owner consistency', () => {
    let s = sampleWork();
    const r = {
      id: 'ref-1',
      createdAt: now,
      updatedAt: now,
      origin: 'session' as const,
      ownerType: 'assignment' as const,
      ownerId: 'os-report',
      title: 'Own notes',
      type: 'notes' as const,
      url: 'https://example.org/notes',
      description: 'Reference',
      courseResourceId: null,
    };
    expect(resourceSchema.safeParse({ ...r, url: 'javascript:alert(1)' }).success).toBe(false);
    s = run(s, { type: 'save', table: 'resources', record: r });
    s = run(s, { type: 'save', table: 'resources', record: { ...r, title: 'Updated notes' } });
    expect(s.resources[0]?.title).toBe('Updated notes');
    expect(
      applyCommand(
        s,
        { type: 'save', table: 'resources', record: { ...r, ownerId: 'dbms-analysis' } },
        now,
        'x',
      ).ok,
    ).toBe(false);
    s = run(s, { type: 'delete', table: 'resources', id: r.id });
    expect(s.resources).toEqual([]);
  });
  it('deleting assignment cascades owned records, not projects', () => {
    let s = run(sampleWork(), { type: 'save', table: 'submissions', record: submission() });
    s = run(s, { type: 'delete', table: 'assignments', id: 'os-report' });
    expect(s.tasks.some((t) => t.ownerId === 'os-report')).toBe(false);
    expect(s.submissions).toHaveLength(0);
    expect(s.projects).toHaveLength(1);
  });
});
describe('deadlines and analytics', () => {
  it('derives overdue without overwriting completed/submitted states', () => {
    let s = sampleWork();
    expect(assignmentOverdue(s.assignments[1]!, '2026-12-04')).toBe(true);
    s = run(s, { type: 'save', table: 'submissions', record: submission() });
    expect(assignmentOverdue(s.assignments[0]!, '2027-01-01')).toBe(false);
    expect(s.assignments[0]?.status).toBe('submitted');
  });
  it('projects stable deadlines from original records', () => {
    const s = sampleWork();
    const d = deadlines(s);
    expect(d.some((d) => d.id === 'assignment:os-report')).toBe(true);
    expect(new Set(d.map((d) => d.id)).size).toBe(d.length);
    expect(
      deadlines({ ...s, assignments: s.assignments.filter((a) => a.id !== 'dbms-analysis') }),
    ).toHaveLength(d.length - 1);
  });
  it('handles zero data and date-only arithmetic safely', () => {
    const a = workAnalytics(emptyState(), '2026-12-04');
    expect(a.assignments.onTime).toBeNull();
    expect(a.projects.average).toBeNull();
    expect(a.tasks.total).toBe(0);
    expect(dayDifference('2026-12-05', '2026-12-04')).toBe(1);
  });
  it('computes on-time percentage from the latest submitted version', () => {
    let s = run(sampleWork(), { type: 'save', table: 'submissions', record: submission() });
    expect(workAnalytics(s, '2026-12-04').assignments.onTime).toBe(100);
    s = run(s, {
      type: 'save',
      table: 'submissions',
      record: { ...submission('submission-2'), submittedDate: '2026-12-15' },
    });
    expect(workAnalytics(s, '2026-12-16').assignments.onTime).toBe(0);
  });
  it('derives weekly completions from recorded completion information', () => {
    const rows = weeklyTrends(sampleWork(), '2026-12-04');
    expect(rows).toHaveLength(4);
    expect(rows.at(-1)?.tasks).toBe(2);
    expect(rows.at(-1)?.assignments).toBe(0);
    expect(weeklyTrends(emptyState(), '')).toEqual([]);
  });
  it('records project progress snapshots only when the derived value changes', () => {
    const s = sampleWork();
    const n = run(s, {
      type: 'save',
      table: 'tasks',
      record: {
        ...s.tasks.find((t) => t.id === 'project-tests')!,
        status: 'completed',
        completedAt: now,
      },
    });
    expect(n.activities.some((a) => a.message === 'Progress:100')).toBe(true);
  });
});

it('explicitly reopening a completed parent reopens completed descendants', () => {
  let s = sampleWork();
  s = run(s, {
    type: 'save',
    table: 'tasks',
    record: {
      ...s.tasks.find((t) => t.id === 'project-tests')!,
      status: 'completed',
      completedAt: now,
    },
  });
  s = run(s, {
    type: 'save',
    table: 'tasks',
    record: {
      ...s.tasks.find((t) => t.id === 'project-build')!,
      status: 'to-do',
      completedAt: null,
    },
  });
  expect(s.tasks.find((t) => t.id === 'project-build')?.status).toBe('to-do');
  expect(s.tasks.find((t) => t.id === 'project-tests')?.status).toBe('to-do');
  expect(progress(s, 'project', 'study-companion').percent).toBe(50);
});
