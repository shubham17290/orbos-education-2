'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { ProgressBar } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';
import type { SectionProgress } from '../lib/progress';
import { useCourses } from '../state/courses-context';
import type { LearningResource } from '../types';
import { afterMenuClose } from './course-actions-menu';
import { useCourseDetail } from './course-detail-context';
import { TopicItem } from './topic-item';

interface SectionItemProps {
  progress: SectionProgress;
  index: number;
  total: number;
  expanded: boolean;
  onToggle: () => void;
  resources: LearningResource[];
}

export function SectionItem({
  progress,
  index,
  total,
  expanded,
  onToggle,
  resources,
}: SectionItemProps) {
  const { section, topics, completedTopics, totalTopics, percent, hasTopics } = progress;
  const { moveSection } = useCourses();
  const { course, readOnly, addTopic, editSection, deleteSection } = useCourseDetail();
  const panelId = `section-panel-${section.id}`;
  const number = String(index + 1).padStart(2, '0');

  return (
    <li className={cn('cm-section', expanded && 'is-expanded')}>
      <div className="cm-section-header">
        <h3 className="cm-section-title">
          <button
            type="button"
            className="cm-section-toggle"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={onToggle}
          >
            <ChevronDown size={16} aria-hidden="true" className="cm-chevron" />
            <span className="cm-section-number">Section {number}</span>
            <span className="cm-section-name">{section.title}</span>
          </button>
        </h3>
        <div className="cm-section-progress">
          <span className="cm-muted">
            {hasTopics ? `${completedTopics}/${totalTopics} topics · ${percent}%` : 'No topics'}
          </span>
          <ProgressBar value={percent} label={`${section.title} completion`} tone={course.tone} />
        </div>
        {!readOnly && (
          <div className="cm-section-actions">
            <button
              type="button"
              className="button secondary cm-compact-button"
              onClick={() => addTopic(section.id)}
              aria-label={`Add topic to ${section.title}`}
            >
              <Plus size={14} aria-hidden="true" />
              <span className="cm-hide-mobile">Add Topic</span>
            </button>
            <Dropdown.Root>
              <Dropdown.Trigger asChild>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Manage section ${section.title}`}
                >
                  <MoreHorizontal size={17} />
                </button>
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Content className="dropdown" align="end" sideOffset={5}>
                  <Dropdown.Item
                    className="dropdown-item"
                    onSelect={() => afterMenuClose(() => editSection(section.id))}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Edit section
                  </Dropdown.Item>
                  <Dropdown.Item
                    className="dropdown-item"
                    disabled={index === 0}
                    onSelect={() => moveSection(section.id, 'up')}
                  >
                    <ArrowUp size={15} aria-hidden="true" />
                    Move section up
                  </Dropdown.Item>
                  <Dropdown.Item
                    className="dropdown-item"
                    disabled={index === total - 1}
                    onSelect={() => moveSection(section.id, 'down')}
                  >
                    <ArrowDown size={15} aria-hidden="true" />
                    Move section down
                  </Dropdown.Item>
                  <Dropdown.Separator className="dropdown-separator" />
                  <Dropdown.Item
                    className="dropdown-item cm-danger-item"
                    onSelect={() => afterMenuClose(() => deleteSection(section.id))}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete section
                  </Dropdown.Item>
                </Dropdown.Content>
              </Dropdown.Portal>
            </Dropdown.Root>
          </div>
        )}
      </div>
      <div id={panelId} className="cm-section-panel" hidden={!expanded}>
        {section.description && <p className="cm-section-description">{section.description}</p>}
        {topics.length === 0 ? (
          <div className="cm-section-empty">
            <p className="cm-muted">No topics in this section yet.</p>
            {!readOnly && (
              <button type="button" className="text-action" onClick={() => addTopic(section.id)}>
                <Plus size={14} aria-hidden="true" /> Add the first topic
              </button>
            )}
          </div>
        ) : (
          <ol className="cm-topics" aria-label={`Topics in ${section.title}`}>
            {topics.map((topic, topicIndex) => (
              <TopicItem
                key={topic.id}
                topic={topic}
                isFirst={topicIndex === 0}
                isLast={topicIndex === topics.length - 1}
                resourceCount={resources.filter((resource) => resource.topicId === topic.id).length}
              />
            ))}
          </ol>
        )}
      </div>
    </li>
  );
}
