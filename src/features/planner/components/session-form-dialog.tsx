'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, TriangleAlert } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { FeatureFormDialog, fieldA11y, FormField } from '@/features/courses';
import type { Id } from '@/types';
import { SESSION_STATUS_LABELS, SESSION_STATUSES } from '../constants';
import {
  formatMinutes,
  formatTimeRange,
  isValidDate,
  isValidTime,
  minutesBetween,
} from '../lib/dates';
import { defaultActualMinutes, toSessionFormValues, type SessionDefaults } from '../lib/mappers';
import { findOverlaps } from '../lib/sessions';
import { sessionFormSchema, type SessionFormValues } from '../schemas';
import { usePlanner } from '../state/planner-context';
import { applyResultErrors, CourseOptions, PriorityOptions, TopicOptions } from './form-helpers';

export function SessionFormDialog({
  sessionId,
  defaults,
  onClose,
}: {
  sessionId?: Id;
  defaults?: Partial<SessionDefaults>;
  onClose: () => void;
}) {
  const { state, today, courseData, lookup, createSession, updateSession } = usePlanner();
  const session = sessionId ? state.sessions.find((item) => item.id === sessionId) : undefined;
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    control,
    getValues,
    formState: { errors },
  } = useForm<SessionFormValues>({
    resolver: zodResolver(sessionFormSchema),
    defaultValues: toSessionFormValues(session, { date: today, ...defaults }),
    mode: 'onTouched',
  });
  const [courseId, date, startTime, endTime, status] = useWatch({
    control,
    name: ['courseId', 'date', 'startTime', 'endTime', 'status'],
  });

  const timesValid = isValidTime(startTime) && isValidTime(endTime);
  const duration = timesValid ? minutesBetween(startTime, endTime) : 0;
  const overlaps =
    timesValid && duration > 0 && isValidDate(date)
      ? findOverlaps(
          { id: sessionId ?? '__new__', date, startTime, endTime, status },
          state.sessions,
        )
      : [];

  const subjectField = register('subjectId');
  const courseField = register('courseId');
  const statusField = register('status');

  const onSubmit = handleSubmit((values) => {
    const result = session ? updateSession(session.id, values) : createSession(values);
    if (result.ok) onClose();
    else applyResultErrors(result, setError, 'title');
  });

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={session ? 'Edit study session' : 'Add a study session'}
      description="Plan focused study time for a subject, course or topic."
      size="wide"
    >
      <form className="cm-form" onSubmit={onSubmit} noValidate>
        <FormField id="pl-session-title" label="Session title" error={errors.title?.message}>
          <input
            className="input-field"
            autoComplete="off"
            placeholder="e.g. Paging numericals"
            {...fieldA11y('pl-session-title', errors.title?.message)}
            {...register('title')}
          />
        </FormField>
        <div className="cm-form-grid">
          <FormField
            id="pl-session-subject"
            label="Subject"
            optional
            error={errors.subjectId?.message}
            hint="Choosing a linked subject also selects its course."
          >
            <select
              className="input-field"
              {...fieldA11y('pl-session-subject', errors.subjectId?.message, 'hint')}
              {...subjectField}
              onChange={(event) => {
                void subjectField.onChange(event);
                const subject = lookup.subject(event.target.value);
                if (subject?.courseId && subject.courseId !== getValues('courseId')) {
                  setValue('courseId', subject.courseId, { shouldValidate: false });
                  setValue('topicId', '');
                }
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
            id="pl-session-course"
            label="Course"
            optional
            error={errors.courseId?.message}
          >
            <select
              className="input-field"
              {...fieldA11y('pl-session-course', errors.courseId?.message)}
              {...courseField}
              onChange={(event) => {
                void courseField.onChange(event);
                setValue('topicId', '');
              }}
            >
              <CourseOptions courses={courseData.courses} />
            </select>
          </FormField>
          <FormField
            id="pl-session-topic"
            label="Topic"
            optional
            error={errors.topicId?.message}
            hint={
              courseId
                ? 'Topics come from the selected course.'
                : 'Select a course to choose a topic.'
            }
            className="cm-span-2"
          >
            <select
              className="input-field"
              disabled={!courseId}
              {...fieldA11y('pl-session-topic', errors.topicId?.message, 'hint')}
              {...register('topicId')}
            >
              {courseId ? (
                <TopicOptions courseData={courseData} courseId={courseId} />
              ) : (
                <option value="">No specific topic</option>
              )}
            </select>
          </FormField>
          <FormField id="pl-session-date" label="Date" error={errors.date?.message}>
            <input
              type="date"
              className="input-field"
              {...fieldA11y('pl-session-date', errors.date?.message)}
              {...register('date')}
            />
          </FormField>
          <FormField id="pl-session-priority" label="Priority" error={errors.priority?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-session-priority', errors.priority?.message)}
              {...register('priority')}
            >
              <PriorityOptions />
            </select>
          </FormField>
          <FormField id="pl-session-start" label="Start time" error={errors.startTime?.message}>
            <input
              type="time"
              className="input-field"
              {...fieldA11y('pl-session-start', errors.startTime?.message)}
              {...register('startTime')}
            />
          </FormField>
          <FormField id="pl-session-end" label="End time" error={errors.endTime?.message}>
            <input
              type="time"
              className="input-field"
              {...fieldA11y('pl-session-end', errors.endTime?.message)}
              {...register('endTime')}
            />
          </FormField>
        </div>

        <p className="pl-duration" aria-live="polite">
          <CalendarClock size={14} aria-hidden="true" />
          {duration > 0 ? (
            <>
              Planned duration: <strong>{formatMinutes(duration)}</strong>
            </>
          ) : (
            'Planned duration is calculated from the start and end time.'
          )}
        </p>
        {overlaps.length > 0 && (
          <div className="pl-warning" role="status">
            <TriangleAlert size={15} aria-hidden="true" />
            <div>
              <strong>
                Overlaps with{' '}
                {overlaps.length === 1 ? 'another session' : `${overlaps.length} sessions`}.
              </strong>{' '}
              You can still save it.
              <ul>
                {overlaps.map((item) => (
                  <li key={item.id}>
                    {item.title} · {formatTimeRange(item.startTime, item.endTime)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="cm-form-grid">
          <FormField id="pl-session-status" label="Status" error={errors.status?.message}>
            <select
              className="input-field"
              {...fieldA11y('pl-session-status', errors.status?.message)}
              {...statusField}
              onChange={(event) => {
                void statusField.onChange(event);
                if (event.target.value === 'completed' && !getValues('actualMinutes')) {
                  setValue('actualMinutes', defaultActualMinutes(getValues()));
                }
              }}
            >
              {SESSION_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {SESSION_STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>
          {status === 'completed' ? (
            <FormField
              id="pl-session-actual"
              label="Minutes studied"
              error={errors.actualMinutes?.message}
              hint="The completion record used by progress analytics."
            >
              <input
                className="input-field"
                inputMode="numeric"
                {...fieldA11y('pl-session-actual', errors.actualMinutes?.message, 'hint')}
                {...register('actualMinutes')}
              />
            </FormField>
          ) : (
            <div aria-hidden="true" />
          )}
        </div>
        <FormField
          id="pl-session-description"
          label="Notes"
          optional
          error={errors.description?.message}
        >
          <textarea
            className="input-field cm-textarea"
            rows={2}
            {...fieldA11y('pl-session-description', errors.description?.message)}
            {...register('description')}
          />
        </FormField>
        <div className="cm-dialog-footer">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button primary">
            {session ? 'Save session' : 'Add session'}
          </button>
        </div>
      </form>
    </FeatureFormDialog>
  );
}
