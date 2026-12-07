'use client';

import { FolderPlus, ListTree } from 'lucide-react';
import { useState } from 'react';
import type { Id } from '@/types';
import { pluralize } from '../lib/format';
import type { CourseProgress } from '../lib/progress';
import type { LearningResource } from '../types';
import { useCourseDetail } from './course-detail-context';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionItem } from './section-item';

/** Curriculum tab: Course → Sections → Topics, with expand / collapse. */
export function CurriculumView({
  progress,
  resources,
}: {
  progress: CourseProgress;
  resources: LearningResource[];
}) {
  const { readOnly, addSection } = useCourseDetail();
  // Sections are expanded unless the user collapsed them.
  const [collapsed, setCollapsed] = useState<Set<Id>>(() => new Set());

  const toggle = (id: Id) =>
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section aria-labelledby="curriculum-heading">
      <div className="cm-toolbar">
        <div>
          <h2 id="curriculum-heading">Curriculum</h2>
          <p className="cm-muted">
            {pluralize(progress.totalSections, 'section')} ·{' '}
            {pluralize(progress.totalTopics, 'topic')} · {progress.completedTopics} completed
          </p>
        </div>
        <div className="cm-button-row">
          {progress.sections.length > 0 && (
            <>
              <button
                type="button"
                className="button secondary"
                onClick={() => setCollapsed(new Set())}
              >
                Expand all
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={() => setCollapsed(new Set(progress.sections.map((s) => s.section.id)))}
              >
                Collapse all
              </button>
            </>
          )}
          {!readOnly && (
            <button type="button" className="button primary" onClick={addSection}>
              <FolderPlus size={15} aria-hidden="true" />
              Add Section
            </button>
          )}
        </div>
      </div>

      {progress.sections.length === 0 ? (
        <EmptyState
          icon={ListTree}
          title="No sections yet"
          description="Sections group related topics — for example, one per unit or chapter."
          action={
            !readOnly ? (
              <button type="button" className="button primary" onClick={addSection}>
                <FolderPlus size={15} aria-hidden="true" />
                Add your first section
              </button>
            ) : undefined
          }
        />
      ) : (
        <ol className="cm-sections">
          {progress.sections.map((sectionProgress, index) => (
            <SectionItem
              key={sectionProgress.section.id}
              progress={sectionProgress}
              index={index}
              total={progress.sections.length}
              expanded={!collapsed.has(sectionProgress.section.id)}
              onToggle={() => toggle(sectionProgress.section.id)}
              resources={resources}
            />
          ))}
        </ol>
      )}
    </section>
  );
}
