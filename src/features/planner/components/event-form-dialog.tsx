'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FeatureFormDialog, fieldA11y, FormField } from '@/features/courses';
import type { Id } from '@/types';
import {
  CALENDAR_TYPE_LABELS,
  EVENT_STATUS_LABELS,
  EVENT_STATUSES,
  EVENT_TYPES,
} from '../constants';
import { toEventFormValues } from '../lib/mappers';
import { eventFormSchema, type EventFormValues } from '../schemas';
import { usePlanner } from '../state/planner-context';
import { applyResultErrors, CourseOptions, PriorityOptions } from './form-helpers';

export function EventFormDialog({
  eventId,
  date,
  courseId,
  subjectId,
  onClose,
}: {
  eventId?: Id;
  date?: string;
  courseId?: Id;
  subjectId?: Id;
  onClose: () => void;
}) {
  const { state, today, courseData, lookup, createEvent, updateEvent } = usePlanner();
  const event = eventId ? state.events.find((item) => item.id === eventId) : undefined;
  const initial = toEventFormValues(event, date ?? today);
  if (!event) {
    if (courseId) initial.courseId = courseId;
    if (subjectId) initial.subjectId = subjectId;
  }
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: initial,
    mode: 'onTouched',
  });
  const allDay = useWatch({ control, name: 'allDay' });
  const subjectField = register('subjectId');

  const onSubmit = handleSubmit((values) => {
    const result = event ? updateEvent(event.id, values) : createEvent(values);
    if (result.ok) onClose();
    else applyResultErrors(result, setError, 'title');
  });

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={event ? 'Edit academic event' : 'Add an academic event'}
      description="Examinations, deadlines, revision blocks, projects and other academic dates."
      size="wide"
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="pl-event-title" label="Event title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            placeholder="e.g. DBMS mid-semester exam"
            {...fieldA11y('pl-event-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField id="pl-event-type" label="Event type" error={errors.type?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-event-type', errors.type?.message)}
              {...register('type')}
            >
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {CALENDAR_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="pl-event-priority" label="Priority" error={errors.priority?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-event-priority', errors.priority?.message)}
              {...register('priority')}
            >
              <PriorityOptions />
            </select>
          </FormField>
          <FormField id="pl-event-start-date" label="Start date" error={errors.startDate?.message}>
            <input
              type="date"
              className="input-field"
              {...fieldA11y('pl-event-start-date', errors.startDate?.message)}
              {...register('startDate')}
            />
          </FormField>
          <FormField
            id="pl-event-end-date"
            label="End date"
            optional
            error={errors.endDate?.message}
            hint="For events spanning several days."
          >
            <input
              type="date"
              className="input-field"
              {...fieldA11y('pl-event-end-date', errors.endDate?.message, 'hint')}
              {...register('endDate')}
            />
          </FormField>
        </div>
        <label className="pl-checkbox-row">
          <input type="checkbox" {...register('allDay')} />
          All-day event
        </label>
        {!allDay && (
          <div className="cm-form-grid">
            <FormField
              id="pl-event-start-time"
              label="Start time"
              error={errors.startTime?.message}
            >
              <input
                type="time"
                className="input-field"
                {...fieldA11y('pl-event-start-time', errors.startTime?.message)}
                {...register('startTime')}
              />
            </FormField>
            <FormField
              id="pl-event-end-time"
              label="End time"
              optional
              error={errors.endTime?.message}
            >
              <input
                type="time"
                className="input-field"
                {...fieldA11y('pl-event-end-time', errors.endTime?.message)}
                {...register('endTime')}
              />
            </FormField>
          </div>
        )}
        <div className="cm-form-grid">
          <FormField
            id="pl-event-subject"
            label="Subject"
            optional
            error={errors.subjectId?.message}
          >
            <select
              className="input-field"
              {...fieldA11y('pl-event-subject', errors.subjectId?.message)}
              {...subjectField}
              onChange={(change) => {
                void subjectField.onChange(change);
                const subject = lookup.subject(change.target.value);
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
          <FormField id="pl-event-course" label="Course" optional error={errors.courseId?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-event-course', errors.courseId?.message)}
              {...register('courseId')}
            >
              <CourseOptions courses={courseData.courses} />
            </select>
          </FormField>
          <FormField id="pl-event-status" label="Status" error={errors.status?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-event-status', errors.status?.message)}
              {...register('status')}
            >
              {EVENT_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {EVENT_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
        </div>
        <FormField
          id="pl-event-description"
          label="Description"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('pl-event-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {event ? 'Save event' : 'Add event'}
          </button>
        </div>
      </form>
    </FeatureFormDialog>
  );
}
