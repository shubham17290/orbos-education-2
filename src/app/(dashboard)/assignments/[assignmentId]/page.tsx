import type { Metadata } from 'next';
import { WorkDetail, sampleAssignmentIds } from '@/features/assignments';
export function generateStaticParams() {
  return sampleAssignmentIds.map((assignmentId) => ({ assignmentId }));
}
export async function generateMetadata({
  params,
}: PageProps<'/assignments/[assignmentId]'>): Promise<Metadata> {
  const { assignmentId } = await params;
  return sampleAssignmentIds.includes(assignmentId)
    ? {}
    : { robots: { index: false, follow: false } };
}
export default async function DetailPage({ params }: PageProps<'/assignments/[assignmentId]'>) {
  const { assignmentId } = await params;
  return <WorkDetail key={assignmentId} id={assignmentId} type="assignment" />;
}
