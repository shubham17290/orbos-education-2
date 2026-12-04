'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { WorkspaceDialog } from '@/components/ui/workspace-dialog';
import { useExaminations } from '../state/exams-provider';
import { subjectOf } from '../lib/analytics';
import { useExamDetail } from './detail-context';
import { AddButton, dateText, PanelHeading, Status } from './shared';

export function PreparationPlanner() {
  const { state, planner, schedule } = useExaminations();
  const { exam, readOnly } = useExamDetail();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [subject, setSubject] = useState('');
  const activities = planner?.activities.filter((a) => a.examId === exam.id) ?? [];
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const result = schedule({
      examId: exam.id,
      title: String(values.get('title') ?? ''),
      subjectId: subject || null,
      topicId: String(values.get('topicId') ?? '') || null,
      scheduledDate: String(values.get('date') ?? ''),
      priority: String(values.get('priority')) as 'low' | 'medium' | 'high',
      description: String(values.get('description') ?? ''),
      status: 'planned',
    });
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setOpen(false);
    setError('');
  }
  return (
    <section className="em-subpanel em-planner-panel">
      <PanelHeading
        title="Preparation, connected"
        description="Examination sessions belong in the Academic Planner, not in a second scheduling system."
        action={
          planner && !readOnly ? (
            <AddButton onClick={() => setOpen(true)}>Plan preparation</AddButton>
          ) : undefined
        }
      />
      {!planner ? (
        <div className="em-integration-notice">
          <CalendarDays size={19} />
          <div>
            <strong>Academic Planner connection pending</strong>
            <p>
              The Academic Planner is available, but examination preparation is not yet connected to
              its session and calendar actions. Examination dates and revision milestones are ready
              to expose to it, but no calendar event or study session has been created. This
              limitation does not prevent syllabus, practice, mock, or revision tracking.
            </p>
            <Link className="text-action" href="/planner">
              Open current planner route
            </Link>
          </div>
        </div>
      ) : activities.length ? (
        <ul className="em-preparation-list">
          {activities.map((activity) => (
            <li key={activity.id}>
              <div>
                <strong>{activity.title}</strong>
                <p>
                  {dateText(activity.scheduledDate)} · {activity.priority} priority
                </p>
                <p>{activity.description}</p>
              </div>
              <Status value={activity.status} />
              <Link href="/planner" className="text-action">
                View planner
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="em-note">
          No linked preparation sessions yet. Plan one through the connected Academic Planner.
        </p>
      )}
      <WorkspaceDialog
        open={open}
        onOpenChange={setOpen}
        title="Plan examination preparation"
        description="This creates a study session through the existing Academic Planner integration, not an examination-local schedule."
      >
        <form className="em-form cm-form" onSubmit={submit}>
          {error && (
            <p role="alert" className="cm-error">
              {error}
            </p>
          )}
          <label className="em-form-label">
            Activity title
            <input name="title" className="input-field" required maxLength={140} />
          </label>
          <label className="em-form-label">
            Subject
            <select
              className="input-field"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="">No subject</option>
              {state.nodes
                .filter((n) => n.examId === exam.id && n.kind === 'subject')
                .map((n) => (
                  <option value={n.id} key={n.id}>
                    {n.title}
                  </option>
                ))}
            </select>
          </label>
          <label className="em-form-label">
            Topic
            <select className="input-field" name="topicId" key={subject}>
              <option value="">No topic</option>
              {state.nodes
                .filter(
                  (n) =>
                    n.examId === exam.id &&
                    n.kind === 'topic' &&
                    subjectOf(state.nodes, n.id)?.id === subject,
                )
                .map((n) => (
                  <option value={n.id} key={n.id}>
                    {n.title}
                  </option>
                ))}
            </select>
          </label>
          <label className="em-form-label">
            Scheduled date
            <input type="date" name="date" className="input-field" required />
          </label>
          <label className="em-form-label">
            Priority
            <select name="priority" className="input-field" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="em-form-label">
            Description
            <textarea name="description" className="input-field" maxLength={2000} />
          </label>
          <div className="cm-dialog-footer">
            <button type="button" className="button secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="button primary">Create planner session</button>
          </div>
        </form>
      </WorkspaceDialog>
    </section>
  );
}
