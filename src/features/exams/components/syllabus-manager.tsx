'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCourses } from '@/features/courses';
import { ProgressBar } from '@/components/ui/primitives';
import { useExaminations } from '../state/exams-provider';
import { descendantIds } from '../state/exams-reducer';
import { topicProgress } from '../lib/analytics';
import type { SyllabusNode } from '../types';
import { useExamDetail } from './detail-context';
import { AddButton, Blank, PanelHeading, Status } from './shared';
import { humanize } from './record-editor';

export function SyllabusManager() {
  const { state, commit } = useExaminations();
  const { exam, readOnly, edit, remove, updateNode } = useExamDetail();
  const nodes = state.nodes.filter((n) => n.examId === exam.id);
  const [expanded, setExpanded] = useState(
    () => new Set(nodes.filter((n) => n.kind === 'subject' || n.kind === 'unit').map((n) => n.id)),
  );
  const [error, setError] = useState('');
  function toggle(id: string) {
    setExpanded((values) => {
      const next = new Set(values);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function render(parentId: string | null, depth: number) {
    const siblings = nodes.filter((n) => n.parentId === parentId).sort((a, b) => a.order - b.order);
    return siblings.map((node, index) => {
      const childKind = (
        { subject: 'unit', unit: 'topic', topic: 'subtopic', subtopic: null } as const
      )[node.kind];
      const children = nodes.filter((n) => n.parentId === node.id);
      const descendants = descendantIds(nodes, node.id);
      const progress = topicProgress(nodes.filter((n) => descendants.has(n.id)));
      return (
        <div className={`em-syllabus-branch em-depth-${depth}`} key={node.id}>
          <div className={`em-syllabus-row em-kind-${node.kind}`}>
            <div className="em-syllabus-row-main">
              {childKind ? (
                <button
                  className="icon-button"
                  aria-label={`${expanded.has(node.id) ? 'Collapse' : 'Expand'} ${node.title}`}
                  aria-expanded={expanded.has(node.id)}
                  onClick={() => toggle(node.id)}
                >
                  {expanded.has(node.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
              ) : (
                <BookOpen size={14} />
              )}
              <div className="em-node-copy">
                <span className="em-kicker">
                  {humanize(node.kind)} · {humanize(node.priority)} priority
                </span>
                <h3>{node.title}</h3>
                {node.description && <p>{node.description}</p>}
                {(node.kind === 'subject' || node.kind === 'unit') && (
                  <div className="em-node-progress">
                    <ProgressBar
                      value={progress.percentage}
                      label={`${node.title} topic completion`}
                    />
                    <span>
                      {progress.completed}/{progress.total} topics
                    </span>
                  </div>
                )}
              </div>
              <Status value={node.status} />
            </div>
            <div className="em-node-actions">
              {node.kind === 'topic' && (
                <button
                  className="button secondary"
                  disabled={readOnly}
                  onClick={() =>
                    updateNode(node, node.status === 'completed' ? 'not-started' : 'completed')
                  }
                >
                  {node.status === 'completed' ? 'Reopen' : 'Mark completed'}
                </button>
              )}
              {childKind && (
                <button
                  className="button secondary"
                  disabled={readOnly}
                  onClick={() =>
                    edit({ table: 'nodes', examId: exam.id, parentId: node.id, kind: childKind })
                  }
                >
                  <Plus size={12} />
                  Add {childKind}
                </button>
              )}
              <button
                className="icon-button"
                disabled={readOnly}
                aria-label={`Edit ${node.title}`}
                onClick={() =>
                  edit({ table: 'nodes', id: node.id, examId: exam.id, kind: node.kind })
                }
              >
                <Pencil size={14} />
              </button>
              {([-1, 1] as const).map((direction) => (
                <button
                  key={direction}
                  className="icon-button"
                  disabled={
                    readOnly || (direction === -1 ? index === 0 : index === siblings.length - 1)
                  }
                  aria-label={`Move ${node.title} ${direction === -1 ? 'up' : 'down'}`}
                  onClick={() => {
                    const result = commit({ type: 'move', id: node.id, direction });
                    if (!result.ok) setError(result.error.message);
                  }}
                >
                  {direction === -1 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                </button>
              ))}
              <button
                className="icon-button em-danger-text"
                disabled={readOnly}
                aria-label={`Delete ${node.title}`}
                onClick={() => remove('nodes', node.id, node.title)}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <LearningLinks node={node} />
          </div>
          {expanded.has(node.id) && childKind && (
            <div className="em-node-children">
              {children.length ? (
                render(node.id, depth + 1)
              ) : (
                <p className="em-empty-inline">
                  No {childKind}s yet. Add one to build this part of the syllabus.
                </p>
              )}
            </div>
          )}
        </div>
      );
    });
  }
  return (
    <section>
      <PanelHeading
        title="Your syllabus, clearly mapped"
        description="Subjects → units → topics → optional subtopics. Progress is derived from topic status only."
        action={
          !readOnly && (
            <AddButton
              onClick={() =>
                edit({ table: 'nodes', examId: exam.id, parentId: null, kind: 'subject' })
              }
            >
              Add subject
            </AddButton>
          )
        }
      />
      <div className="em-inline-actions">
        <button
          className="text-action"
          onClick={() => setExpanded(new Set(nodes.map((n) => n.id)))}
        >
          Expand all
        </button>
        <button className="text-action" onClick={() => setExpanded(new Set())}>
          Collapse all
        </button>
        <span>Subtopics do not inflate topic completion.</span>
      </div>
      {error && (
        <p className="cm-error" role="alert">
          {error}
        </p>
      )}
      {nodes.length ? (
        <div className="em-syllabus-tree">{render(null, 0)}</div>
      ) : (
        <Blank
          title="Make the syllabus your own"
          description="Start with a subject, add a unit, then break it down into manageable topics."
        />
      )}
    </section>
  );
}
export function LearningLinks({ node }: { node: SyllabusNode }) {
  const { state: courses } = useCourses();
  const course = courses.courses.find((c) => c.id === node.courseId);
  const topic = courses.topics.find(
    (t) => t.id === node.learningTopicId && t.courseId === course?.id,
  );
  const resources = courses.resources.filter(
    (r) => node.resourceIds.includes(r.id) && r.courseId === course?.id,
  );
  if (!course) return null;
  return (
    <div className="em-learning-links">
      <Link href={`/courses/${course.id}${topic ? '#curriculum' : ''}`}>
        <BookOpen size={12} />
        {course.title}
        {topic ? ` · ${topic.title}` : ''}
      </Link>
      {resources.map((resource) => (
        <Link key={resource.id} href={`/courses/${course.id}#resources`}>
          Resource: {resource.title}
        </Link>
      ))}
    </div>
  );
}
