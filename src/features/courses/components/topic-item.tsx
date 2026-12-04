'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  CircleDot,
  Clock,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDuration, pluralize } from '../lib/format';
import { useCourses } from '../state/courses-context';
import type { Topic } from '../types';
import { afterMenuClose } from './course-actions-menu';
import { useCourseDetail } from './course-detail-context';
import { topicStatusLabel } from './status-badge';

interface TopicItemProps {
  topic: Topic;
  isFirst: boolean;
  isLast: boolean;
  resourceCount: number;
}

export function TopicItem({ topic, isFirst, isLast, resourceCount }: TopicItemProps) {
  const { setTopicStatus, moveTopic } = useCourses();
  const { readOnly, editTopic, deleteTopic, addResource, showTab } = useCourseDetail();
  const completed = topic.status === 'completed';
  const checkboxId = `topic-${topic.id}-done`;
  const duration = formatDuration(topic.estimatedMinutes);

  return (
    <li className={cn('cm-topic', `status-${topic.status}`)}>
      <input
        id={checkboxId}
        type="checkbox"
        className="cm-checkbox"
        checked={completed}
        disabled={readOnly}
        onChange={(event) =>
          setTopicStatus(topic.id, event.target.checked ? 'completed' : 'not-started')
        }
        aria-describedby={`topic-${topic.id}-status`}
      />
      <div className="cm-topic-main">
        <label htmlFor={checkboxId} className="cm-topic-title">
          {topic.title}
        </label>
        {topic.description && <p className="cm-topic-description">{topic.description}</p>}
        <p className="cm-topic-meta">
          <span id={`topic-${topic.id}-status`} className={`cm-topic-status ${topic.status}`}>
            {topicStatusLabel(topic.status)}
          </span>
          {duration && (
            <span>
              <Clock size={11} aria-hidden="true" /> {duration}
            </span>
          )}
          {resourceCount > 0 && (
            <button type="button" className="cm-link-button" onClick={() => showTab('resources')}>
              <Paperclip size={11} aria-hidden="true" /> {pluralize(resourceCount, 'resource')}
            </button>
          )}
        </p>
      </div>
      {!readOnly && (
        <Dropdown.Root>
          <Dropdown.Trigger asChild>
            <button
              type="button"
              className="icon-button cm-topic-menu"
              aria-label={`Manage topic ${topic.title}`}
            >
              <MoreHorizontal size={16} />
            </button>
          </Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content className="dropdown" align="end" sideOffset={5}>
              {topic.status !== 'in-progress' && (
                <Dropdown.Item
                  className="dropdown-item"
                  onSelect={() => setTopicStatus(topic.id, 'in-progress')}
                >
                  <CircleDot size={15} aria-hidden="true" />
                  Mark in progress
                </Dropdown.Item>
              )}
              {topic.status !== 'not-started' && (
                <Dropdown.Item
                  className="dropdown-item"
                  onSelect={() => setTopicStatus(topic.id, 'not-started')}
                >
                  <Circle size={15} aria-hidden="true" />
                  {completed ? 'Mark incomplete' : 'Mark not started'}
                </Dropdown.Item>
              )}
              <Dropdown.Item
                className="dropdown-item"
                onSelect={() => afterMenuClose(() => editTopic(topic.id))}
              >
                <Pencil size={15} aria-hidden="true" />
                Edit topic
              </Dropdown.Item>
              <Dropdown.Item
                className="dropdown-item"
                onSelect={() => afterMenuClose(() => addResource(topic.id))}
              >
                <Paperclip size={15} aria-hidden="true" />
                Add resource
              </Dropdown.Item>
              <Dropdown.Item
                className="dropdown-item"
                disabled={isFirst}
                onSelect={() => moveTopic(topic.id, 'up')}
              >
                <ArrowUp size={15} aria-hidden="true" />
                Move up
              </Dropdown.Item>
              <Dropdown.Item
                className="dropdown-item"
                disabled={isLast}
                onSelect={() => moveTopic(topic.id, 'down')}
              >
                <ArrowDown size={15} aria-hidden="true" />
                Move down
              </Dropdown.Item>
              <Dropdown.Separator className="dropdown-separator" />
              <Dropdown.Item
                className="dropdown-item cm-danger-item"
                onSelect={() => afterMenuClose(() => deleteTopic(topic.id))}
              >
                <Trash2 size={15} aria-hidden="true" />
                Delete topic
              </Dropdown.Item>
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
      )}
    </li>
  );
}
