'use client';

import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useExaminations } from '../state/exams-provider';
import { groupCounts, percent, pyqStats, subjectOf } from '../lib/analytics';
import { useExamDetail } from './detail-context';
import { AddButton, Blank, dateText, Metrics, numberText, PanelHeading, Status } from './shared';

export function PYQTracker() {
  const { state } = useExaminations();
  const { exam, readOnly, edit, remove } = useExamDetail();
  const [year, setYear] = useState('all');
  const [subject, setSubject] = useState('all');
  const [topic, setTopic] = useState('all');
  const records = state.pyqs.filter((p) => p.examId === exam.id);
  const topics = state.nodes.filter((n) => n.examId === exam.id && n.kind === 'topic');
  const subjects = state.nodes.filter((n) => n.examId === exam.id && n.kind === 'subject');
  const filtered = records.filter(
    (p) =>
      (year === 'all' || String(p.year) === year) &&
      (subject === 'all' || p.subjectId === subject) &&
      (topic === 'all' || p.topicId === topic),
  );
  const stats = pyqStats(filtered);
  const years = [...new Set(records.map((p) => p.year))].sort((a, b) => b - a);
  return (
    <section>
      <PanelHeading
        title="Practice with intention"
        description="Track your own PYQ references and outcomes—not an online question-solving engine."
        action={
          !readOnly &&
          topics.length > 0 && (
            <AddButton onClick={() => edit({ table: 'pyqs', examId: exam.id })}>
              Log PYQ practice
            </AddButton>
          )
        }
      />
      <div className="em-filter-grid">
        <label>
          Examination year
          <select
            aria-label="Filter PYQ year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="all">All years</option>
            {years.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <select
            aria-label="Filter PYQ subject"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setTopic('all');
            }}
          >
            <option value="all">All subjects</option>
            {subjects.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Topic
          <select
            aria-label="Filter PYQ topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="all">All topics</option>
            {topics
              .filter((n) => subject === 'all' || subjectOf(state.nodes, n.id)?.id === subject)
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <Metrics
        items={[
          {
            label: 'Practice records',
            value: stats.total,
            note: `${stats.attempted} attempted · ${stats.unknown} unscored`,
          },
          { label: 'Correct answers', value: stats.correct, note: `${stats.incorrect} incorrect` },
          {
            label: 'Accuracy',
            value: numberText(stats.accuracy, '%'),
            note: 'Correct ÷ known scored outcomes',
          },
          {
            label: 'Reviewed records',
            value: stats.reviewed,
            note: 'A review is not a new attempt',
          },
        ]}
      />
      <p className="em-note">
        All seeded references are illustrative. No official questions or official answer keys are
        included. Unknown outcomes are excluded from accuracy; skipped records are not counted as
        attempts.
      </p>
      {filtered.length ? (
        <>
          <div className="em-record-list">
            {[...filtered]
              .sort((a, b) => b.attemptDate.localeCompare(a.attemptDate))
              .map((record) => (
                <article className="em-record" key={record.id}>
                  <div className="em-record-main">
                    <span className="em-year">{record.year}</span>
                    <div>
                      <span className="em-kicker">
                        {record.questionType} ·{' '}
                        {record.origin === 'sample' ? 'Illustrative sample' : 'This session'}
                      </span>
                      <h3>{record.reference}</h3>
                      <p>
                        {state.nodes.find((n) => n.id === record.subjectId)?.title} ·{' '}
                        {state.nodes.find((n) => n.id === record.topicId)?.title}
                      </p>
                      <p>
                        {dateText(record.attemptDate)} · {numberText(record.minutes, ' min')} ·{' '}
                        {record.difficulty} difficulty
                      </p>
                    </div>
                    <Status value={record.outcome === 'unknown' ? record.status : record.outcome} />
                  </div>
                  <details className="em-record-details">
                    <summary>Practice details and notes</summary>
                    <p>
                      Attempt status: {record.status}. Outcome: {record.outcome}.
                    </p>
                    <p className="em-preserve">{record.notes || 'No notes recorded.'}</p>
                  </details>
                  <div className="em-record-actions">
                    <button
                      className="button secondary"
                      disabled={readOnly}
                      onClick={() => edit({ table: 'pyqs', id: record.id, examId: exam.id })}
                    >
                      <Pencil size={12} />
                      Edit practice
                    </button>
                    <button
                      className="icon-button em-danger-text"
                      disabled={readOnly}
                      aria-label={`Delete practice ${record.reference}`}
                      onClick={() => remove('pyqs', record.id, record.reference)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              ))}
          </div>
          <div className="em-two-panels">
            <div className="em-subpanel">
              <h3>Year-wise practice distribution</h3>
              {groupCounts(filtered, 'year').map(([label, count]) => (
                <div className="em-distribution" key={label}>
                  <span>{label}</span>
                  <span className="em-distribution-track">
                    <i style={{ width: `${percent(count, filtered.length)}%` }} />
                  </span>
                  <strong>{count} records</strong>
                </div>
              ))}
            </div>
            <div className="em-subpanel">
              <h3>Topic-wise review progress</h3>
              {groupCounts(filtered, 'topicId').map(([id, count]) => {
                const subset = filtered.filter((p) => p.topicId === id);
                const reviewed = subset.filter((p) => p.status === 'reviewed').length;
                return (
                  <div className="em-topic-review" key={id}>
                    <span>{state.nodes.find((n) => n.id === id)?.title}</span>
                    <strong>
                      {reviewed}/{count} records reviewed
                    </strong>
                  </div>
                );
              })}
              <p className="em-note">
                Review progress is over your logged records, not an unknown official question bank.
              </p>
            </div>
          </div>
        </>
      ) : (
        <Blank
          title={topics.length ? 'No practice records in this view' : 'Add a syllabus topic first'}
          description={
            topics.length
              ? 'Log your own reference or try a different filter.'
              : 'Practice records must belong to an existing subject and topic.'
          }
        />
      )}
    </section>
  );
}
