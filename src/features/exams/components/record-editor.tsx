'use client';

import { useState, type FormEvent } from 'react';
import { useCourses } from '@/features/courses';
import { WorkspaceDialog } from '@/components/ui/workspace-dialog';
import { FormField, fieldA11y } from '@/components/ui/form-field';
import {
  CATEGORIES,
  EXAM_STATUSES,
  NODE_KINDS,
  PRIORITIES,
  QUESTION_TYPES,
  TOPIC_STATUSES,
} from '../schemas';
import { subjectOf } from '../lib/analytics';
import { useExaminations } from '../state/exams-provider';
import type { EditableTable, ExamCommand, SyllabusNode } from '../types';

export const humanize = (value: string) =>
  value.replaceAll('-', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
export const categoryLabels: Record<string, string> = {
  competitive: 'Competitive Examinations',
  university: 'University Examinations',
  entrance: 'Entrance Examinations',
  government: 'Government Examinations',
  certification: 'Certification Examinations',
  other: 'Other',
};
export interface EditorRequest {
  table: EditableTable;
  id?: string;
  examId?: string;
  parentId?: string | null;
  kind?: SyllabusNode['kind'];
  preset?: Record<string, unknown>;
}
interface Field {
  key: string;
  label: string;
  type?: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'resources';
  options?: { value: string; label: string }[];
  optional?: boolean;
  hint?: string;
  step?: string;
  min?: number;
}
const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: humanize(value) }));
export function RecordEditor({
  request,
  onClose,
  onSaved,
}: {
  request: EditorRequest | null;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { state } = useExaminations();
  const existing = request?.id
    ? state[request.table].find((item) => item.id === request.id)
    : undefined;
  const label =
    request?.table === 'examinations'
      ? 'examination'
      : request?.table === 'nodes'
        ? (request.kind ?? (existing && 'kind' in existing ? existing.kind : 'syllabus item'))
        : request?.table === 'pyqs'
          ? 'PYQ practice'
          : request?.table === 'mocks'
            ? 'mock test'
            : 'revision';
  return (
    <WorkspaceDialog
      open={!!request}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`${request?.id ? 'Edit' : 'Add'} ${label}`}
      description="Changes stay in memory only. Reloading restores the illustrative workspace; no academic data is saved permanently."
      size="wide"
    >
      {request && (
        <RecordForm
          key={`${request.table}:${request.id ?? request.parentId ?? 'new'}:${request.kind ?? ''}:${String(request.preset?.topicId ?? '')}`}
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
  request: EditorRequest;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const { state, commit } = useExaminations();
  const { state: courses } = useCourses();
  const existing = request.id
    ? state[request.table].find((item) => item.id === request.id)
    : undefined;
  const [values, setValues] = useState<Record<string, string>>(() => {
    const defaults: Record<string, unknown> = {
      category: 'competitive',
      status:
        request.table === 'examinations'
          ? 'not-started'
          : request.table === 'nodes'
            ? 'not-started'
            : request.table === 'pyqs'
              ? 'attempted'
              : 'scheduled',
      priority: 'medium',
      kind: request.kind ?? 'subject',
      questionType: 'MCQ',
      difficulty: 'medium',
      outcome: 'unknown',
      maximumMarks: request.table === 'mocks' ? 100 : null,
      minutes: request.table === 'mocks' ? 180 : null,
      order: state.nodes.filter(
        (n) => n.examId === request.examId && n.parentId === (request.parentId ?? null),
      ).length,
      courseId: '',
      learningTopicId: '',
      resourceIds: [],
      year: 2026,
      ...existing,
      ...request.preset,
    };
    return Object.fromEntries(
      Object.entries(defaults).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join(',') : value === null ? '' : String(value),
      ]),
    );
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const subjects = state.nodes.filter((n) => n.examId === request.examId && n.kind === 'subject');
  const topics = state.nodes.filter(
    (n) =>
      n.examId === request.examId &&
      n.kind === 'topic' &&
      (!values.subjectId || subjectOf(state.nodes, n.id)?.id === values.subjectId),
  );
  const selectedCourse = courses.courses.find((c) => c.id === values.courseId);
  const fields: Field[] =
    request.table === 'examinations'
      ? [
          { key: 'name', label: 'Examination name' },
          {
            key: 'category',
            label: 'Category',
            type: 'select',
            options: CATEGORIES.map((value) => ({ value, label: categoryLabels[value] ?? value })),
          },
          { key: 'organization', label: 'Conducting organization', optional: true },
          {
            key: 'status',
            label: 'Preparation status',
            type: 'select',
            options: options(EXAM_STATUSES),
          },
          { key: 'description', label: 'Description', type: 'textarea', optional: true },
          {
            key: 'examDate',
            label: 'Examination date',
            type: 'date',
            optional: true,
            hint: 'Use a confirmed date, or leave blank if unknown.',
          },
          {
            key: 'registrationDeadline',
            label: 'Registration deadline',
            type: 'date',
            optional: true,
          },
          {
            key: 'preparationStart',
            label: 'Preparation start date',
            type: 'date',
            optional: true,
          },
          {
            key: 'durationMinutes',
            label: 'Examination duration (minutes)',
            type: 'number',
            optional: true,
            min: 1,
          },
          {
            key: 'maximumMarks',
            label: 'Maximum marks',
            type: 'number',
            optional: true,
            step: 'any',
            min: 0.01,
          },
          {
            key: 'negativeMarking',
            label: 'Negative marking configuration',
            type: 'textarea',
            optional: true,
            hint: 'Describe your examination’s rule, for example penalties by question type. No GATE-specific rule is assumed.',
          },
          {
            key: 'mockTarget',
            label: 'Mock test target',
            type: 'number',
            optional: true,
            min: 0,
            hint: 'Optional personal target used for practice progress.',
          },
        ]
      : request.table === 'nodes'
        ? [
            { key: 'title', label: `${humanize(request.kind ?? (values.kind || 'topic'))} title` },
            { key: 'description', label: 'Description', type: 'textarea', optional: true },
            {
              key: 'status',
              label: 'Preparation status',
              type: 'select',
              options: options(TOPIC_STATUSES),
            },
            { key: 'priority', label: 'Priority', type: 'select', options: options(PRIORITIES) },
            {
              key: 'estimatedHours',
              label: 'Estimated study hours',
              type: 'number',
              optional: true,
              min: 0,
              step: 'any',
            },
            {
              key: 'actualHours',
              label: 'Actual study hours',
              type: 'number',
              optional: true,
              min: 0,
              step: 'any',
            },
            { key: 'lastStudied', label: 'Last studied date', type: 'date', optional: true },
            { key: 'notes', label: 'Personal notes', type: 'textarea', optional: true },
            {
              key: 'courseId',
              label: 'Linked course',
              type: 'select',
              optional: true,
              options: courses.courses.map((c) => ({ value: c.id, label: c.title })),
              hint: 'Link an existing course; its topics and resources are reused, not copied.',
            },
            {
              key: 'learningTopicId',
              label: 'Linked learning topic',
              type: 'select',
              optional: true,
              options: courses.topics
                .filter((t) => t.courseId === selectedCourse?.id)
                .map((t) => ({ value: t.id, label: t.title })),
            },
            {
              key: 'resourceIds',
              label: 'Associated learning resources',
              type: 'resources',
              optional: true,
            },
          ]
        : request.table === 'pyqs'
          ? [
              {
                key: 'reference',
                label: 'Question identifier or reference',
                hint: 'Use your own reference. No official question text or dataset is supplied.',
              },
              { key: 'year', label: 'Examination year', type: 'number', min: 1900 },
              {
                key: 'subjectId',
                label: 'Subject',
                type: 'select',
                options: subjects.map((n) => ({ value: n.id, label: n.title })),
              },
              {
                key: 'topicId',
                label: 'Topic',
                type: 'select',
                options: topics.map((n) => ({ value: n.id, label: n.title })),
              },
              {
                key: 'questionType',
                label: 'Question type',
                type: 'select',
                options: QUESTION_TYPES.map((value) => ({ value, label: value })),
              },
              { key: 'attemptDate', label: 'Attempt date', type: 'date' },
              {
                key: 'status',
                label: 'Attempt status',
                type: 'select',
                options: options(['attempted', 'reviewed', 'skipped']),
              },
              {
                key: 'outcome',
                label: 'Outcome',
                type: 'select',
                options: options(['unknown', 'correct', 'incorrect']),
              },
              {
                key: 'minutes',
                label: 'Time spent (minutes)',
                type: 'number',
                optional: true,
                min: 0,
                step: 'any',
              },
              {
                key: 'difficulty',
                label: 'Difficulty',
                type: 'select',
                options: options(['easy', 'medium', 'hard']),
              },
              { key: 'notes', label: 'Notes', type: 'textarea', optional: true },
            ]
          : request.table === 'mocks'
            ? [
                { key: 'title', label: 'Test title' },
                { key: 'provider', label: 'Test provider or source', optional: true },
                { key: 'testDate', label: 'Test date', type: 'date' },
                {
                  key: 'maximumMarks',
                  label: 'Maximum marks',
                  type: 'number',
                  min: 0.01,
                  step: 'any',
                },
                {
                  key: 'marks',
                  label: 'Marks obtained',
                  type: 'number',
                  step: 'any',
                  hint: 'Negative scores are allowed when the marking scheme permits them.',
                },
                ...(
                  ['totalQuestions', 'attempted', 'correct', 'incorrect', 'unattempted'] as const
                ).map((key) => ({
                  key,
                  label: {
                    totalQuestions: 'Total questions',
                    attempted: 'Attempted questions',
                    correct: 'Correct answers',
                    incorrect: 'Incorrect answers',
                    unattempted: 'Unattempted questions',
                  }[key],
                  type: 'number' as const,
                  optional: true,
                  min: 0,
                })),
                {
                  key: 'minutes',
                  label: 'Time taken (minutes)',
                  type: 'number',
                  min: 0,
                  step: 'any',
                },
                { key: 'notes', label: 'Notes', type: 'textarea', optional: true },
              ]
            : [
                {
                  key: 'subjectId',
                  label: 'Subject',
                  type: 'select',
                  options: subjects.map((n) => ({ value: n.id, label: n.title })),
                },
                {
                  key: 'topicId',
                  label: 'Topic',
                  type: 'select',
                  options: topics.map((n) => ({ value: n.id, label: n.title })),
                },
                { key: 'revisionDate', label: 'Revision date', type: 'date' },
                {
                  key: 'status',
                  label: 'Revision status',
                  type: 'select',
                  options: options(['pending', 'scheduled', 'completed']),
                },
                { key: 'notes', label: 'Revision notes', type: 'textarea', optional: true },
                {
                  key: 'nextDate',
                  label: 'Proposed follow-up date',
                  type: 'date',
                  optional: true,
                  hint: 'This records a suggestion only. Create a follow-up explicitly using “Schedule follow-up”.',
                },
              ];
  function update(key: string, value: string) {
    setValues((v) => ({
      ...v,
      [key]: value,
      ...(key === 'courseId'
        ? { learningTopicId: '', resourceIds: '' }
        : key === 'subjectId'
          ? { topicId: '' }
          : {}),
      ...(key === 'status' && value === 'skipped' ? { outcome: 'unknown' } : {}),
    }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const now = new Date().toISOString();
    const record: Record<string, unknown> = {
      ...existing,
      id: request.id ?? crypto.randomUUID(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      origin: 'session',
    };
    for (const field of fields) {
      const value = values[field.key] ?? '';
      record[field.key] =
        field.type === 'number'
          ? value === ''
            ? field.optional
              ? null
              : Number.NaN
            : Number(value)
          : field.type === 'date' && field.optional
            ? value || null
            : field.type === 'resources'
              ? value.split(',').filter(Boolean)
              : field.type === 'select' && field.optional
                ? value || null
                : value;
    }
    if (request.table !== 'examinations') record.examId = request.examId;
    if (request.table === 'nodes') {
      record.kind = request.kind ?? values.kind;
      record.parentId =
        existing && 'parentId' in existing ? existing.parentId : (request.parentId ?? null);
      record.order = existing && 'order' in existing ? existing.order : Number(values.order) || 0;
    }
    if (request.table === 'revisions')
      record.completedAt =
        record.status === 'completed'
          ? ((existing && 'completedAt' in existing ? existing.completedAt : null) ?? now)
          : null;
    const result = commit({ type: 'save', table: request.table, record } as ExamCommand);
    if (!result.ok) {
      setErrors({ ...result.error.fieldErrors, form: [result.error.message] });
      return;
    }
    onClose();
    onSaved?.(result.data.id);
  }
  return (
    <form className="cm-form em-form" onSubmit={submit} noValidate>
      {errors.form && (
        <p className="cm-error" role="alert">
          {errors.form.join(' ')}
        </p>
      )}
      <div className="cm-form-grid">
        {fields.map((field) => {
          const id = `exam-${field.key}`;
          const a11y = fieldA11y(id, errors[field.key]?.[0], field.hint);
          return (
            <FormField
              key={field.key}
              id={id}
              label={field.label}
              optional={field.optional}
              hint={field.hint}
              error={errors[field.key]?.[0]}
              className={
                field.type === 'textarea' || field.type === 'resources' ? 'cm-span-2' : undefined
              }
            >
              {field.type === 'textarea' ? (
                <textarea
                  {...a11y}
                  className="input-field"
                  rows={3}
                  value={values[field.key] ?? ''}
                  onChange={(e) => update(field.key, e.target.value)}
                />
              ) : field.type === 'select' ? (
                <select
                  {...a11y}
                  className="input-field"
                  value={values[field.key] ?? ''}
                  onChange={(e) => update(field.key, e.target.value)}
                >
                  <option value="">{field.optional ? 'None' : 'Choose an option'}</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : field.type === 'resources' ? (
                <select
                  {...a11y}
                  className="input-field"
                  multiple
                  value={(values.resourceIds ?? '').split(',').filter(Boolean)}
                  onChange={(e) =>
                    update(
                      'resourceIds',
                      Array.from(e.target.selectedOptions, (o) => o.value).join(','),
                    )
                  }
                >
                  {courses.resources
                    .filter((r) => r.courseId === selectedCourse?.id)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                </select>
              ) : (
                <input
                  {...a11y}
                  className="input-field"
                  type={field.type ?? 'text'}
                  value={values[field.key] ?? ''}
                  min={field.min}
                  step={field.step ?? (field.type === 'number' ? '1' : undefined)}
                  onChange={(e) => update(field.key, e.target.value)}
                />
              )}
            </FormField>
          );
        })}
      </div>
      {request.table === 'nodes' && (
        <p className="em-note">
          The hierarchy stays {NODE_KINDS.join(' → ')}. Use the arrow controls to change display
          order. Topic completion is shared with Topic Tracking; linked learning-topic status is
          independent.
        </p>
      )}
      <div className="cm-dialog-footer">
        <button type="button" className="button secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="button primary" type="submit">
          {request.id ? 'Save changes' : 'Create record'}
        </button>
      </div>
    </form>
  );
}
