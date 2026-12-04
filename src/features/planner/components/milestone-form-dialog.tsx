'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FeatureFormDialog, fieldA11y, FormField } from '@/features/courses';
import type { Id } from '@/types';
import { MILESTONE_STATUS_LABELS, MILESTONE_STATUSES } from '../constants';
import { addDays } from '../lib/dates';
import { toMilestoneFormValues } from '../lib/mappers';
import { milestoneFormSchema, type MilestoneFormValues } from '../schemas';
import { usePlanner } from '../state/planner-context';
import { applyResultErrors, CourseOptions, PriorityOptions } from './form-helpers';

export function MilestoneFormDialog({
  milestoneId,
  courseId,
  subjectId,
  onClose,
}: {
  milestoneId?: Id;
  courseId?: Id;
  subjectId?: Id;
  onClose: () => void;
}) {
  const { state, today, courseData, lookup, createMilestone, updateMilestone } = usePlanner();
  const milestone = milestoneId
    ? state.milestones.find((item) => item.id === milestoneId)
    : undefined;
  const initial = toMilestoneFormValues(milestone, addDays(today, 14));
  if (!milestone) {
    if (subjectId) {
      initial.subjectId = subjectId;
      initial.courseId = lookup.subject(subjectId)?.courseId ?? '';
    }
    if (courseId) initial.courseId = courseId;
  }
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<MilestoneFormValues>({
    resolver: zodResolver(milestoneFormSchema),
    defaultValues: initial,
    mode: 'onTouched',
  });
  const status = useWatch({ control, name: 'status' });
  const statusField = register('status');
  const subjectField = register('subjectId');

  const onSubmit = handleSubmit((values) => {
    const result = milestone ? updateMilestone(milestone.id, values) : createMilestone(values);
    if (result.ok) onClose();
    else applyResultErrors(result, setError, 'title');
  });

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={milestone ? 'Edit milestone' : 'Add a milestone'}
      description="A dated goal for a course or subject — finish a unit, a syllabus or a revision pass."
      size="wide"
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="pl-milestone-title" label="Milestone title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            placeholder="e.g. Complete the DBMS syllabus"
            {...fieldA11y('pl-milestone-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <FormField
          id="pl-milestone-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('pl-milestone-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField
            id="pl-milestone-subject"
            label="Subject"
            optional
            error={errors.subjectId?.message}
          >
            <select
              className="input-field"
              {...fieldA11y('pl-milestone-subject', errors.subjectId?.message)}
              {...subjectField}
              onChange={(event) => {
                void subjectField.onChange(event);
                const subject = lookup.subject(event.target.value);
                if (subject?.courseId) setValue('courseId', subject.courseId);
              }}
            >
              <option value="">No subject</option>
              {state.subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            id="pl-milestone-course"
            label="Course"
            optional
            error={errors.courseId?.message}
          >
            <select
              className="input-field"
              {...fieldA11y('pl-milestone-course', errors.courseId?.message)}
              {...register('courseId')}
            >
              <CourseOptions courses={courseData.courses} />
            </select>
          </FormField>
          <FormField
            id="pl-milestone-target"
            label="Target date"
            error={errors.targetDate?.message}
          >
            <input
              type="date"
              className="input-field"
              {...fieldA11y('pl-milestone-target', errors.targetDate?.message)}
              {...register('targetDate')}
            />
          </FormField>
          <FormField id="pl-milestone-priority" label="Priority" error={errors.priority?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-milestone-priority', errors.priority?.message)}
              {...register('priority')}
            >
              <PriorityOptions />
            </select>
          </FormField>
          <FormField id="pl-milestone-status" label="Status" error={errors.status?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-milestone-status', errors.status?.message)}
              {...statusField}
              onChange={(event) => {
                void statusField.onChange(event);
                if (event.target.value === 'completed' && !getValues('completedDate')) {
                  setValue('completedDate', today);
                }
              }}
            >
              {MILESTONE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {MILESTONE_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
          {status === 'completed' && (
            <FormField
              id="pl-milestone-completed"
              label="Completion date"
              error={errors.completedDate?.message}
            >
              <input
                type="date"
                className="input-field"
                {...fieldA11y('pl-milestone-completed', errors.completedDate?.message)}
                {...register('completedDate')}
              />
            </FormField>
          )}
        </div>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {milestone ? 'Save milestone' : 'Add milestone'}
          </button>
        </div>
      </form>
    </FeatureFormDialog>
  );
}
