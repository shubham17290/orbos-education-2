'use client';

import {
  Archive,
  BookPlus,
  CheckCircle2,
  FolderPlus,
  History,
  ListPlus,
  Paperclip,
  RotateCcw,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { ACTIVITY_LABELS } from '../constants';
import type { ActivityType, Course, LearningActivity } from '../types';
import { EmptyState } from '@/components/ui/empty-state';
import { LocalTime } from './local-time';

const activityIcons: Record<ActivityType, { icon: LucideIcon; tone: string }> = {
  'course-created': { icon: BookPlus, tone: 'blue' },
  'course-completed': { icon: Trophy, tone: 'green' },
  'course-archived': { icon: Archive, tone: 'purple' },
  'section-added': { icon: FolderPlus, tone: 'blue' },
  'topic-added': { icon: ListPlus, tone: 'blue' },
  'topic-completed': { icon: CheckCircle2, tone: 'green' },
  'topic-reopened': { icon: RotateCcw, tone: 'orange' },
  'resource-added': { icon: Paperclip, tone: 'purple' },
};

interface LearningHistoryProps {
  activities: LearningActivity[];
  courses: Course[];
  /** Show the associated course on each entry (for cross-course lists). */
  showCourse?: boolean;
  limit?: number;
  emptyDescription?: string;
}

export function LearningHistory({
  activities,
  courses,
  showCourse = false,
  limit,
  emptyDescription = 'Completing topics, adding sections and saving resources will appear here.',
}: LearningHistoryProps) {
  const sorted = [...activities].sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1));
  const visible = limit ? sorted.slice(0, limit) : sorted;
  if (visible.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No learning activity yet"
        description={emptyDescription}
        compact
      />
    );
  }
  return (
    <ol className="cm-history">
      {visible.map((entry) => {
        const { icon: Icon, tone } = activityIcons[entry.type];
        const course = courses.find((item) => item.id === entry.courseId);
        return (
          <li key={entry.id} className="cm-history-item">
            <span className={`timeline-icon cm-history-icon ${tone}`} aria-hidden="true">
              <Icon size={15} />
            </span>
            <div className="cm-history-body">
              <p className="cm-history-type">
                <strong>{ACTIVITY_LABELS[entry.type]}</strong>
                <span className={`cm-origin ${entry.origin}`}>
                  {entry.origin === 'sample' ? 'Sample' : 'This session'}
                </span>
              </p>
              <p className="cm-history-description">{entry.description}</p>
              <p className="cm-history-meta">
                {showCourse && course && (
                  <>
                    <Link href={`/courses/${course.id}`} className="cm-history-course">
                      {course.title}
                    </Link>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <LocalTime value={entry.occurredAt} />
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
