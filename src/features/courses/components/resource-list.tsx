'use client';

import * as Dropdown from '@radix-ui/react-dropdown-menu';
import {
  BookMarked,
  ExternalLink,
  FileText,
  Globe,
  Library,
  MoreHorizontal,
  Newspaper,
  Paperclip,
  Pencil,
  PlayCircle,
  Plus,
  Shapes,
  StickyNote,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RESOURCE_TYPE_LABELS, RESOURCE_TYPES } from '../constants';
import type { CourseProgress } from '../lib/progress';
import { isSafeHttpUrl } from '../schemas';
import type { LearningResource, ResourceType } from '../types';
import { afterMenuClose } from './course-actions-menu';
import { useCourseDetail } from './course-detail-context';
import { EmptyState } from '@/components/ui/empty-state';

const typeIcons: Record<ResourceType, LucideIcon> = {
  video: PlayCircle,
  article: Newspaper,
  documentation: BookMarked,
  pdf: FileText,
  website: Globe,
  book: Library,
  notes: StickyNote,
  other: Shapes,
};

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Resources tab: course- and topic-level learning materials with type filtering. */
export function ResourceList({
  resources,
  progress,
}: {
  resources: LearningResource[];
  progress: CourseProgress;
}) {
  const { readOnly, addResource, editResource, deleteResource } = useCourseDetail();
  const [type, setType] = useState<'all' | ResourceType>('all');
  const topicTitles = useMemo(
    () =>
      new Map(
        progress.sections.flatMap((section) =>
          section.topics.map((topic) => [topic.id, topic.title]),
        ),
      ),
    [progress.sections],
  );
  const visible =
    type === 'all' ? resources : resources.filter((resource) => resource.type === type);
  const presentTypes = RESOURCE_TYPES.filter((value) =>
    resources.some((resource) => resource.type === value),
  );

  return (
    <section aria-labelledby="resources-heading">
      <div className="cm-toolbar">
        <div>
          <h2 id="resources-heading">Learning resources</h2>
          <p className="cm-muted">Links and references for this course and its topics.</p>
        </div>
        {!readOnly && (
          <button type="button" className="button primary" onClick={() => addResource()}>
            <Plus size={15} aria-hidden="true" />
            Add Resource
          </button>
        )}
      </div>

      {resources.length > 0 && (
        <div className="cm-chip-row" role="group" aria-label="Filter resources by type">
          <button
            type="button"
            className="cm-chip"
            aria-pressed={type === 'all'}
            onClick={() => setType('all')}
          >
            All types <span className="cm-chip-count">{resources.length}</span>
          </button>
          {presentTypes.map((value) => (
            <button
              key={value}
              type="button"
              className="cm-chip"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {RESOURCE_TYPE_LABELS[value]}
              <span className="cm-chip-count">
                {resources.filter((resource) => resource.type === value).length}
              </span>
            </button>
          ))}
        </div>
      )}

      {resources.length === 0 ? (
        <EmptyState
          icon={Paperclip}
          title="No resources yet"
          description="Add videos, articles, documentation, books or notes for this course or a specific topic."
          action={
            !readOnly ? (
              <button type="button" className="button primary" onClick={() => addResource()}>
                <Plus size={15} aria-hidden="true" />
                Add your first resource
              </button>
            ) : undefined
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Paperclip}
          title={`No ${RESOURCE_TYPE_LABELS[type as ResourceType].toLowerCase()} resources`}
          description="Choose another type to see more resources."
          compact
          action={
            <button type="button" className="button secondary" onClick={() => setType('all')}>
              Show all types
            </button>
          }
        />
      ) : (
        <ul className="cm-resources">
          {visible.map((resource) => {
            const Icon = typeIcons[resource.type];
            const link = isSafeHttpUrl(resource.reference);
            const topicTitle = resource.topicId ? topicTitles.get(resource.topicId) : undefined;
            return (
              <li key={resource.id} className="cm-resource">
                <span className="cm-resource-icon" aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div className="cm-resource-main">
                  <h3>{resource.title}</h3>
                  <p className="cm-resource-meta">
                    <span className="badge neutral">{RESOURCE_TYPE_LABELS[resource.type]}</span>
                    <span>{topicTitle ? `Topic: ${topicTitle}` : 'Course-wide'}</span>
                  </p>
                  {resource.description && (
                    <p className="cm-resource-description">{resource.description}</p>
                  )}
                  {link ? (
                    <a
                      className="text-action cm-resource-link"
                      href={resource.reference}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open {hostname(resource.reference)}
                      <ExternalLink size={13} aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <p className="cm-resource-reference">
                      <span className="sr-only">Reference: </span>
                      {resource.reference}
                    </p>
                  )}
                </div>
                {!readOnly && (
                  <Dropdown.Root>
                    <Dropdown.Trigger asChild>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Manage resource ${resource.title}`}
                      >
                        <MoreHorizontal size={16} />
                      </button>
                    </Dropdown.Trigger>
                    <Dropdown.Portal>
                      <Dropdown.Content className="dropdown" align="end" sideOffset={5}>
                        <Dropdown.Item
                          className="dropdown-item"
                          onSelect={() => afterMenuClose(() => editResource(resource.id))}
                        >
                          <Pencil size={15} aria-hidden="true" />
                          Edit resource
                        </Dropdown.Item>
                        <Dropdown.Separator className="dropdown-separator" />
                        <Dropdown.Item
                          className="dropdown-item cm-danger-item"
                          onSelect={() => afterMenuClose(() => deleteResource(resource.id))}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Delete resource
                        </Dropdown.Item>
                      </Dropdown.Content>
                    </Dropdown.Portal>
                  </Dropdown.Root>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
