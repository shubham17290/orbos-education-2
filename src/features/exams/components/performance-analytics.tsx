'use client';

import { useState } from 'react';
import { ProgressBar } from '@/components/ui/primitives';
import { useExaminations } from '../state/exams-provider';
import { mockStats } from '../lib/analytics';
import { percent, performanceSignals, pyqStats, syllabusProgress } from '../lib/analytics';
import { useExamDetail } from './detail-context';
import { Blank, dateText, Metrics, numberText, PanelHeading } from './shared';
import { ScoreChart } from './mock-test-manager';

export function PerformanceAnalytics() {
  const { state } = useExaminations();
  const { exam: current } = useExamDetail();
  const [examId, setExamId] = useState(current.id);
  const [subjectId, setSubjectId] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [category, setCategory] = useState('all');
  const exam = state.examinations.find((e) => e.id === examId) ?? current;
  const inRange = (date: string) => (!from || date >= from) && (!to || date <= to);
  const filtered = {
    ...state,
    pyqs: state.pyqs.filter(
      (r) => inRange(r.attemptDate) && (subjectId === 'all' || r.subjectId === subjectId),
    ),
    mocks: state.mocks.filter((m) => inRange(m.testDate)),
    revisions: state.revisions.filter(
      (r) => inRange(r.revisionDate) && (subjectId === 'all' || r.subjectId === subjectId),
    ),
  };
  const topics = syllabusProgress(state, exam.id, subjectId === 'all' ? undefined : subjectId);
  const pyqs = pyqStats(filtered.pyqs.filter((p) => p.examId === exam.id));
  const mocks = filtered.mocks.filter((m) => m.examId === exam.id);
  const mock = mockStats(mocks);
  const revisions = filtered.revisions.filter((r) => r.examId === exam.id);
  const completedRevisions = revisions.filter((r) => r.status === 'completed').length;
  const signals = performanceSignals(filtered, exam.id).filter(
    (row) => subjectId === 'all' || row.subject.id === subjectId,
  );
  const invalid = !!from && !!to && from > to;
  const show = (value: string) => category === 'all' || category === value;
  return (
    <section>
      <PanelHeading
        title="See the pattern, not just the score"
        description="Calculated from this workspace’s recorded state. Sample records stay illustrative; missing data stays missing."
      />
      <div className="em-filter-grid em-analytics-filters">
        <label>
          Examination
          <select
            aria-label="Performance examination"
            value={exam.id}
            onChange={(e) => {
              setExamId(e.target.value);
              setSubjectId('all');
            }}
          >
            {state.examinations.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <select
            aria-label="Performance subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="all">All subjects</option>
            {state.nodes
              .filter((n) => n.examId === exam.id && n.kind === 'subject')
              .map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
          </select>
        </label>
        <label>
          From date
          <input
            aria-label="Performance from date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          To date
          <input
            aria-label="Performance to date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <label>
          Performance category
          <select
            aria-label="Performance category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="all">All categories</option>
            <option value="preparation">Preparation</option>
            <option value="practice">PYQ practice</option>
            <option value="mocks">Mock tests</option>
            <option value="revision">Revision</option>
          </select>
        </label>
      </div>
      <p className="em-note">
        Date range applies to practice attempt, mock test, and planned revision dates. Syllabus
        coverage and recorded study hours show the current lifetime snapshot. Mock tests are
        exam-wide; a subject filter does not relabel them as subject-specific.
      </p>
      {invalid ? (
        <p className="cm-error" role="alert">
          From date cannot be after to date.
        </p>
      ) : (
        <>
          <Metrics
            items={[
              ...(show('preparation')
                ? [
                    {
                      label: 'Syllabus / topic completion',
                      value: `${topics.percentage}%`,
                      note: `${topics.completed} / ${topics.total} topics`,
                    },
                  ]
                : []),
              ...(show('practice')
                ? [
                    {
                      label: 'PYQ review progress',
                      value: pyqs.total ? `${percent(pyqs.reviewed, pyqs.total)}%` : '—',
                      note: `${pyqs.reviewed} / ${pyqs.total} logged records reviewed`,
                    },
                  ]
                : []),
              ...(show('mocks')
                ? [
                    {
                      label: 'Mock test target progress',
                      value: exam.mockTarget ? `${percent(mocks.length, exam.mockTarget)}%` : '—',
                      note: exam.mockTarget
                        ? `${mocks.length} / ${exam.mockTarget} personal target`
                        : 'Set a personal target to measure progress',
                    },
                  ]
                : []),
              ...(show('revision')
                ? [
                    {
                      label: 'Revision completion',
                      value: revisions.length
                        ? `${percent(completedRevisions, revisions.length)}%`
                        : '—',
                      note: `${completedRevisions} / ${revisions.length} revisions`,
                    },
                  ]
                : []),
            ]}
          />
          {(show('preparation') || show('practice')) && (
            <div className="em-subpanel">
              <h3>Subject-wise preparation</h3>
              <p className="em-note">
                Practice signals require at least 5 known scored outcomes. A coverage signal is not
                a prediction of examination success.
              </p>
              {signals.length ? (
                <div className="em-subject-analytics">
                  {signals.map((row) => (
                    <article key={row.subject.id}>
                      <div>
                        <h4>{row.subject.title}</h4>
                        <strong>{row.progress.percentage}%</strong>
                      </div>
                      <ProgressBar
                        label={`${row.subject.title} preparation`}
                        value={row.progress.percentage}
                      />
                      <p>
                        {row.progress.completed}/{row.progress.total} topics ·{' '}
                        {numberText(row.practice.accuracy, '%')} PYQ accuracy ·{' '}
                        {numberText(row.studyHours, ' h')} recorded · {row.requiringRevision} topics
                        need revision
                      </p>
                      <span className="em-signal">{row.signal}</span>
                    </article>
                  ))}
                </div>
              ) : (
                <Blank
                  title="No subjects to analyze"
                  description="Add subjects and topics to your examination syllabus first."
                />
              )}
            </div>
          )}
          {show('practice') && (
            <Metrics
              items={[
                { label: 'Attempted PYQs', value: pyqs.attempted },
                { label: 'Correct / incorrect', value: `${pyqs.correct} / ${pyqs.incorrect}` },
                {
                  label: 'Known-outcome accuracy',
                  value: numberText(pyqs.accuracy, '%'),
                  note: `${pyqs.unknown} attempted outcomes unknown`,
                },
              ]}
            />
          )}
          {show('mocks') && (
            <div className="em-subpanel">
              <h3>Mock test analytics · exam-wide</h3>
              <Metrics
                items={[
                  { label: 'Average score', value: numberText(mock.average, '%') },
                  { label: 'Highest score', value: numberText(mock.highest, '%') },
                  { label: 'Lowest score', value: numberText(mock.lowest, '%') },
                  {
                    label: 'Average accuracy',
                    value: numberText(mock.accuracy, '%'),
                    note: 'Mean of tests with sufficient answer counts',
                  },
                ]}
              />
              <ScoreChart records={mocks} />
              {mocks.length > 0 && (
                <div className="em-comparison-list">
                  {[...mocks]
                    .sort((a, b) => a.testDate.localeCompare(b.testDate))
                    .map((m) => (
                      <p key={m.id}>
                        <span>
                          {m.title} · {dateText(m.testDate)}
                        </span>
                        <strong>
                          {m.marks} / {m.maximumMarks}
                        </strong>
                        <span>
                          {m.correct !== null && m.attempted !== null && m.attempted > 0
                            ? `${numberText((m.correct / m.attempted) * 100)}% accuracy`
                            : 'Accuracy not recorded'}
                        </span>
                      </p>
                    ))}
                </div>
              )}
            </div>
          )}
          {show('revision') && (
            <div className="em-subpanel">
              <h3>Revision coverage</h3>
              <p>
                {completedRevisions} completed revisions across{' '}
                {
                  new Set(revisions.filter((r) => r.status === 'completed').map((r) => r.topicId))
                    .size
                }{' '}
                distinct topics.
              </p>
              <p className="em-note">
                This counts recorded revisions, not retention or mastery. No automatic scheduling or
                unsupported learning-performance claim is made.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
