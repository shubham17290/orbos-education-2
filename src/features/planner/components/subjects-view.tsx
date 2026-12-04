'use client';

import { BookMarked, CalendarPlus, Library, Plus } from 'lucide-react';
import { ProgressBar } from '@/components/ui/primitives';
import { CATEGORY_LABELS, EmptyState, type CourseCategory } from '@/features/courses';
import { formatDate, formatMinutes } from '../lib/dates';
import { studiedMinutes } from '../lib/sessions';
import { usePlanner } from '../state/planner-context';
import { PlannerPage } from './planner-page';
import { CourseLink, PriorityBadge } from './planner-ui';

export function SubjectsView() {
  const { openDialog, ready } = usePlanner();
  return (
    <PlannerPage
      id="planner-subjects-heading"
      eyebrow="STUDY PLANNER / SUBJECTS"
      title="Subjects"
      subtitle="Subjects connect your courses to the sessions you plan. Progress comes from course topics."
      actions={
        <button
          type="button"
          className="button primary"
          disabled={!ready}
          onClick={() => openDialog({ kind: 'subject-form' })}
        >
          <Plus size={15} aria-hidden="true" /> Add Subject
        </button>
      }
    >
      <SubjectsContent />
    </PlannerPage>
  );
}

function SubjectsContent() {
  const { state, today, lookup, openDialog } = usePlanner();
  if (state.subjects.length === 0) {
    return (
      <EmptyState
        icon={Library}
        title="No subjects yet"
        description="Add a subject and link it to one of your courses to track its topics here."
        action={
          <button
            type="button"
            className="button primary"
            onClick={() => openDialog({ kind: 'subject-form' })}
          >
            <Plus size={14} aria-hidden="true" /> Add Subject
          </button>
        }
      />
    );
  }
  return (
    <ul className="pl-subject-grid" aria-label="Subjects">
      {state.subjects.map((subject) => {
        const progress = lookup.subjectProgress(subject);
        const sessions = state.sessions.filter((session) => session.subjectId === subject.id);
        const upcoming = sessions.filter(
          (session) =>
            session.date >= today &&
            (session.status === 'planned' || session.status === 'in-progress'),
        ).length;
        const studied = sessions.reduce((sum, session) => sum + studiedMinutes(session), 0);
        const category = CATEGORY_LABELS[subject.category as CourseCategory] ?? subject.category;
        return (
          <li key={subject.id} className="panel pl-subject-card">
            <div className="pl-subject-top">
              <span className="pl-subject-icon" aria-hidden="true">
                <BookMarked size={17} />
              </span>
              <div>
                <h2 className="pl-subject-name">
                  <button
                    type="button"
                    className="pl-link-button"
                    onClick={() => openDialog({ kind: 'subject-details', subjectId: subject.id })}
                  >
                    {subject.name}
                  </button>
                </h2>
                <p className="pl-subject-course">
                  {progress.source === 'manual' ? (
                    'Not linked to a course'
                  ) : progress.source === 'missing' ? (
                    <span className="pl-missing">Linked course removed</span>
                  ) : (
                    <>
                      <CourseLink courseId={subject.courseId} compact />
                      {progress.section && <span> · {progress.section.title}</span>}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="pl-subject-progress">
              <div>
                <strong>{progress.percent}%</strong>
                <span>
                  {progress.completedTopics} / {progress.totalTopics} topics
                </span>
              </div>
              <ProgressBar value={progress.percent} label={`${subject.name} topic completion`} />
            </div>
            <dl className="pl-subject-stats">
              <div>
                <dt>Upcoming</dt>
                <dd>{upcoming} sessions</dd>
              </div>
              <div>
                <dt>Studied</dt>
                <dd>{formatMinutes(studied)}</dd>
              </div>
              <div>
                <dt>Target</dt>
                <dd>
                  {subject.targetDate ? formatDate(subject.targetDate, { year: false }) : '—'}
                </dd>
              </div>
            </dl>
            <div className="pl-subject-foot">
              <span className="pl-badge-group">
                <span className="pl-chip-muted">{category}</span>
                <PriorityBadge priority={subject.priority} />
              </span>
              <span className="pl-actions">
                <button
                  type="button"
                  className="button secondary cm-compact-button"
                  aria-label={`Plan a session for ${subject.name}`}
                  onClick={() =>
                    openDialog({
                      kind: 'session-form',
                      defaults: { subjectId: subject.id, courseId: subject.courseId ?? undefined },
                    })
                  }
                >
                  <CalendarPlus size={13} aria-hidden="true" /> Plan
                </button>
                <button
                  type="button"
                  className="button secondary cm-compact-button"
                  aria-label={`View details for ${subject.name}`}
                  onClick={() => openDialog({ kind: 'subject-details', subjectId: subject.id })}
                >
                  Details
                </button>
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
