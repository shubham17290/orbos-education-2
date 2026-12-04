'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Tabs from '@radix-ui/react-tabs';
import { Archive, ArrowLeft, CalendarDays, GraduationCap, Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ProgressBar } from '@/components/ui/primitives';
import { useExaminations } from '../state/exams-provider';
import { localDate } from './shared';
import { daysUntil, pyqStats, syllabusProgress } from '../lib/analytics';
import type { EditableTable, SyllabusNode } from '../types';
import { DetailContext } from './detail-context';
import { categoryLabels, RecordEditor, type EditorRequest } from './record-editor';
import { Blank, dateText, Metrics, PanelHeading, SessionNote, Status, useToday } from './shared';
import { SyllabusManager } from './syllabus-manager';
import { TopicTracker } from './topic-tracker';
import { PYQTracker } from './pyq-tracker';
import { MockTestManager } from './mock-test-manager';
import { RevisionManager } from './revision-manager';
import { PerformanceAnalytics } from './performance-analytics';
import { PreparationPlanner } from './preparation-planner';

const sections = [
  ['overview', 'Overview'],
  ['syllabus', 'Syllabus'],
  ['topics', 'Topic Tracking'],
  ['pyq', 'PYQ Practice'],
  ['mocks', 'Mock Tests'],
  ['revision', 'Revision'],
  ['performance', 'Performance'],
] as const;
const tabEvent = 'orb-examination-tab';
const subscribe = (callback: () => void) => {
  window.addEventListener('hashchange', callback);
  window.addEventListener(tabEvent, callback);
  return () => {
    window.removeEventListener('hashchange', callback);
    window.removeEventListener(tabEvent, callback);
  };
};
const snapshot = () =>
  sections.some(([id]) => id === window.location.hash.slice(1))
    ? window.location.hash.slice(1)
    : 'overview';
