import type { Id } from '@/types';
import type {
  EventFormValues,
  MilestoneFormValues,
  SessionFormValues,
  SubjectFormValues,
} from '../schemas';
import type { AcademicEvent, Milestone, StudySession, Subject } from '../types';
import { minutesBetween } from './dates';

const emptyToNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());
const numberOrNull = (value: string): number | null => (value.trim() === '' ? null : Number(value));

export type SessionInput = Pick<
  StudySession,
  | 'title'
  | 'subjectId'
  | 'courseId'
  | 'topicId'
  | 'date'
  | 'startTime'
  | 'endTime'
  | 'priority'
  | 'description'
  | 'status'
  | 'actualMinutes'
>;
export type EventInput = Omit<AcademicEvent, 'id' | 'createdAt' | 'updatedAt'>;
export type SubjectInput = Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>;
export type MilestoneInput = Omit<Milestone, 'id' | 'createdAt' | 'updatedAt'>;

export function toSessionInput(values: SessionFormValues): SessionInput {
  const courseId = emptyToNull(values.courseId);
  return {
    title: values.title.trim(),
    subjectId: emptyToNull(values.subjectId),
    courseId,
    topicId: courseId ? emptyToNull(values.topicId) : null,
    date: values.date,
    startTime: values.startTime,
    endTime: values.endTime,
    priority: values.priority,
    description: values.description.trim(),
    status: values.status,
    actualMinutes: values.status === 'completed' ? numberOrNull(values.actualMinutes) : null,
  };
}

export interface SessionDefaults {
  date: string;
  startTime?: string;
  endTime?: string;
  subjectId?: Id;
  courseId?: Id;
  topicId?: Id;
}

export function toSessionFormValues(
  session: StudySession | undefined,
  defaults: SessionDefaults,
): SessionFormValues {
  if (session) {
    return {
      title: session.title,
      subjectId: session.subjectId ?? '',
      courseId: session.courseId ?? '',
      topicId: session.topicId ?? '',
      date: session.date,
      startTime: session.startTime,
      endTime: session.endTime,
      priority: session.priority,
      description: session.description,
      status: session.status,
      actualMinutes: session.actualMinutes != null ? String(session.actualMinutes) : '',
    };
  }
  const startTime = defaults.startTime ?? '18:00';
  const endTime = defaults.endTime ?? '19:00';
  return {
    title: '',
    subjectId: defaults.subjectId ?? '',
    courseId: defaults.courseId ?? '',
    topicId: defaults.topicId ?? '',
    date: defaults.date,
    startTime,
    endTime,
    priority: 'medium',
    description: '',
    status: 'planned',
    actualMinutes: '',
  };
}

/** Default "actual minutes" when a form switches status to completed. */
export function defaultActualMinutes(
  values: Pick<SessionFormValues, 'startTime' | 'endTime'>,
): string {
  const minutes = minutesBetween(values.startTime, values.endTime);
  return Number.isFinite(minutes) && minutes > 0 ? String(minutes) : '';
}

export function toEventInput(values: EventFormValues): EventInput {
  const endDate = emptyToNull(values.endDate);
  return {
    title: values.title.trim(),
    type: values.type,
    startDate: values.startDate,
    endDate: endDate && endDate !== values.startDate ? endDate : null,
    allDay: values.allDay,
    startTime: values.allDay ? null : emptyToNull(values.startTime),
    endTime: values.allDay ? null : emptyToNull(values.endTime),
    description: values.description.trim(),
    courseId: emptyToNull(values.courseId),
    subjectId: emptyToNull(values.subjectId),
    priority: values.priority,
    status: values.status,
  };
}

export function toEventFormValues(event: AcademicEvent | undefined, date: string): EventFormValues {
  return {
    title: event?.title ?? '',
    type: event?.type ?? 'examination',
    startDate: event?.startDate ?? date,
    endDate: event?.endDate ?? '',
    allDay: event?.allDay ?? false,
    startTime: event?.startTime ?? (event ? '' : '10:00'),
    endTime: event?.endTime ?? (event ? '' : '12:00'),
    description: event?.description ?? '',
    courseId: event?.courseId ?? '',
    subjectId: event?.subjectId ?? '',
    priority: event?.priority ?? 'medium',
    status: event?.status ?? 'scheduled',
  };
}

export function toSubjectInput(values: SubjectFormValues): SubjectInput {
  const courseId = emptyToNull(values.courseId);
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    category: values.category,
    courseId,
    sectionId: courseId ? emptyToNull(values.sectionId) : null,
    priority: values.priority,
    targetDate: emptyToNull(values.targetDate),
    manualTotalTopics: courseId ? null : (numberOrNull(values.manualTotalTopics) ?? 0),
    manualCompletedTopics: courseId ? null : (numberOrNull(values.manualCompletedTopics) ?? 0),
  };
}

export function toSubjectFormValues(subject?: Subject): SubjectFormValues {
  return {
    name: subject?.name ?? '',
    description: subject?.description ?? '',
    category: (subject?.category as SubjectFormValues['category']) ?? 'computer-science',
    courseId: subject?.courseId ?? '',
    sectionId: subject?.sectionId ?? '',
    priority: subject?.priority ?? 'medium',
    targetDate: subject?.targetDate ?? '',
    manualTotalTopics: subject?.manualTotalTopics != null ? String(subject.manualTotalTopics) : '',
    manualCompletedTopics:
      subject?.manualCompletedTopics != null ? String(subject.manualCompletedTopics) : '',
  };
}

export function toMilestoneInput(values: MilestoneFormValues): MilestoneInput {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    courseId: emptyToNull(values.courseId),
    subjectId: emptyToNull(values.subjectId),
    targetDate: values.targetDate,
    priority: values.priority,
    status: values.status,
    completedDate: values.status === 'completed' ? emptyToNull(values.completedDate) : null,
  };
}

export function toMilestoneFormValues(
  milestone: Milestone | undefined,
  targetDate: string,
): MilestoneFormValues {
  return {
    title: milestone?.title ?? '',
    description: milestone?.description ?? '',
    courseId: milestone?.courseId ?? '',
    subjectId: milestone?.subjectId ?? '',
    targetDate: milestone?.targetDate ?? targetDate,
    priority: milestone?.priority ?? 'medium',
    status: milestone?.status ?? 'not-started',
    completedDate: milestone?.completedDate ?? '',
  };
}
