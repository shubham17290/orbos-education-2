import { CheckCircle2, Circle, CircleDot } from 'lucide-react';
import { COURSE_STATUS_LABELS, TOPIC_STATUS_LABELS } from '../constants';
import type { CourseStatus, TopicStatus } from '../types';

const courseTone: Record<CourseStatus, string> = {
  'not-started': 'neutral',
  'in-progress': 'blue',
  completed: 'green',
  archived: 'neutral cm-badge-archived',
};

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  return (
    <span className={`badge ${courseTone[status]}`}>
      <span className="badge-dot" aria-hidden="true" />
      {COURSE_STATUS_LABELS[status]}
    </span>
  );
}

/** Icon + text, so status is never conveyed by colour alone. */
export function TopicStatusIcon({ status, size = 16 }: { status: TopicStatus; size?: number }) {
  if (status === 'completed')
    return <CheckCircle2 size={size} className="cm-topic-icon completed" aria-hidden="true" />;
  if (status === 'in-progress')
    return <CircleDot size={size} className="cm-topic-icon in-progress" aria-hidden="true" />;
  return <Circle size={size} className="cm-topic-icon not-started" aria-hidden="true" />;
}

export function topicStatusLabel(status: TopicStatus): string {
  return TOPIC_STATUS_LABELS[status];
}
