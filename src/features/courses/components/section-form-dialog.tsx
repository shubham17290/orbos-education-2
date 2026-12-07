'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Id } from '@/types';
import { sectionFormSchema, type SectionFormValues } from '../schemas';
import { useCourses } from '../state/courses-context';
import { CourseDialog } from './course-dialog';
import { fieldA11y, FormField } from '@/components/ui/form-field';

export function SectionFormDialog({
  courseId,
  request,
  onClose,
}: {
  courseId: Id;
  request: { sectionId?: Id } | null;
  onClose: () => void;
}) {
  const { state, createSection, updateSection } = useCourses();
  const section = request?.sectionId
    ? state.sections.find((item) => item.id === request.sectionId)
    : undefined;
  const open = request !== null;
  const defaults: SectionFormValues = {
    title: section?.title ?? '',
    description: section?.description ?? '',
  };
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SectionFormValues>({
    resolver: zodResolver(sectionFormSchema),
    defaultValues: defaults,
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.sectionId]);

  const onSubmit = handleSubmit((values) => {
    const result = section ? updateSection(section.id, values) : createSection(courseId, values);
    if (result.ok) onClose();
  });

  return (
    <CourseDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={section ? 'Edit section' : 'Add a section'}
      description="Sections group related topics, such as a unit or chapter."
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="section-title" label="Section title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            {...fieldA11y('section-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <FormField
          id="section-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={3}
            {...fieldA11y('section-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {section ? 'Save section' : 'Add section'}
          </button>
        </div>
      </form>
    </CourseDialog>
  );
}
