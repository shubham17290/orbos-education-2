'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Link2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import {
  CATEGORY_LABELS,
  COURSE_CATEGORIES,
  FeatureFormDialog,
  fieldA11y,
  FormField,
} from '@/features/courses';
import type { Id } from '@/types';
import { toSubjectFormValues } from '../lib/mappers';
import { getSubjectProgress } from '../lib/subjects';
import { subjectFormSchema, type SubjectFormValues } from '../schemas';
import { usePlanner } from '../state/planner-context';
import { applyResultErrors, CourseOptions, PriorityOptions } from './form-helpers';

export function SubjectFormDialog({
  subjectId,
  courseId,
  onClose,
}: {
  subjectId?: Id;
  courseId?: Id;
  onClose: () => void;
}) {
  const { state, courseData, createSubject, updateSubject } = usePlanner();
  const subject = subjectId ? state.subjects.find((item) => item.id === subjectId) : undefined;
  const initial = toSubjectFormValues(subject);
  if (!subject && courseId) initial.courseId = courseId;
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<SubjectFormValues>({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: initial,
    mode: 'onTouched',
  });
  const [linkedCourseId, sectionId] = useWatch({ control, name: ['courseId', 'sectionId'] });
  const sections = courseData.sections
    .filter((section) => section.courseId === linkedCourseId)
    .sort((a, b) => a.order - b.order);
  const preview = linkedCourseId
    ? getSubjectProgress(
        {
          ...(subject ?? toPreviewSubject()),
          courseId: linkedCourseId,
          sectionId: sectionId || null,
        },
        courseData,
      )
    : null;
  const courseField = register('courseId');

  const onSubmit = handleSubmit((values) => {
    const result = subject ? updateSubject(subject.id, values) : createSubject(values);
    if (result.ok) onClose();
    else applyResultErrors(result, setError, 'name');
  });

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={subject ? 'Edit subject' : 'Add a subject'}
      description="Link a subject to one of your courses to track it with that course's topics."
      size="wide"
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="pl-subject-name" label="Subject name" error={errors.name?.message}>
          <input
            className="input-field"
            autoComplete="off"
            placeholder="e.g. Operating Systems"
            {...fieldA11y('pl-subject-name', errors.name?.message)}
            {...register('name')}
          />
        </FormField>
        <FormField
          id="pl-subject-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('pl-subject-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField
            id="pl-subject-course"
            label="Associated course"
            optional
            error={errors.courseId?.message}
          >
            <select
              className="input-field"
              {...fieldA11y('pl-subject-course', errors.courseId?.message)}
              {...courseField}
              onChange={(event) => {
                void courseField.onChange(event);
                setValue('sectionId', '');
              }}
            >
              <CourseOptions courses={courseData.courses} emptyLabel="Not linked to a course" />
            </select>
          </FormField>
          <FormField
            id="pl-subject-section"
            label="Course section"
            optional
            error={errors.sectionId?.message}
            hint={
              linkedCourseId
                ? 'Leave as “Whole course” to use every topic.'
                : 'Select a course first.'
            }
          >
            <select
              className="input-field"
              disabled={!linkedCourseId}
              {...fieldA11y('pl-subject-section', errors.sectionId?.message, 'hint')}
              {...register('sectionId')}
            >
              <option value="">Whole course</option>
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.title}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        {preview ? (
          <p className="pl-duration" aria-live="polite">
            <Link2 size={14} aria-hidden="true" />
            Progress will use {preview.totalTopics} existing topic
            {preview.totalTopics === 1 ? '' : 's'} ({preview.completedTopics} completed) — no topics
            are copied.
          </p>
        ) : (
          <div className="cm-form-grid">
            <FormField
              id="pl-subject-total"
              label="Total topics"
              optional
              error={errors.manualTotalTopics?.message}
              hint="Only for subjects without a course."
            >
              <input
                className="input-field"
                inputMode="numeric"
                {...fieldA11y('pl-subject-total', errors.manualTotalTopics?.message, 'hint')}
                {...register('manualTotalTopics')}
              />
            </FormField>
            <FormField
              id="pl-subject-completed"
              label="Completed topics"
              optional
              error={errors.manualCompletedTopics?.message}
            >
              <input
                className="input-field"
                inputMode="numeric"
                {...fieldA11y('pl-subject-completed', errors.manualCompletedTopics?.message)}
                {...register('manualCompletedTopics')}
              />
            </FormField>
          </div>
        )}
        <div className="cm-form-grid">
          <FormField id="pl-subject-category" label="Category" error={errors.category?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-subject-category', errors.category?.message)}
              {...register('category')}
            >
              {COURSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="pl-subject-priority" label="Priority" error={errors.priority?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-subject-priority', errors.priority?.message)}
              {...register('priority')}
            >
              <PriorityOptions />
            </select>
          </FormField>
          <FormField
            id="pl-subject-target"
            label="Target completion date"
            optional
            error={errors.targetDate?.message}
          >
            <input
              type="date"
              className="input-field"
              {...fieldA11y('pl-subject-target', errors.targetDate?.message)}
              {...register('targetDate')}
            />
          </FormField>
        </div>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {subject ? 'Save subject' : 'Add subject'}
          </button>
        </div>
      </form>
    </FeatureFormDialog>
  );
}

function toPreviewSubject() {
  return {
    id: '__preview__',
    name: '',
    description: '',
    category: 'computer-science',
    courseId: null,
    sectionId: null,
    priority: 'medium' as const,
    targetDate: null,
    manualTotalTopics: null,
    manualCompletedTopics: null,
    createdAt: '',
    updatedAt: '',
  };
}
