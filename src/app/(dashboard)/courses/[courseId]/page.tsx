import type { Metadata } from 'next';
import { CourseDetail, sampleCourseIds } from '@/features/courses';

/** Illustrative sample courses are prerendered; courses created this session render on demand. */
export function generateStaticParams() {
  return sampleCourseIds.map((courseId) => ({ courseId }));
}

/**
 * Course data lives in client memory, so ids are resolved in the browser and
 * unknown ids show an in-page "course not found" state. Ids outside the sample
 * set are never indexable.
 */
export async function generateMetadata({
  params,
}: PageProps<'/courses/[courseId]'>): Promise<Metadata> {
  const { courseId } = await params;
  return sampleCourseIds.includes(courseId) ? {} : { robots: { index: false, follow: false } };
}

export default async function CoursePage({ params }: PageProps<'/courses/[courseId]'>) {
  const { courseId } = await params;
  return <CourseDetail key={courseId} courseId={courseId} />;
}
