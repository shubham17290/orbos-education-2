'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as Tabs from '@radix-ui/react-tabs';
import { ProgressBar } from '@/components/ui/primitives';
import { useCourses } from '@/features/courses';
import { useExaminations } from '@/features/exams';
import { useWork } from '../state/provider';
import { progress, workHref, label, deadlines, assignmentOverdue } from '../lib/derived';
import type { Assignment, OwnerType } from '../types';
import { WorkActions, useWorkActions } from './actions';
import { TaskManager } from './task-manager';
import { ResourceManager } from './resources';
import { SubmissionManager } from './submissions';
import { Blank, Heading, Metrics, Status, WorkNote, displayDate, useWorkToday } from './shared';
export function WorkDetail({ id, type }: { id: string; type: OwnerType }) {
  const router = useRouter();
  return (
    <WorkActions
      onDelete={(table, removed) => {
        if (removed === id && table === (type === 'assignment' ? 'assignments' : 'projects'))
          router.push('/assignments');
      }}
    >
      <Detail id={id} type={type} />
    </WorkActions>
  );
}
function Detail({ id, type }: { id: string; type: OwnerType }) {
  const { state, commit } = useWork();
  const { state: courses } = useCourses();
  const { state: exams } = useExaminations();
  const { edit, remove, report } = useWorkActions();
  const today = useWorkToday();
  const work = (type === 'assignment' ? state.assignments : state.projects).find(
    (w) => w.id === id,
  );
  if (!work)
    return (
      <div className="aw-page">
        <Blank
          title="We couldn’t find that work"
          description="It may have been deleted or created in a previous in-memory session. Reload restores samples."
          action={
            <Link href="/assignments" className="button primary">
              Back to assignments
            </Link>
          }
        />
      </div>
    );
  const table = type === 'assignment' ? 'assignments' : 'projects';
  const readOnly = work.status === 'archived';
  const p = progress(state, type, id);
  const tabs = [
    'overview',
    'tasks',
    'resources',
    ...(type === 'assignment' ? ['submissions'] : []),
    'activity',
  ];
  const course = courses.courses.find((c) => c.id === work.courseId);
  const subject = courses.sections.find((s) => s.id === work.subjectId);
  const topic = courses.topics.find((t) => t.id === work.topicId);
  const exam = exams.examinations.find((e) => e.id === work.examId);
  const syllabus = exams.nodes.find((n) => n.id === work.syllabusTopicId);
  return (
    <div className="aw-page">
      <Link className="text-action" href="/assignments">
        ← Assignment & Project workspace
      </Link>
      <header className="aw-page-heading">
        <div>
          <p className="eyebrow">
            {type === 'assignment' ? 'MY ASSIGNMENTS' : 'PROJECT WORKSPACE'} /{' '}
            {work.origin === 'sample' ? 'ILLUSTRATIVE SAMPLE' : 'THIS SESSION'}
          </p>
          <h1>{work.title}</h1>
          <p>
            {course?.title ?? 'Independent academic work'}
            {subject ? ` · ${subject.title}` : ''}
          </p>
        </div>
        <div className="aw-actions">
          <button className="button secondary" onClick={() => edit({ table, id })}>
            Edit {type}
          </button>
          {type === 'assignment' ? (
            <button
              className="button primary"
              onClick={() =>
                edit({ table: 'submissions', ownerId: id, preset: { status: 'submitted' } })
              }
            >
              Record Submission
            </button>
          ) : (
            <button
              className="button secondary"
              onClick={() => {
                if (!('objectives' in work)) return;
                const result = commit({
                  type: 'save',
                  table: 'projects',
                  record: {
                    ...work,
                    status: readOnly ? 'planning' : 'archived',
                    updatedAt: new Date().toISOString(),
                  },
                });
                if (!result.ok) report(result.error.message);
              }}
            >
              {readOnly ? 'Restore' : 'Archive'}
            </button>
          )}
          <button className="button aw-danger" onClick={() => remove(table, id, work.title)}>
            Delete {type}
          </button>
        </div>
      </header>
      <WorkNote />
      {readOnly && (
        <p className="aw-panel">
          Archived project · restore it before changing tasks or resources.
        </p>
      )}
      <div className="aw-summary-strip">
        <Status
          value={
            type === 'assignment' && assignmentOverdue(work as Assignment, today)
              ? 'overdue'
              : work.status
          }
        />
        <span>{label(work.priority)} priority</span>
        <span>Started {displayDate(work.startDate)}</span>
        <span>Due {displayDate(work.dueDate)}</span>
        <strong>{p.percent}% task progress</strong>
      </div>
      <Tabs.Root defaultValue="overview">
        <Tabs.List className="aw-tabs" aria-label={`${label(type)} detail sections`}>
          {tabs.map((t) => (
            <Tabs.Trigger className="aw-tab" key={t} value={t}>
              {label(t)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content value="overview" className="aw-tab-panel">
          <Metrics
            items={[
              { label: 'Leaf tasks', value: p.total },
              { label: 'Completed leaf tasks', value: p.completed },
              { label: 'Task progress', value: `${p.percent}%` },
              {
                label: 'Resources',
                value: state.resources.filter((r) => r.ownerId === id && r.ownerType === type)
                  .length,
              },
            ]}
          />
          <div className="aw-two-panels">
            <section className="aw-panel">
              <Heading title={type === 'project' ? 'Project overview' : 'Assignment overview'} />
              <p className="aw-preserve">{work.description || 'No description yet.'}</p>
              <h3>{'objectives' in work ? 'Objectives' : 'Instructions'}</h3>
              <p className="aw-preserve">
                {('objectives' in work ? work.objectives : work.instructions) || 'Not recorded.'}
              </p>
              {'technologyStack' in work && (
                <>
                  <h3>Technology stack</h3>
                  <p>{work.technologyStack || 'Not recorded.'}</p>
                  <div className="aw-actions">
                    {work.repositoryUrl && (
                      <a
                        className="text-action"
                        href={work.repositoryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Repository ↗
                      </a>
                    )}
                    {work.documentationUrl && (
                      <a
                        className="text-action"
                        href={work.documentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Documentation ↗
                      </a>
                    )}
                  </div>
                </>
              )}
            </section>
            <section className="aw-panel">
              <Heading title="Timeline & learning links" />
              <dl className="aw-detail-grid">
                <div>
                  <dt>Start / assigned date</dt>
                  <dd>{displayDate(work.startDate)}</dd>
                </div>
                <div>
                  <dt>Target / submission deadline</dt>
                  <dd>{displayDate(work.dueDate)}</dd>
                </div>
                <div>
                  <dt>Created</dt>
                  <dd>{new Date(work.createdAt).toLocaleDateString()}</dd>
                </div>
                <div>
                  <dt>Last updated</dt>
                  <dd>{new Date(work.updatedAt).toLocaleDateString()}</dd>
                </div>
              </dl>
              <div className="aw-learning-links">
                {course && <Link href={`/courses/${course.id}`}>{course.title} →</Link>}
                {topic && <Link href={`/courses/${course?.id}#curriculum`}>{topic.title} →</Link>}
                {exam && (
                  <Link href={`/examinations/${exam.id}`}>
                    {exam.name}
                    {syllabus ? ` / ${syllabus.title}` : ''} →
                  </Link>
                )}
              </div>
              <p className="aw-muted">
                Links reference existing records. Completing academic tasks does not silently
                complete course or examination topics.
              </p>
              <div className="aw-progress-label">
                <span>Completed leaf tasks</span>
                <strong>{p.percent}%</strong>
              </div>
              <ProgressBar value={p.percent} label={`${work.title} completion`} />
              <p className="aw-muted">
                {p.completed}/{p.total} leaf tasks complete. Parent tasks are not counted twice.
              </p>
            </section>
          </div>
          <section className="aw-panel">
            <Heading title="Upcoming work deadlines" />
            {deadlines(state)
              .filter(
                (d) => d.href === workHref(type, id) && !d.done && (!today || d.date >= today),
              )
              .map((d) => (
                <p className="aw-deadline" key={d.id}>
                  {d.title}
                  <span>{displayDate(d.date)}</span>
                </p>
              ))}
          </section>
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="tasks">
          <TaskManager ownerType={type} ownerId={id} readOnly={readOnly} />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="resources">
          <ResourceManager ownerType={type} ownerId={id} readOnly={readOnly} />
        </Tabs.Content>
        {type === 'assignment' && (
          <Tabs.Content className="aw-tab-panel" value="submissions">
            <SubmissionManager assignmentId={id} />
          </Tabs.Content>
        )}
        <Tabs.Content className="aw-tab-panel" value="activity">
          <Heading
            title="Recent activity"
            description="Bounded current-session history. Sample entries are labelled."
          />
          <ol className="aw-list">
            {state.activities
              .filter((a) => a.ownerType === type && a.ownerId === id)
              .slice(0, 30)
              .map((a) => (
                <li className="aw-record" key={a.id}>
                  <strong>
                    {a.message.startsWith('Progress:')
                      ? `Project task progress: ${a.message.slice(9)}%`
                      : a.message}
                  </strong>
                  <p>
                    {new Date(a.at).toLocaleString()} ·{' '}
                    {a.origin === 'sample' ? 'Illustrative sample' : 'This session'}
                  </p>
                </li>
              ))}
          </ol>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
