import { notFound } from 'next/navigation';
import { CoursePlaceholder } from '@/components/dashboard/module-states';
import { courses } from '@/data/dashboard';

export function generateStaticParams() {
  return courses.map((course) => ({ courseId: course.id }));
}
export default async function CoursePage({ params }: PageProps<'/courses/[courseId]'>) {
  const { courseId } = await params;
  if (!courses.some((course) => course.id === courseId)) notFound();
  return <CoursePlaceholder courseId={courseId} />;
}
