'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  CATEGORY_LABELS,
  COURSE_CATEGORIES,
  COURSE_ICON_LABELS,
  COURSE_ICONS,
  COURSE_STATUS_LABELS,
  COURSE_STATUSES,
  COURSE_TONE_LABELS,
  COURSE_TONES,
} from '../constants';
import { toCourseFormValues } from '../lib/mappers';
import { getCourseProgress } from '../lib/progress';
import { courseFormSchema, type CourseFormValues } from '../schemas';
import { useCourses, type CourseFormRequest } from '../state/courses-context';
import { CourseDialog } from './course-dialog';
import { COURSE_ICON_COMPONENTS, CourseVisual } from './course-visual';
import { fieldA11y, FormField } from '@/components/ui/form-field';
import { SessionNote } from './session-note';

interface CourseFormDialogProps {
  request: CourseFormRequest | null;
  onClose: () => void;
  onCreated: (id: string) => void;
}

/** Shared create / edit course dialog (rendered once by the provider). */
export function CourseFormDialog({ request, onClose, onCreated }: CourseFormDialogProps) {
  const { state, createCourse, updateCourse } = useCourses();
  const course = request?.courseId
    ? state.courses.find((item) => item.id === request.courseId)
    : undefined;
  const isEdit = Boolean(course);
  const open = request !== null;

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: toCourseFormValues(course),
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(toCourseFormValues(course));
    // Reset only when the dialog opens for a (possibly different) course.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.courseId]);

  const [tone, icon, status] = useWatch({ control, name: ['tone', 'icon', 'status'] });
  const progress = course ? getCourseProgress(state, course.id) : null;
  const openTopics = progress ? progress.totalTopics - progress.completedTopics : 0;

  const onSubmit = handleSubmit((values) => {
    const result = course ? updateCourse(course.id, values) : createCourse(values);
    if (!result.ok) {
      for (const [field, messages] of Object.entries(result.error.fieldErrors ?? {})) {
        setError(field as keyof CourseFormValues, { message: messages[0] });
      }
      return;
    }
    onClose();
    if (!course) onCreated(result.data.id);
  });

  return (
    <CourseDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={isEdit ? 'Edit course' : 'Add a course'}
      description={
        isEdit
          ? 'Update the course details. Progress is calculated from its topics.'
          : 'Create a course, then build its curriculum with sections and topics.'
      }
      size="wide"
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <div className="cm-form-grid">
          <FormField
            id="course-title"
            label="Course title"
            error={errors.title?.message}
            className="cm-span-2"
          >
            <input
              className="input-field"
              autoComplete="off"
              {...fieldA11y('course-title', errors.title?.message)}
              {...register('title')}
            />
          </FormField>
          <FormField
            id="course-description"
            label="Description"
            optional
            error={errors.description?.message}
            className="cm-span-2"
          >
            <textarea
              className="input-field cm-textarea"
              rows={3}
              {...fieldA11y('course-description', errors.description?.message)}
              {...register('description')}
            />
          </FormField>
          <FormField id="course-category" label="Category" error={errors.category?.message}>
            <select
              className="input-field"
              {...fieldA11y('course-category', errors.category?.message)}
              {...register('category')}
            >
              {COURSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            id="course-instructor"
            label="Instructor or source"
            optional
            error={errors.instructor?.message}
          >
            <input
              className="input-field"
              placeholder="e.g. NPTEL, university, self-paced"
              {...fieldA11y('course-instructor', errors.instructor?.message)}
              {...register('instructor')}
            />
          </FormField>
          <FormField
            id="course-start"
            label="Start date"
            optional
            error={errors.startDate?.message}
          >
            <input
              type="date"
              className="input-field"
              {...fieldA11y('course-start', errors.startDate?.message)}
              {...register('startDate')}
            />
          </FormField>
          <FormField
            id="course-target"
            label="Target completion date"
            optional
            error={errors.targetDate?.message}
          >
            <input
              type="date"
              className="input-field"
              {...fieldA11y('course-target', errors.targetDate?.message)}
              {...register('targetDate')}
            />
          </FormField>
          <FormField
            id="course-status"
            label="Course status"
            error={errors.status?.message}
            hint={
              status === 'completed' && openTopics > 0
                ? `${openTopics} topic${openTopics === 1 ? ' is' : 's are'} still open — progress remains ${progress?.percent ?? 0}%.`
                : 'Status updates automatically as you complete topics.'
            }
            className="cm-span-2"
          >
            <select
              className="input-field"
              {...fieldA11y('course-status', errors.status?.message, 'hint')}
              {...register('status')}
            >
              {COURSE_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {COURSE_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <fieldset className="cm-visual-picker">
          <legend className="cm-label">Course visual</legend>
          <div className="cm-visual-preview">
            <CourseVisual tone={tone} icon={icon} size="lg" />
            <span>Preview</span>
          </div>
          <div className="cm-picker-group" role="radiogroup" aria-label="Colour">
            {COURSE_TONES.map((value) => (
              <label key={value} className={`cm-swatch ${value}`}>
                <input type="radio" value={value} {...register('tone')} />
                <span className="sr-only">{COURSE_TONE_LABELS[value]} colour</span>
              </label>
            ))}
          </div>
          <div className="cm-picker-group" role="radiogroup" aria-label="Icon">
            {COURSE_ICONS.map((value) => {
              const Icon = COURSE_ICON_COMPONENTS[value];
              return (
                <label key={value} className="cm-icon-option">
                  <input type="radio" value={value} {...register('icon')} />
                  <Icon size={17} aria-hidden="true" />
                  <span className="sr-only">{COURSE_ICON_LABELS[value]} icon</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <SessionNote />

        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary" disabled={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create course'}
          </button>
        </div>
      </form>
    </CourseDialog>
  );
}
