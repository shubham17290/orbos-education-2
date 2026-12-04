'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { useExaminations } from '../state/exams-provider';
import { mockAccuracy, mockStats, scorePercent } from '../lib/analytics';
import type { MockTest } from '../types';
import { useExamDetail } from './detail-context';
import { AddButton, Blank, dateText, Metrics, numberText, PanelHeading } from './shared';

export function ScoreChart({ records }: { records: MockTest[] }) {
  const mocks = [...records].sort(
    (a, b) => a.testDate.localeCompare(b.testDate) || a.id.localeCompare(b.id),
  );
  if (!mocks.length)
    return (
      <Blank
        title="A trend starts with a record"
        description="Add a mock test to see score progression. Different maximum marks are normalized to percentages."
      />
    );
  const minimum = Math.min(0, ...mocks.map((m) => scorePercent(m) ?? 0));
  const low = Math.floor(minimum / 10) * 10;
  const max = 100;
  const width = 640;
  const height = 190;
  const y = (value: number) => 25 + ((max - value) / (max - low || 1)) * 135;
  const x = (i: number) =>
    mocks.length === 1 ? width / 2 : 48 + (i * (width - 83)) / (mocks.length - 1);
  const coordinates = mocks.map((m, i) => `${x(i)},${y(scorePercent(m) ?? 0)}`).join(' ');
  return (
    <div className="em-chart">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Recorded mock score progression in chronological order: ${mocks.map((m) => `${m.title}, ${m.testDate}, ${m.marks} of ${m.maximumMarks} marks (${numberText(scorePercent(m), '%')})`).join('; ')}. ${mocks.length < 2 ? 'One record is insufficient to infer a trend.' : ''}`}
      >
        {[100, 50, 0, ...(low < 0 ? [low] : [])].map((value) => (
          <g key={value}>
            <line
              x1="43"
              y1={y(value)}
              x2="615"
              y2={y(value)}
              stroke="var(--dashboard-border)"
              strokeDasharray="4 5"
            />
            <text x="3" y={y(value) + 4} fill="var(--dashboard-muted)" fontSize="11">
              {value}%
            </text>
          </g>
        ))}
        <polyline points={coordinates} stroke="var(--primary)" strokeWidth="2.5" fill="none" />
        {mocks.map((mock, i) => (
          <g key={mock.id}>
            <circle cx={x(i)} cy={y(scorePercent(mock) ?? 0)} r="4" fill="var(--primary)" />
            <text x={x(i)} y="183" textAnchor="middle" fill="var(--dashboard-muted)" fontSize="10">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <p className="em-note">
        Attempt order → · Scores are normalized by each test’s own maximum marks.{' '}
        {mocks.length < 2
          ? 'More attempts are needed before describing a trend.'
          : 'See the history below for exact dates and recorded marks.'}
      </p>
    </div>
  );
}
export function MockTestManager() {
  const { state } = useExaminations();
  const { exam, readOnly, edit, remove } = useExamDetail();
  const mocks = state.mocks.filter((m) => m.examId === exam.id);
  const stats = mockStats(mocks);
  return (
    <section>
      <PanelHeading
        title="Learn from every attempt"
        description="Record mock results from any provider. Every test keeps its own marking scale."
        action={
          !readOnly && (
            <AddButton onClick={() => edit({ table: 'mocks', examId: exam.id })}>
              Add mock test
            </AddButton>
          )
        }
      />
      <Metrics
        items={[
          {
            label: 'Mock tests recorded',
            value: stats.total,
            note:
              exam.mockTarget === null
                ? 'No personal target set'
                : `Personal target: ${exam.mockTarget}`,
          },
          {
            label: 'Average score',
            value: numberText(stats.average, '%'),
            note: 'Mean of normalized percentages',
          },
          {
            label: 'Highest / lowest',
            value: `${numberText(stats.highest, '%')} / ${numberText(stats.lowest, '%')}`,
            note: 'Across recorded attempts',
          },
          {
            label: 'Average accuracy',
            value: numberText(stats.accuracy, '%'),
            note: `Average time: ${numberText(stats.minutes, ' min')}`,
          },
        ]}
      />
      <div className="em-subpanel">
        <h3>Score progression</h3>
        <ScoreChart records={mocks} />
      </div>
      {mocks.length ? (
        <>
          <PanelHeading
            title="Your attempt history"
            description="Chronological comparison · exact recorded marks are shown alongside normalized scores."
          />
          <ol className="em-record-list em-mock-history">
            {[...mocks]
              .sort((a, b) => a.testDate.localeCompare(b.testDate))
              .map((mock, index) => (
                <li className="em-record" key={mock.id}>
                  <div className="em-record-main">
                    <span className="em-attempt-number">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <span className="em-kicker">
                        {dateText(mock.testDate)} ·{' '}
                        {mock.origin === 'sample' ? 'Illustrative sample' : 'This session'}
                      </span>
                      <h3>{mock.title}</h3>
                      <p>
                        {mock.provider || 'Provider not recorded'} ·{' '}
                        {numberText(mock.minutes, ' min')}
                      </p>
                    </div>
                    <div className="em-mock-score">
                      <strong>
                        {mock.marks}
                        <small> / {mock.maximumMarks}</small>
                      </strong>
                      <span>{numberText(scorePercent(mock), '%')} score</span>
                    </div>
                  </div>
                  <details className="em-record-details">
                    <summary>View mock test details</summary>
                    <dl className="em-detail-grid">
                      {[
                        ['Total questions', mock.totalQuestions],
                        ['Attempted', mock.attempted],
                        ['Correct answers', mock.correct],
                        ['Incorrect answers', mock.incorrect],
                        ['Unattempted', mock.unattempted],
                        ['Accuracy', numberText(mockAccuracy(mock), '%')],
                      ].map(([label, value]) => (
                        <div key={String(label)}>
                          <dt>{label}</dt>
                          <dd>{value ?? 'Not recorded'}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="em-preserve">{mock.notes || 'No notes recorded.'}</p>
                  </details>
                  <div className="em-record-actions">
                    <button
                      className="button secondary"
                      disabled={readOnly}
                      onClick={() => edit({ table: 'mocks', id: mock.id, examId: exam.id })}
                    >
                      <Pencil size={12} />
                      Edit mock
                    </button>
                    <button
                      className="icon-button em-danger-text"
                      disabled={readOnly}
                      aria-label={`Delete mock ${mock.title}`}
                      onClick={() => remove('mocks', mock.id, mock.title)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
