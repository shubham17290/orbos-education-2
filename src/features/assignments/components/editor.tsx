'use client';
import { useState, type FormEvent } from 'react';
import { WorkspaceDialog } from '@/components/ui/workspace-dialog';
import { FormField, fieldA11y } from '@/components/ui/form-field';
import { useCourses } from '@/features/courses';
import { useExaminations } from '@/features/exams';
import { usePlanner } from '@/features/planner';
import { useWork } from '../state/provider';
import {
  ASSIGNMENT_CATEGORIES,
  ASSIGNMENT_STATUSES,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  TASK_STATUSES,
  PRIORITIES,
  SUBMISSION_STATUSES,
  RESOURCE_TYPES,
} from '../schemas';
import { label } from '../lib/derived';
import type { Command, OwnerType, Table } from '../types';
export interface EditRequest {
  table: Table;
  id?: string;
  ownerType?: OwnerType;
  ownerId?: string;
  parentTaskId?: string | null;
  preset?: Record<string, unknown>;
}
interface Field {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'number' | 'date' | 'multi';
  options?: { value: string; label: string }[];
  optional?: boolean;
  hint?: string;
}
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: label(value) }));
export function WorkEditor({
  request,
  onClose,
  onSaved,
}: {
  request: EditRequest | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const names: Record<Table, string> = {
    assignments: 'assignment',
    projects: 'project',
    tasks: 'task',
    submissions: 'submission',
    resources: 'resource',
  };
  return (
    <WorkspaceDialog
      open={!!request}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`${request?.id ? 'Edit' : 'Create'} ${request ? names[request.table] : ''}`}
      description="Changes are kept in memory for this session. No files are uploaded or submitted."
      size="wide"
    >
      {request && (
        <RecordForm
          key={`${request.table}:${request.id ?? 'new'}:${request.ownerId ?? ''}:${request.parentTaskId ?? ''}`}
          request={request}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </WorkspaceDialog>
  );
}
function RecordForm({
  request,
  onClose,
  onSaved,
}: {
  request: EditRequest;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { state, commit } = useWork();
  const { state: courses } = useCourses();
  const { state: exams } = useExaminations();
  const planner = usePlanner();
  const existing = request.id ? state[request.table].find((r) => r.id === request.id) : undefined;
  const [values, setValues] = useState<Record<string, string>>(() => {
    const defaults: Record<string, unknown> = {
      title: '',
      description: '',
      status:
        request.table === 'assignments'
          ? 'not-started'
          : request.table === 'projects'
            ? 'planning'
            : request.table === 'tasks'
              ? 'to-do'
              : 'not-submitted',
      category: 'other',
      priority: 'medium',
      courseId: null,
      subjectId: null,
      topicId: null,
      examId: null,
      syllabusTopicId: null,
      startDate: null,
      dueDate: null,
      estimatedMinutes: null,
      actualMinutes: null,
      instructions: '',
      objectives: '',
      technologyStack: '',
      repositoryUrl: '',
      documentationUrl: '',
      ownerType: request.ownerType ?? 'assignment',
      ownerId: request.ownerId ?? state.assignments[0]?.id ?? '',
      parentTaskId: request.parentTaskId ?? null,
      completedAt: null,
      studySessionIds: [],
      notes: '',
      assignmentId: request.ownerId ?? state.assignments[0]?.id ?? '',
      submittedDate: null,
      url: '',
      version: '',
      marks: null,
      maximumMarks: null,
      feedback: '',
      type: 'website',
      courseResourceId: null,
      ...existing,
      ...request.preset,
    };
    return Object.fromEntries(
      Object.entries(defaults).map(([k, v]) => [
        k,
        Array.isArray(v) ? v.join(',') : v === null ? '' : String(v),
      ]),
    );
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const select = (
    key: string,
    title: string,
    opts: { value: string; label: string }[],
    optional = true,
  ): Field => ({ key, label: title, type: 'select', options: opts, optional });
  const foreign = (records: { id: string; title?: string; name?: string }[]) =>
    records.map((r) => ({ value: r.id, label: r.title ?? r.name ?? r.id }));
  const work = request.table === 'assignments' || request.table === 'projects';
  const linking: Field[] = [
    select('courseId', 'Associated course', foreign(courses.courses)),
    select(
      'subjectId',
      'Subject (course section)',
      foreign(courses.sections.filter((s) => s.courseId === values.courseId)),
    ),
    select(
      'topicId',
      'Course topic',
      foreign(
        courses.topics.filter(
          (t) =>
            t.courseId === values.courseId &&
            (!values.subjectId || t.sectionId === values.subjectId),
        ),
      ),
    ),
    select('examId', 'Associated examination', foreign(exams.examinations)),
    select(
      'syllabusTopicId',
      'Examination syllabus topic',
      foreign(
        exams.nodes
          .filter((n) => n.examId === values.examId && n.kind === 'topic')
          .map((n) => ({ id: n.id, title: n.title })),
      ),
    ),
  ];
  const dates: Field[] = [
    {
      key: 'startDate',
      label: request.table === 'assignments' ? 'Assigned date' : 'Start date',
      type: 'date',
      optional: true,
    },
    {
      key: 'dueDate',
      label: request.table === 'projects' ? 'Target completion date' : 'Submission deadline',
      type: 'date',
      optional: true,
    },
  ];
  const fields: Field[] = work
    ? [
        { key: 'title', label: request.table === 'projects' ? 'Project name' : 'Assignment title' },
        { key: 'description', label: 'Description', type: 'textarea', optional: true },
        select(
          'category',
          'Category',
          options(request.table === 'projects' ? PROJECT_CATEGORIES : ASSIGNMENT_CATEGORIES),
          false,
        ),
        ...linking,
        ...dates,
        select('priority', 'Priority', options(PRIORITIES), false),
        select(
          'status',
          'Status',
          options(request.table === 'projects' ? PROJECT_STATUSES : ASSIGNMENT_STATUSES),
          false,
        ),
        ...(request.table === 'projects'
          ? ([
              { key: 'objectives', label: 'Objectives', type: 'textarea', optional: true },
              { key: 'technologyStack', label: 'Technology stack', optional: true },
              { key: 'repositoryUrl', label: 'Repository URL', optional: true },
              { key: 'documentationUrl', label: 'Documentation URL', optional: true },
            ] as Field[])
          : ([
              {
                key: 'estimatedMinutes',
                label: 'Estimated completion time (minutes)',
                type: 'number',
                optional: true,
              },
              { key: 'instructions', label: 'Instructions', type: 'textarea', optional: true },
            ] as Field[])),
      ]
    : request.table === 'tasks'
      ? [
          { key: 'title', label: 'Task title' },
          { key: 'description', label: 'Description', type: 'textarea', optional: true },
          ...(!request.ownerId && !existing
            ? [
                select('ownerType', 'Parent type', options(['assignment', 'project']), false),
                select(
                  'ownerId',
                  'Parent work',
                  foreign(values.ownerType === 'project' ? state.projects : state.assignments),
                  false,
                ),
              ]
            : []),
          select('priority', 'Priority', options(PRIORITIES), false),
          select('status', 'Task status', options(TASK_STATUSES), false),
          { key: 'startDate', label: 'Start date', type: 'date', optional: true },
          { key: 'dueDate', label: 'Due date', type: 'date', optional: true },
          {
            key: 'estimatedMinutes',
            label: 'Estimated duration (minutes)',
            type: 'number',
            optional: true,
          },
          {
            key: 'actualMinutes',
            label: 'Actual duration (minutes)',
            type: 'number',
            optional: true,
          },
          { key: 'notes', label: 'Notes', type: 'textarea', optional: true },
          ...linking.slice(3),
          {
            key: 'studySessionIds',
            label: 'Linked study sessions',
            type: 'multi',
            optional: true,
            options: planner.state.sessions.map((s) => ({
              value: s.id,
              label: `${s.title} · ${s.date}`,
            })),
            hint: 'Select existing planner sessions. No duplicate session is created.',
          },
        ]
      : request.table === 'submissions'
        ? [
            ...(!request.ownerId && !existing
              ? [select('assignmentId', 'Assignment', foreign(state.assignments), false)]
              : []),
            select('status', 'Submission status', options(SUBMISSION_STATUSES), false),
            { key: 'submittedDate', label: 'Submission date', type: 'date', optional: true },
            { key: 'version', label: 'Submission version', optional: true },
            { key: 'url', label: 'Submission reference URL', optional: true },
            { key: 'notes', label: 'Submission notes', type: 'textarea', optional: true },
            { key: 'marks', label: 'Marks obtained', type: 'number', optional: true },
            { key: 'maximumMarks', label: 'Maximum marks', type: 'number', optional: true },
            { key: 'feedback', label: 'Instructor feedback', type: 'textarea', optional: true },
          ]
        : [
            { key: 'title', label: 'Resource title' },
            select('type', 'Resource type', options(RESOURCE_TYPES), false),
            select(
              'courseResourceId',
              'Reuse course resource',
              foreign(
                courses.resources.filter(
                  (r) =>
                    r.courseId ===
                    (values.ownerType === 'project' ? state.projects : state.assignments).find(
                      (w) => w.id === values.ownerId,
                    )?.courseId,
                ),
              ),
            ),
            {
              key: 'url',
              label: 'Resource URL',
              optional: true,
              hint: 'Use http(s), or select an existing course resource.',
            },
            { key: 'description', label: 'Description', type: 'textarea', optional: true },
          ];
  function update(key: string, value: string) {
    setValues((v) => ({
      ...v,
      [key]: value,
      ...(key === 'courseId'
        ? { subjectId: '', topicId: '' }
        : key === 'subjectId'
          ? { topicId: '' }
          : key === 'examId'
            ? { syllabusTopicId: '' }
            : key === 'ownerType'
              ? { ownerId: '' }
              : {}),
    }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const now = new Date().toISOString();
    const record: Record<string, unknown> = {
      ...existing,
      id: existing?.id ?? crypto.randomUUID(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      origin: 'session',
    };
    for (const f of fields) {
      const v = values[f.key] ?? '';
      record[f.key] =
        f.type === 'number'
          ? v === ''
            ? null
            : Number(v)
          : f.type === 'multi'
            ? v.split(',').filter(Boolean)
            : f.type === 'date' || (f.type === 'select' && f.optional)
              ? v || null
              : v;
    }
    if (request.table === 'tasks') {
      record.ownerType =
        existing && 'ownerType' in existing
          ? existing.ownerType
          : (request.ownerType ?? values.ownerType);
      record.ownerId =
        existing && 'ownerId' in existing ? existing.ownerId : (request.ownerId ?? values.ownerId);
      record.parentTaskId =
        request.parentTaskId ??
        (existing && 'parentTaskId' in existing ? existing.parentTaskId : null);
      record.completedAt =
        record.status === 'completed'
          ? existing && 'completedAt' in existing
            ? (existing.completedAt ?? now)
            : now
          : null;
    }
    if (request.table === 'resources') {
      record.ownerType = request.ownerType ?? values.ownerType;
      record.ownerId = request.ownerId ?? values.ownerId;
    }
    if (request.table === 'submissions')
      record.assignmentId = request.ownerId ?? values.assignmentId;
    const result = commit({ type: 'save', table: request.table, record } as Command);
    if (!result.ok) {
      setErrors({ ...result.error.fieldErrors, form: [result.error.message] });
      return;
    }
    onClose();
    onSaved?.(result.data.id);
  }
  return (
    <form className="cm-form aw-form" onSubmit={submit} noValidate>
      {errors.form && (
        <p role="alert" className="cm-error">
          {errors.form.join(' ')}
        </p>
      )}
      <div className="cm-form-grid">
        {fields.map((f) => {
          const a11y = fieldA11y(`aw-${f.key}`, errors[f.key]?.[0], f.hint);
          return (
            <FormField
              key={f.key}
              id={`aw-${f.key}`}
              label={f.label}
              optional={f.optional}
              error={errors[f.key]?.[0]}
              hint={f.hint}
              className={f.type === 'textarea' ? 'cm-span-2' : undefined}
            >
              {f.type === 'textarea' ? (
                <textarea
                  {...a11y}
                  className="input-field cm-textarea"
                  value={values[f.key] ?? ''}
                  onChange={(e) => update(f.key, e.target.value)}
                />
              ) : f.type === 'select' || f.type === 'multi' ? (
                <select
                  {...a11y}
                  className="input-field"
                  multiple={f.type === 'multi'}
                  value={
                    f.type === 'multi'
                      ? (values[f.key] ?? '').split(',').filter(Boolean)
                      : (values[f.key] ?? '')
                  }
                  onChange={(e) =>
                    update(
                      f.key,
                      f.type === 'multi'
                        ? Array.from(e.target.selectedOptions)
                            .map((o) => o.value)
                            .join(',')
                        : e.target.value,
                    )
                  }
                >
                  {f.type !== 'multi' && (
                    <option value="">{f.optional ? 'None' : 'Choose…'}</option>
                  )}
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  {...a11y}
                  className="input-field"
                  type={f.type ?? 'text'}
                  step={f.type === 'number' ? 'any' : undefined}
                  value={values[f.key] ?? ''}
                  onChange={(e) => update(f.key, e.target.value)}
                />
              )}
            </FormField>
          );
        })}
      </div>
      <div className="cm-dialog-footer">
        <button type="button" className="button secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="button primary">{existing ? 'Save changes' : 'Create record'}</button>
      </div>
    </form>
  );
}
