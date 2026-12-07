'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { Id } from '@/types';
import { LINK_RESOURCE_TYPES, RESOURCE_TYPE_LABELS, RESOURCE_TYPES } from '../constants';
import { toResourceFormValues } from '../lib/mappers';
import { getCourseSections, getSectionTopics } from '../lib/progress';
import { resourceFormSchema, type ResourceFormValues } from '../schemas';
import { useCourses } from '../state/courses-context';
import { CourseDialog } from './course-dialog';
import { fieldA11y, FormField } from '@/components/ui/form-field';

const LINK_TYPES: readonly string[] = LINK_RESOURCE_TYPES;

export function ResourceFormDialog({
  courseId,
  request,
  onClose,
}: {
  courseId: Id;
  request: { resourceId?: Id; topicId?: Id } | null;
  onClose: () => void;
}) {
  const { state, createResource, updateResource } = useCourses();
  const resource = request?.resourceId
    ? state.resources.find((item) => item.id === request.resourceId)
    : undefined;
  const open = request !== null;
  const defaults = toResourceFormValues(resource, request?.topicId ?? '');
  const sections = getCourseSections(state, courseId);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ResourceFormValues>({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: defaults,
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.resourceId, request?.topicId]);

  const type = useWatch({ control, name: 'type' });
  const linkOnly = LINK_TYPES.includes(type);

  const onSubmit = handleSubmit((values) => {
    const result = resource
      ? updateResource(resource.id, values)
      : createResource(courseId, values);
    if (result.ok) onClose();
  });

  return (
    <CourseDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={resource ? 'Edit resource' : 'Add a resource'}
      description="Link to learning material or note where to find it. Files are not uploaded."
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="resource-title" label="Resource title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            {...fieldA11y('resource-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField id="resource-type" label="Resource type" error={errors.type?.message}>
            <select
              className="input-field"
              {...fieldA11y('resource-type', errors.type?.message)}
              {...register('type')}
            >
              {RESOURCE_TYPES.map((value) => (
                <option key={value} value={value}>
                  {RESOURCE_TYPE_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="resource-topic" label="Associated topic" optional>
            <select className="input-field" id="resource-topic" {...register('topicId')}>
              <option value="">Whole course</option>
              {sections.map((section) => (
                <optgroup key={section.id} label={section.title}>
                  {getSectionTopics(state, section.id).map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </FormField>
        </div>
        <FormField
          id="resource-reference"
          label={linkOnly ? 'URL' : 'URL or reference'}
          error={errors.reference?.message}
          hint={
            linkOnly
              ? 'A full web address, e.g. https://react.dev/learn'
              : 'A web address, or where to find it — e.g. “Kurose & Ross, chapter 4”.'
          }
        >
          <input
            className="input-field"
            type="text"
            inputMode={linkOnly ? 'url' : 'text'}
            autoComplete="off"
            spellCheck={false}
            {...fieldA11y('resource-reference', errors.reference?.message, 'hint')}
            {...register('reference')}
          />
        </FormField>
        <FormField
          id="resource-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('resource-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {resource ? 'Save resource' : 'Add resource'}
          </button>
        </div>
      </form>
    </CourseDialog>
  );
}