export function ExaminationDetails({ examId }: { examId: string }) {
  const { state, commit } = useExaminations();
  const router = useRouter();
  const today = useToday();
  const tab = useSyncExternalStore(subscribe, snapshot, () => 'overview');
  const setTab = useCallback((value: string) => {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}#${value}`);
    window.dispatchEvent(new Event(tabEvent));
  }, []);
  const [editor, setEditor] = useState<EditorRequest | null>(null);
  const [confirmation, setConfirmation] = useState<{
    table: EditableTable;
    id: string;
    title: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);
  const exam = state.examinations.find((e) => e.id === examId);
  if (leaving)
    return (
      <p className="em-note" role="status">
        Examination deleted. Returning to your preparation spaces…
      </p>
    );
  if (!exam)
    return (
      <div className="em-page">
        <h1>We couldn’t find that examination</h1>
        <p className="em-note">
          It may have been deleted, or created in a previous session. Reloading resets all in-memory
          changes.
        </p>
        <Link className="button primary" href="/examinations">
          Back to examinations
        </Link>
      </div>
    );
  const progress = syllabusProgress(state, exam.id);
  const practice = pyqStats(state.pyqs.filter((p) => p.examId === exam.id));
  const mocks = state.mocks.filter((m) => m.examId === exam.id);
  const readOnly = exam.status === 'archived';
  const remaining = exam.examDate && today ? daysUntil(exam.examDate, today) : null;
  function updateNode(node: SyllabusNode, status: SyllabusNode['status']) {
    const now = new Date().toISOString();
    const result = commit({
      type: 'save',
      table: 'nodes',
      record: {
        ...node,
        status,
        origin: 'session',
        updatedAt: now,
        lastStudied:
          status === 'completed' || status === 'in-progress' ? localDate() : node.lastStudied,
      },
    });
    if (!result.ok) setError(result.error.message);
  }
  function archive() {
    if (!exam) return;
    const result = commit({
      type: 'save',
      table: 'examinations',
      record: {
        ...exam,
        status: readOnly ? 'not-started' : 'archived',
        updatedAt: new Date().toISOString(),
      },
    });
    if (!result.ok) setError(result.error.message);
  }
  return (
    <DetailContext.Provider
      value={{
        exam,
        readOnly,
        edit: setEditor,
        remove: (table, id, title) => setConfirmation({ table, id, title }),
        updateNode,
      }}
    >
      <div className="em-page em-detail-page">
        <Link href="/examinations" className="text-action">
          <ArrowLeft size={13} />
          All examinations
        </Link>
        <header className="em-detail-heading">
          <div className="em-detail-identity">
            <div className="em-exam-icon green">
              <GraduationCap size={28} />
            </div>
            <div>
              <span className="eyebrow">{categoryLabels[exam.category]}</span>
              <h1>{exam.name}</h1>
              <p>
                {exam.organization || 'Organization not specified'} ·{' '}
                {exam.origin === 'sample' ? 'Illustrative workspace' : 'Created this session'}
              </p>
            </div>
          </div>
          <div className="em-inline-actions">
            <button
              className="button secondary"
              onClick={() => setEditor({ table: 'examinations', id: exam.id })}
            >
              <Pencil size={13} />
              Edit examination
            </button>
            <button className="button secondary" onClick={archive}>
              <Archive size={13} />
              {readOnly ? 'Restore' : 'Archive'}
            </button>
            <button
              className="icon-button em-danger-text"
              aria-label="Delete examination"
              onClick={() =>
                setConfirmation({ table: 'examinations', id: exam.id, title: exam.name })
              }
            >
              <Trash2 size={15} />
            </button>
          </div>
        </header>
        <SessionNote />
        <div className="em-exam-info-strip" role="region" aria-label="Examination information">
          <Status value={exam.status} />
          <span>
            <CalendarDays size={14} />
            {dateText(exam.examDate)}
          </span>
          {remaining !== null && (
            <strong>
              {remaining < 0
                ? 'Target date passed'
                : remaining === 0
                  ? 'Examination target is today'
                  : `${remaining} days until target`}
            </strong>
          )}
          <span>{progress.percentage}% syllabus covered</span>
          <span>{mocks.length} mock tests</span>
        </div>
        {readOnly && (
          <p className="em-archive-banner">
            This examination is archived. Its records are read-only until you restore it.
          </p>
        )}
        {error && (
          <p className="cm-error" role="alert">
            {error}
          </p>
        )}
        <Tabs.Root value={tab} onValueChange={setTab}>
          <Tabs.List className="em-tab-list" aria-label="Examination workspace sections">
            {sections.map(([id, label]) => (
              <Tabs.Trigger key={id} className="em-tab" value={id}>
                {label}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          <Tabs.Content value="overview" className="em-tab-panel">
            <Metrics
              items={[
                {
                  label: 'Preparation / syllabus',
                  value: `${progress.percentage}%`,
                  note: 'Completed syllabus topics only',
                },
                {
                  label: 'Completed topics',
                  value: `${progress.completed} / ${progress.total}`,
                  note: 'Subtopics excluded from denominator',
                },
                {
                  label: 'PYQs attempted',
                  value: practice.attempted,
                  note: `${practice.correct} correct · ${practice.incorrect} incorrect`,
                },
                {
                  label: 'Mock tests completed',
                  value: mocks.length,
                  note:
                    exam.mockTarget === null
                      ? 'No target set'
                      : `Personal target: ${exam.mockTarget}`,
                },
              ]}
            />
            <div className="em-two-panels">
              <section className="em-subpanel">
                <PanelHeading
                  title="The preparation picture"
                  description="Small steps across your subjects."
                />
                {state.nodes
                  .filter((n) => n.examId === exam.id && n.kind === 'subject')
                  .map((subject) => {
                    const subjectProgress = syllabusProgress(state, exam.id, subject.id);
                    return (
                      <div className="em-subject-progress" key={subject.id}>
                        <div>
                          <span>{subject.title}</span>
                          <strong>{subjectProgress.percentage}%</strong>
                        </div>
                        <ProgressBar
                          value={subjectProgress.percentage}
                          label={`${subject.title} syllabus coverage`}
                        />
                        <small>
                          {subjectProgress.completed}/{subjectProgress.total} topics completed
                        </small>
                      </div>
                    );
                  })}
                {!progress.total && (
                  <Blank
                    title="A fresh syllabus"
                    description="Add subjects and topics in the Syllabus section to begin tracking progress."
                  />
                )}
                <button className="text-action" onClick={() => setTab('syllabus')}>
                  Explore syllabus →
                </button>
              </section>
              <section className="em-subpanel">
                <PanelHeading title="Examination configuration" />
                <dl className="em-detail-grid">
                  <div>
                    <dt>Preparation started</dt>
                    <dd>{dateText(exam.preparationStart)}</dd>
                  </div>
                  <div>
                    <dt>Registration deadline</dt>
                    <dd>{dateText(exam.registrationDeadline)}</dd>
                  </div>
                  <div>
                    <dt>Duration</dt>
                    <dd>
                      {exam.durationMinutes === null
                        ? 'Not specified'
                        : `${exam.durationMinutes} minutes`}
                    </dd>
                  </div>
                  <div>
                    <dt>Maximum marks</dt>
                    <dd>{exam.maximumMarks ?? 'Not specified'}</dd>
                  </div>
                </dl>
                <h3>Description</h3>
                <p className="em-preserve">{exam.description || 'No description yet.'}</p>
                <h3>Marking configuration</h3>
                <p className="em-preserve">
                  {exam.negativeMarking ||
                    'No negative marking rule configured. Refer to your examination instructions.'}
                </p>
              </section>
            </div>
            <PreparationPlanner />
            <section className="em-subpanel">
              <PanelHeading
                title="Recent preparation activity"
                description="Sample events and your current-session changes are labeled separately."
              />
              {state.activities.filter((a) => a.examId === exam.id).length ? (
                <ol className="em-event-list">
                  {state.activities
                    .filter((a) => a.examId === exam.id)
                    .slice(0, 8)
                    .map((activity) => (
                      <li key={activity.id}>
                        <span className="em-event-dot" />
                        <div>
                          <strong>{activity.message}</strong>
                          <p>
                            {dateText(activity.occurredAt.slice(0, 10))} ·{' '}
                            {activity.origin === 'sample' ? 'Illustrative sample' : 'This session'}
                          </p>
                        </div>
                      </li>
                    ))}
                </ol>
              ) : (
                <p className="em-note">No preparation activity recorded yet.</p>
              )}
            </section>
          </Tabs.Content>
          <Tabs.Content value="syllabus" className="em-tab-panel">
            <SyllabusManager />
          </Tabs.Content>
          <Tabs.Content value="topics" className="em-tab-panel">
            <TopicTracker />
          </Tabs.Content>
          <Tabs.Content value="pyq" className="em-tab-panel">
            <PYQTracker />
          </Tabs.Content>
          <Tabs.Content value="mocks" className="em-tab-panel">
            <MockTestManager />
          </Tabs.Content>
          <Tabs.Content value="revision" className="em-tab-panel">
            <RevisionManager />
          </Tabs.Content>
          <Tabs.Content value="performance" className="em-tab-panel">
            <PerformanceAnalytics />
          </Tabs.Content>
        </Tabs.Root>
        <RecordEditor request={editor} onClose={() => setEditor(null)} />
        <ConfirmDialog
          open={!!confirmation}
          onOpenChange={(open) => {
            if (!open) setConfirmation(null);
          }}
          title={`Delete ${confirmation?.table === 'examinations' ? 'examination' : 'record'}?`}
          description={`“${confirmation?.title ?? ''}” will be removed from this session. Deleting a syllabus item also removes its descendants and associated practice/revision records. This cannot be undone.`}
          confirmLabel="Delete permanently from session"
          onConfirm={() => {
            if (confirmation) {
              const result = commit({
                type: 'delete',
                table: confirmation.table,
                id: confirmation.id,
              });
              if (!result.ok) setError(result.error.message);
              else if (confirmation.table === 'examinations') {
                setLeaving(true);
                router.push('/examinations');
              }
            }
          }}
        />
      </div>
    </DetailContext.Provider>
  );
}
