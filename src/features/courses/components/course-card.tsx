import { ArrowRight, Clock } from 'lucide-react';
import Link from 'next/link';
import { ProgressBar } from '@/components/ui/primitives';
import { CATEGORY_LABELS } from '../constants';
import type { CourseWithProgress } from '../lib/progress';
import { CourseActionsMenu } from './course-actions-menu';
import { CourseVisual } from './course-visual';
import { lastStudiedText } from './last-studied';
import { CourseStatusBadge } from './status-badge';

export function CourseCard({ item }: { item: CourseWithProgress }) {
  const { course, progress } = item;
  return (
    <article className="course-card cm-course-card" aria-labelledby={`course-${course.id}-title`}>
      <div className="course-top">
        <CourseVisual tone={course.tone} icon={course.icon} />
        <CourseActionsMenu course={course} />
      </div>
      <div className="cm-card-meta">
        <span className="course-category">{CATEGORY_LABELS[course.category].toUpperCase()}</span>
        <CourseStatusBadge status={course.status} />
      </div>
      <h3 id={`course-${course.id}-title`}>
        <Link href={`/courses/${course.id}`} className="cm-title-link">
          {course.title}
        </Link>
      </h3>
      <p className="cm-card-description">{course.description || 'No description yet.'}</p>
      <dl className="cm-card-counts">
        <div>
          <dt>Sections</dt>
          <dd>{progress.totalSections}</dd>
        </div>
        <div>
          <dt>Topics</dt>
          <dd>{progress.totalTopics}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{progress.completedTopics}</dd>
        </div>
      </dl>
      <div className="course-progress-label">
        <span>Course progress</span>
        <strong>{progress.hasTopics ? `${progress.percent}%` : 'No topics yet'}</strong>
      </div>
      <ProgressBar
        value={progress.percent}
        label={`${course.title} completion`}
        tone={course.tone}
      />
      <p className="cm-last-studied">
        <Clock size={12} aria-hidden="true" />
        <span>
          <span className="sr-only">Last studied: </span>
          {lastStudiedText(item)}
        </span>
      </p>
      <div className="course-footer">
        <span>
          {progress.completedTopics}/{progress.totalTopics} topics
        </span>
        <Link
          href={`/courses/${course.id}#curriculum`}
          aria-label={`Continue learning ${course.title}`}
        >
          Continue learning
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
