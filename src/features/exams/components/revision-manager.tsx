'use client';

import { useState } from 'react';
import { CalendarPlus, Check, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { useExaminations } from '../state/exams-provider';
import { revisionStats, revisionStatus } from '../lib/analytics';
import { useExamDetail } from './detail-context';
import { AddButton, Blank, dateText, Metrics, PanelHeading, Status, useToday } from './shared';

export function RevisionManager() {
  const { state, commit } = useExaminations();
  const { exam, readOnly, edit, remove } = useExamDetail();
  const today = useToday();
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const records = state.revisions.filter((r) => r.examId === exam.id);
  const stats = revisionStats(records, today);
  const shown = records
    .filter(
      (r) =>
        filter === 'all' ||
        (filter === 'due-today' && r.status !== 'completed' && r.revisionDate === today) ||
        (filter === 'upcoming' && r.status !== 'completed' && r.revisionDate > today) ||
        (filter === 'pending' && r.status === 'pending') ||
        (filter === 'scheduled' && r.status === 'scheduled') ||
        revisionStatus(r, today) === filter,
    )
    .sort((a, b) => a.revisionDate.localeCompare(b.revisionDate) || a.id.localeCompare(b.id));
  const hasTopics = state.nodes.some((n) => n.examId === exam.id && n.kind === 'topic');
  return (
    <section>
      <PanelHeading
        title="Make knowledge stick"
        description="Plan revisions deliberately, complete them when done, and choose each follow-up yourself."
        action={
          !readOnly &&
          hasTopics && (
            <AddButton onClick={() => edit({ table: 'revisions', examId: exam.id })}>
              Schedule revision
            </AddButton>
          )
        }
      />
      <Metrics
        items={[
          { label: 'Due Today', value: today ? stats.dueToday : '—' },
          { label: 'Upcoming', value: today ? stats.upcoming : '—' },
          { label: 'Completed', value: stats.completed },
          { label: 'Overdue', value: today ? stats.overdue : '—' },
        ]}
      />
      <div className="em-filter-row">
        <label>
          Revision view
          <select
            aria-label="Filter revisions"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {['all', 'due-today', 'upcoming', 'pending', 'scheduled', 'completed', 'overdue'].map(
              (value) => (
                <option key={value} value={value}>
                  {value.replace('-', ' ').replace(/^\w/, (s) => s.toUpperCase())}
                </option>
              ),
            )}
          </select>
        </label>
        <span>Overdue is calculated from the current local date, not stored.</span>
      </div>
      {error && (
        <p className="cm-error" role="alert">
          {error}
        </p>
      )}
      {shown.length ? (
        <div className="em-record-list">
          {shown.map((record) => {
            const sameTopic = records
              .filter((r) => r.topicId === record.topicId)
              .sort(
                (a, b) =>
                  a.revisionDate.localeCompare(b.revisionDate) ||
                  a.createdAt.localeCompare(b.createdAt) ||
                  a.id.localeCompare(b.id),
              );
            const revisionNumber = sameTopic.findIndex((r) => r.id === record.id) + 1;
            return (
              <article className="em-record" key={record.id}>
                <div className="em-record-main">
                  <div className="em-revision-icon">
                    <RotateCcw size={20} />
                  </div>
                  <div>
                    <span className="em-kicker">
                      Revision {revisionNumber} ·{' '}
                      {record.origin === 'sample' ? 'Illustrative sample' : 'This session'}
                    </span>
                    <h3>{state.nodes.find((n) => n.id === record.topicId)?.title}</h3>
                    <p>
                      {state.nodes.find((n) => n.id === record.subjectId)?.title} ·{' '}
                      {dateText(record.revisionDate)}
                    </p>
                  </div>
                  <Status value={revisionStatus(record, today)} />
                </div>
                <p className="em-record-notes em-preserve">
                  {record.notes || 'No revision notes yet.'}
                </p>
                {record.completedAt && (
                  <p className="em-note">Completed: {dateText(record.completedAt.slice(0, 10))}</p>
                )}
                {record.nextDate && (
                  <p className="em-note">
                    Suggested follow-up: {dateText(record.nextDate)} · not scheduled automatically
                  </p>
                )}
                <div className="em-record-actions">
                  {record.status !== 'completed' && (
                    <button
                      className="button primary"
                      disabled={readOnly}
                      onClick={() => {
                        const result = commit({
                          type: 'save',
                          table: 'revisions',
                          record: {
                            ...record,
                            status: 'completed',
                            completedAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString(),
                          },
                        });
                        if (!result.ok) setError(result.error.message);
                      }}
                    >
                      <Check size={13} />
                      Complete revision
                    </button>
                  )}
                  <button
                    className="button secondary"
                    disabled={readOnly}
                    onClick={() => edit({ table: 'revisions', examId: exam.id, id: record.id })}
                  >
                    <Pencil size={12} />
                    {record.status === 'completed' ? 'Edit revision' : 'Edit / reschedule'}
                  </button>
                  <button
                    className="button secondary"
                    disabled={readOnly}
                    onClick={() =>
                      edit({
                        table: 'revisions',
                        examId: exam.id,
                        preset: {
                          subjectId: record.subjectId,
                          topicId: record.topicId,
                          revisionDate: record.nextDate ?? '',
                          status: 'scheduled',
                          notes: '',
                          nextDate: null,
                        },
                      })
                    }
                  >
                    <CalendarPlus size={13} />
                    Schedule follow-up
                  </button>
                  <button
                    className="icon-button em-danger-text"
                    disabled={readOnly}
                    aria-label={`Delete revision ${state.nodes.find((n) => n.id === record.topicId)?.title ?? record.id} on ${record.revisionDate}`}
                    onClick={() => remove('revisions', record.id, 'revision record')}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Blank
          title={hasTopics ? 'No revisions in this view' : 'Add a syllabus topic first'}
          description={
            hasTopics
              ? 'Change the filter or schedule a revision for a topic you want to revisit.'
              : 'Revision records reference an existing subject and topic.'
          }
        />
      )}
    </section>
  );
}
