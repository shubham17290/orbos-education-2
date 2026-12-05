'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useWork } from '../state/provider';
import { label } from '../lib/derived';
import { safeUrl, SUBMISSION_STATUSES } from '../schemas';
import { useWorkActions } from './actions';
import { Add, Blank, Heading, Status, displayDate } from './shared';
export function SubmissionManager({ assignmentId }: { assignmentId?: string }) {
  const { state } = useWork();
  const { edit, remove } = useWorkActions();
  const [filter, setFilter] = useState('all');
  const records = state.submissions
    .filter(
      (s) =>
        (!assignmentId || s.assignmentId === assignmentId) &&
        (filter === 'all' || s.status === filter),
    )
    .slice()
    .reverse();
  return (
    <section>
      <Heading
        title="Submission history"
        description="Record external submissions and evaluation. Each new record is a version; the latest recorded version controls assignment status. No file is uploaded or sent."
        action={
          (assignmentId || state.assignments.length > 0) && (
            <Add
              onClick={() =>
                edit({
                  table: 'submissions',
                  ownerId: assignmentId,
                  preset: { status: 'submitted' },
                })
              }
            >
              Record Submission
            </Add>
          )
        }
      />
      <div className="aw-filters">
        <label>
          Submission status filter
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {SUBMISSION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {records.length ? (
        <div className="aw-list">
          {records.map((s) => (
            <article className="aw-record" key={s.id}>
              <div className="aw-card-heading">
                <div>
                  <p className="aw-kicker">
                    {s.origin === 'sample' ? 'Illustrative sample' : 'This session'} · Version{' '}
                    {s.version || 'not specified'}
                  </p>
                  <h3>
                    <Link href={`/assignments/${s.assignmentId}`}>
                      {state.assignments.find((a) => a.id === s.assignmentId)?.title}
                    </Link>
                  </h3>
                </div>
                <Status value={s.status} />
              </div>
              <dl className="aw-detail-grid">
                <div>
                  <dt>Submission date</dt>
                  <dd>{displayDate(s.submittedDate)}</dd>
                </div>
                <div>
                  <dt>Evaluation status</dt>
                  <dd>
                    {s.status === 'evaluated'
                      ? 'Evaluated'
                      : s.status === 'under-evaluation'
                        ? 'Under Evaluation'
                        : 'Not Evaluated'}
                  </dd>
                </div>
                <div>
                  <dt>Marks</dt>
                  <dd>
                    {s.marks ?? '—'} / {s.maximumMarks ?? '—'}
                  </dd>
                </div>
              </dl>
              {s.notes && <p className="aw-preserve">{s.notes}</p>}
              {s.feedback && (
                <p className="aw-preserve">
                  <strong>Instructor feedback:</strong> {s.feedback}
                </p>
              )}
              {safeUrl(s.url) && (
                <a className="text-action" href={s.url} target="_blank" rel="noopener noreferrer">
                  Open submission reference ↗
                </a>
              )}
              <div className="aw-actions">
                <button
                  className="button secondary"
                  onClick={() => edit({ table: 'submissions', id: s.id, ownerId: s.assignmentId })}
                >
                  Edit submission
                </button>
                <button
                  className="button aw-danger"
                  onClick={() => remove('submissions', s.id, 'submission record')}
                >
                  Delete submission
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Blank
          title="No submissions recorded"
          description="Record a submitted version, evaluation, or resubmission requirement here."
        />
      )}
    </section>
  );
}
