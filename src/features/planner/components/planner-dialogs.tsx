'use client';

import { useState } from 'react';
import { ConfirmDialog, FeatureFormDialog, fieldA11y, FormField } from '@/features/courses';
import type { Id } from '@/types';
import { formatMinutes, formatTimeRange } from '../lib/dates';
import { plannedMinutes } from '../lib/sessions';
import { usePlanner, type DeleteTarget } from '../state/planner-context';
import {
  EventDetailsDialog,
  MilestoneDetailsDialog,
  SessionDetailsDialog,
  SubjectDetailsDialog,
} from './details-dialogs';
import { EventFormDialog } from './event-form-dialog';
import { MilestoneFormDialog } from './milestone-form-dialog';
import { SessionFormDialog } from './session-form-dialog';
import { SubjectFormDialog } from './subject-form-dialog';

/** Renders whichever planner dialog is open. Mounted once by <PlannerProvider>. */
export function PlannerDialogs() {
  const { dialog, closeDialog } = usePlanner();
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'session-form':
      return (
        <SessionFormDialog
          sessionId={dialog.sessionId}
          defaults={dialog.defaults}
          onClose={closeDialog}
        />
      );
    case 'event-form':
      return (
        <EventFormDialog
          eventId={dialog.eventId}
          date={dialog.date}
          courseId={dialog.courseId}
          subjectId={dialog.subjectId}
          onClose={closeDialog}
        />
      );
    case 'subject-form':
      return (
        <SubjectFormDialog
          subjectId={dialog.subjectId}
          courseId={dialog.courseId}
          onClose={closeDialog}
        />
      );
    case 'milestone-form':
      return (
        <MilestoneFormDialog
          milestoneId={dialog.milestoneId}
          courseId={dialog.courseId}
          subjectId={dialog.subjectId}
          onClose={closeDialog}
        />
      );
    case 'session-details':
      return <SessionDetailsDialog sessionId={dialog.sessionId} onClose={closeDialog} />;
    case 'event-details':
      return <EventDetailsDialog eventId={dialog.eventId} onClose={closeDialog} />;
    case 'subject-details':
      return <SubjectDetailsDialog subjectId={dialog.subjectId} onClose={closeDialog} />;
    case 'milestone-details':
      return <MilestoneDetailsDialog milestoneId={dialog.milestoneId} onClose={closeDialog} />;
    case 'complete-session':
      return (
        <CompleteSessionDialog
          sessionId={dialog.sessionId}
          minutes={dialog.minutes}
          onClose={closeDialog}
        />
      );
    case 'confirm-delete':
      return <DeleteDialog target={dialog.target} onClose={closeDialog} />;
  }
}

function CompleteSessionDialog({
  sessionId,
  minutes,
  onClose,
}: {
  sessionId: Id;
  minutes?: number;
  onClose: () => void;
}) {
  const { state, lookup, completeSession, discardTimer } = usePlanner();
  const session = state.sessions.find((item) => item.id === sessionId);
  const [value, setValue] = useState(() =>
    String(minutes ?? (session ? plannedMinutes(session) : 60)),
  );
  const [completeTopic, setCompleteTopic] = useState(false);
  const [error, setError] = useState<string | undefined>();
  if (!session) return null;
  const topic = lookup.topic(session.topicId);
  const fromTimer = minutes !== undefined;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = /^\d+$/.test(value.trim()) ? Number(value.trim()) : Number.NaN;
    const result = completeSession(session.id, parsed, { completeTopic });
    if (!result.ok) {
      setError(result.error.fieldErrors?.actualMinutes?.[0] ?? result.error.message);
      return;
    }
    onClose();
  };

  return (
    <FeatureFormDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Mark session as completed"
      description={`${session.title} · planned ${formatTimeRange(session.startTime, session.endTime)} (${formatMinutes(plannedMinutes(session))})`}
    >
      <form className="cm-form" onSubmit={submit} noValidate>
        <FormField
          id="pl-complete-minutes"
          label="Minutes studied"
          error={error}
          hint={
            fromTimer
              ? 'Pre-filled from the session timer. Adjust if needed.'
              : 'Defaults to the planned duration.'
          }
        >
          <input
            className="input-field"
            inputMode="numeric"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError(undefined);
            }}
            {...fieldA11y('pl-complete-minutes', error, 'hint')}
          />
        </FormField>
        {topic && (
          <label className="pl-checkbox-row">
            <input
              type="checkbox"
              checked={completeTopic || topic.status === 'completed'}
              disabled={topic.status === 'completed'}
              onChange={(event) => setCompleteTopic(event.target.checked)}
            />
            {topic.status === 'completed'
              ? `Topic “${topic.title}” is already completed`
              : `Also mark topic “${topic.title}” as completed in My Courses`}
          </label>
        )}
        <div className="cm-dialog-footer">
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              onClose();
            }}
          >
            {fromTimer ? 'Keep timing later' : 'Cancel'}
          </button>
          {fromTimer && (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                discardTimer();
                onClose();
              }}
            >
              Discard timer
            </button>
          )}
          <button type="submit" className="button primary">
            Mark completed
          </button>
        </div>
      </form>
    </FeatureFormDialog>
  );
}

function DeleteDialog({ target, onClose }: { target: DeleteTarget; onClose: () => void }) {
  const planner = usePlanner();
  const { state } = planner;
  const copy = (() => {
    switch (target.kind) {
      case 'session': {
        const item = state.sessions.find((entry) => entry.id === target.id);
        return {
          title: 'Delete study session?',
          name: item?.title,
          detail: 'It will be removed from the calendar, weekly schedule and analytics.',
          run: () => planner.deleteSession(target.id),
        };
      }
      case 'event': {
        const item = state.events.find((entry) => entry.id === target.id);
        return {
          title: 'Delete academic event?',
          name: item?.title,
          detail: 'It will be removed from the calendar.',
          run: () => planner.deleteEvent(target.id),
        };
      }
      case 'subject': {
        const item = state.subjects.find((entry) => entry.id === target.id);
        const linked = state.sessions.filter((entry) => entry.subjectId === target.id).length;
        return {
          title: 'Delete subject?',
          name: item?.name,
          detail: `${linked} related session${linked === 1 ? '' : 's'}, events and milestones are kept without a subject. Course topics are not affected.`,
          run: () => planner.deleteSubject(target.id),
        };
      }
      case 'milestone': {
        const item = state.milestones.find((entry) => entry.id === target.id);
        return {
          title: 'Delete milestone?',
          name: item?.title,
          detail: 'This cannot be undone in this session.',
          run: () => planner.deleteMilestone(target.id),
        };
      }
    }
  })();
  return (
    <ConfirmDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={copy.title}
      description={
        <>
          <strong>{copy.name ?? 'This item'}</strong> will be deleted. {copy.detail}
        </>
      }
      confirmLabel="Delete"
      onConfirm={copy.run}
    />
  );
}
