'use client';

import { useState } from 'react';
import { BookOpen, Clock3, Pencil } from 'lucide-react';
import { WorkspaceDialog } from '@/components/ui/workspace-dialog';
import { useExaminations } from '../state/exams-provider';
import { pyqStats, subjectOf } from '../lib/analytics';
import { TOPIC_STATUSES, PRIORITIES } from '../schemas';
import { useExamDetail } from './detail-context';
import { Blank, dateText, numberText, PanelHeading, Status } from './shared';
import { humanize } from './record-editor';
import { LearningLinks } from './syllabus-manager';

export function TopicTracker() {
  const { state, commit } = useExaminations();
  const { exam, readOnly, edit, updateNode } = useExamDetail();
  const [filter, setFilter] = useState('all');
  const [subject, setSubject] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const topics = state.nodes.filter((n) => n.examId === exam.id && n.kind === 'topic');
  const visible = topics.filter(
    (n) =>
      (filter === 'all' || n.status === filter) &&
      (subject === 'all' || subjectOf(state.nodes, n.id)?.id === subject),
  );
  const detail = topics.find((n) => n.id === selected);
  return (
    <section>
      <PanelHeading
        title="One topic at a time"
        description="The same topic records power this view and your syllabus. Changes appear in both immediately."
      />
      <div className="em-topic-filters">
        <div className="em-chips" role="group" aria-label="Topic status filters">
          {['all', ...TOPIC_STATUSES].map((value) => (
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
              {value === 'all' ? 'All Topics' : humanize(value)}{' '}
              <span>{topics.filter((n) => value === 'all' || n.status === value).length}</span>
            </button>
          ))}
        </div>
        <label>
          Subject
          <select
            aria-label="Filter topic subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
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
      </div>
      {error && (
        <p className="cm-error" role="alert">
          {error}
        </p>
      )}
      {visible.length ? (
        <div className="em-topic-list">
          {visible.map((topic) => {
            const parent = state.nodes.find((n) => n.id === topic.parentId);
            const subject = subjectOf(state.nodes, topic.id);
            const practice = pyqStats(state.pyqs.filter((p) => p.topicId === topic.id));
            const revisions = state.revisions.filter(
              (r) => r.topicId === topic.id && r.status === 'completed',
            ).length;
            return (
              <article className="em-topic-card" key={topic.id}>
                <div className="em-topic-title">
                  <span className="em-topic-mark">
                    <BookOpen size={17} />
                  </span>
                  <div>
                    <p className="em-kicker">
                      {subject?.title} / {parent?.title}
                    </p>
                    <h3>
                      <button onClick={() => setSelected(topic.id)}>{topic.title}</button>
                    </h3>
                  </div>
                  <Status value={topic.status} />
                </div>
                <div className="em-topic-facts">
                  <span>
                    <Clock3 size={13} />
                    {numberText(topic.actualHours, ' h')} recorded /{' '}
                    {numberText(topic.estimatedHours, ' h')} estimated
                  </span>
                  <span>
                    {practice.attempted} PYQs · {numberText(practice.accuracy, '%')} accuracy
                  </span>
                  <span>{revisions} revisions completed</span>
                  <span>
                    Last studied: {topic.lastStudied ? dateText(topic.lastStudied) : 'Not recorded'}
                  </span>
                </div>
                <div className="em-topic-controls">
                  <label>
                    Status
                    <select
                      disabled={readOnly}
                      aria-label={`Status for ${topic.title}`}
                      value={topic.status}
                      onChange={(e) => updateNode(topic, e.target.value as typeof topic.status)}
                    >
                      {TOPIC_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {humanize(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      disabled={readOnly}
                      aria-label={`Priority for ${topic.title}`}
                      value={topic.priority}
                      onChange={(e) => {
                        const result = commit({
                          type: 'save',
                          table: 'nodes',
                          record: {
                            ...topic,
                            priority: e.target.value as typeof topic.priority,
                            updatedAt: new Date().toISOString(),
                          },
                        });
                        if (!result.ok) setError(result.error.message);
                      }}
                    >
                      {PRIORITIES.map((value) => (
                        <option key={value} value={value}>
                          {humanize(value)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="button secondary"
                    disabled={readOnly}
                    onClick={() =>
                      edit({ table: 'nodes', id: topic.id, examId: exam.id, kind: 'topic' })
                    }
                  >
                    <Pencil size={12} />
                    Edit topic
                  </button>
                  <button className="text-action" onClick={() => setSelected(topic.id)}>
                    View details
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Blank
          title="No topics in this view"
          description="Try another filter or add topics in the Syllabus section."
        />
      )}
      <WorkspaceDialog
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={detail?.title ?? 'Topic details'}
        description="Preparation notes and linked learning resources."
      >
        {detail && (
          <div className="em-topic-details">
            <Status value={detail.status} />
            <p>{detail.description || 'No description added.'}</p>
            <dl>
              <dt>Subject</dt>
              <dd>{subjectOf(state.nodes, detail.id)?.title}</dd>
              <dt>Unit</dt>
              <dd>{state.nodes.find((n) => n.id === detail.parentId)?.title}</dd>
              <dt>Priority</dt>
              <dd>{humanize(detail.priority)}</dd>
              <dt>Study hours</dt>
              <dd>
                {numberText(detail.actualHours)} actual / {numberText(detail.estimatedHours)}{' '}
                estimated
              </dd>
              <dt>Personal notes</dt>
              <dd className="em-preserve">{detail.notes || 'No notes yet.'}</dd>
            </dl>
            <LearningLinks node={detail} />
          </div>
        )}
      </WorkspaceDialog>
    </section>
  );
}
