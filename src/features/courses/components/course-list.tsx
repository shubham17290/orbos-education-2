import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ProgressBar } from '@/components/ui/primitives';
import { CATEGORY_LABELS } from '../constants';
import type { CourseWithProgress } from '../lib/progress';
import { CourseActionsMenu } from './course-actions-menu';
import { CourseVisual } from './course-visual';
import { lastStudiedText } from './last-studied';
import { CourseStatusBadge } from './status-badge';

export function CourseList({ items }: { items: CourseWithProgress[] }) {
  return (
    <ul className="cm-course-list" aria-label="Courses">
      {items.map((item) => {
        const { course, progress } = item;
        return (
          <li key={course.id}>
            <article className="cm-list-row" aria-labelledby={`course-row-${course.id}`}>
              <CourseVisual tone={course.tone} icon={course.icon} size="sm" />
              <div className="cm-list-main">
                <h3 id={`course-row-${course.id}`}>
                  <Link href={`/courses/${course.id}`} className="cm-title-link">
                    {course.title}
                  </Link>
                </h3>
                <p className="cm-list-meta">
                  <span>{CATEGORY_LABELS[course.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {progress.totalSections} sections · {progress.totalTopics} topics ·{' '}
                    {progress.completedTopics} completed
                  </span>
                </p>
                <p className="cm-list-description">{course.description || 'No description yet.'}</p>
                <p className="cm-list-meta">
                  <span className="sr-only">Last studied: </span>
                  {lastStudiedText(item)}
                </p>
              </div>
              <div className="cm-list-status">
                <CourseStatusBadge status={course.status} />
              </div>
              <div className="cm-list-progress">
                <div className="course-progress-label">
                  <span>Progress</span>
                  <strong>{progress.hasTopics ? `${progress.percent}%` : 'No topics'}</strong>
                </div>
                <ProgressBar
                  value={progress.percent}
                  label={`${course.title} completion`}
                  tone={course.tone}
                />
              </div>
              <div className="cm-list-actions">
                <Link
                  className="text-action"
                  href={`/courses/${course.id}#curriculum`}
                  aria-label={`Continue learning ${course.title}`}
                >
                  Continue
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
                <CourseActionsMenu course={course} />
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
