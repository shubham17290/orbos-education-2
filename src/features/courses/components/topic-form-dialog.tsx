'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { Id } from '@/types';
import { TOPIC_STATUS_LABELS, TOPIC_STATUSES } from '../constants';
import { toTopicFormValues } from '../lib/mappers';
import { getCourseSections } from '../lib/progress';
import { topicFormSchema, type TopicFormValues } from '../schemas';
import { useCourses } from '../state/courses-context';
import { CourseDialog } from './course-dialog';
import { fieldA11y, FormField } from '@/components/ui/form-field';

export function TopicFormDialog({
  courseId,
  request,
  onClose,
}: {
  courseId: Id;
  request: { topicId?: Id; sectionId?: Id } | null;
  onClose: () => void;
}) {
  const { state, createTopic, updateTopic } = useCourses();
  const topic = request?.topicId
    ? state.topics.find((item) => item.id === request.topicId)
    : undefined;
  const sections = getCourseSections(state, courseId);
  const open = request !== null;
  const defaults = toTopicFormValues(topic, request?.sectionId ?? sections[0]?.id ?? '');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TopicFormValues>({
    resolver: zodResolver(topicFormSchema),
    defaultValues: defaults,
    mode: 'onTouched',
  });

  useEffect(() => {
    if (open) reset(defaults);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, request?.topicId, request?.sectionId]);

  const onSubmit = handleSubmit((values) => {
    const result = topic ? updateTopic(topic.id, values) : createTopic(values);
    if (result.ok) onClose();
  });

  return (
    <CourseDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={topic ? 'Edit topic' : 'Add a topic'}
      description="Topics are the individual units you study and complete."
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="topic-title" label="Topic title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            {...fieldA11y('topic-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <FormField
          id="topic-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('topic-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField id="topic-section" label="Section" error={errors.sectionId?.message}>
            <select
              className="input-field"
              {...fieldA11y('topic-section', errors.sectionId?.message)}
              {...register('sectionId')}
            >
              {sections.map((section, index) => (
                <option key={section.id} value={section.id}>
                  {String(index + 1).padStart(2, '0')} · {section.title}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="topic-status" label="Status" error={errors.status?.message}>
            <select
              className="input-field"
              {...fieldA11y('topic-status', errors.status?.message)}
              {...register('status')}
            >
              {TOPIC_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {TOPIC_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            id="topic-minutes"
            label="Estimated duration (minutes)"
            optional
            error={errors.estimatedMinutes?.message}
            hint="Between 5 and 600 minutes."
            className="cm-span-2"
          >
            <input
              className="input-field"
              inputMode="numeric"
              {...fieldA11y('topic-minutes', errors.estimatedMinutes?.message, 'hint')}
              {...register('estimatedMinutes')}
            />
          </FormField>
        </div>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {topic ? 'Save topic' : 'Add topic'}
          </button>
        </div>
      </form>
    </CourseDialog>
  );
}
