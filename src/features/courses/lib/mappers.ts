import type {
  CourseFormValues,
  ResourceFormValues,
  SectionFormValues,
  TopicFormValues,
} from '../schemas';
import type { Course, CourseSection, LearningResource, Topic } from '../types';

/** Form values (strings) → domain fields, and back. */

export type CourseInput = Pick<
  Course,
  | 'title'
  | 'description'
  | 'category'
  | 'instructor'
  | 'tone'
  | 'icon'
  | 'startDate'
  | 'targetDate'
  | 'status'
>;
export type SectionInput = Pick<CourseSection, 'title' | 'description'>;
export type TopicInput = Pick<
  Topic,
  'title' | 'description' | 'sectionId' | 'estimatedMinutes' | 'status'
>;
export type ResourceInput = Pick<
  LearningResource,
  'title' | 'type' | 'reference' | 'description' | 'topicId'
>;

const emptyToNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());

export function toCourseInput(values: CourseFormValues): CourseInput {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    category: values.category,
    instructor: emptyToNull(values.instructor),
    tone: values.tone,
    icon: values.icon,
    startDate: emptyToNull(values.startDate),
    targetDate: emptyToNull(values.targetDate),
    status: values.status,
  };
}

export function toCourseFormValues(course?: Course): CourseFormValues {
  return {
    title: course?.title ?? '',
    description: course?.description ?? '',
    category: course?.category ?? 'computer-science',
    instructor: course?.instructor ?? '',
    tone: course?.tone ?? 'green',
    icon: course?.icon ?? 'book',
    startDate: course?.startDate ?? '',
    targetDate: course?.targetDate ?? '',
    status: course?.status ?? 'not-started',
  };
}

export function toSectionInput(values: SectionFormValues): SectionInput {
  return { title: values.title.trim(), description: values.description.trim() };
}

export function toTopicInput(values: TopicFormValues): TopicInput {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    sectionId: values.sectionId,
    estimatedMinutes:
      values.estimatedMinutes.trim() === '' ? null : Number(values.estimatedMinutes),
    status: values.status,
  };
}

export function toTopicFormValues(topic: Topic | undefined, sectionId: string): TopicFormValues {
  return {
    title: topic?.title ?? '',
    description: topic?.description ?? '',
    sectionId: topic?.sectionId ?? sectionId,
    estimatedMinutes: topic?.estimatedMinutes != null ? String(topic.estimatedMinutes) : '',
    status: topic?.status ?? 'not-started',
  };
}

export function toResourceInput(values: ResourceFormValues): ResourceInput {
  return {
    title: values.title.trim(),
    type: values.type,
    reference: values.reference.trim(),
    description: values.description.trim(),
    topicId: emptyToNull(values.topicId),
  };
}

export function toResourceFormValues(
  resource: LearningResource | undefined,
  topicId = '',
): ResourceFormValues {
  return {
    title: resource?.title ?? '',
    type: resource?.type ?? 'website',
    reference: resource?.reference ?? '',
    description: resource?.description ?? '',
    topicId: resource?.topicId ?? topicId,
  };
}
