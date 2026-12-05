import type { Metadata } from 'next';
import { WorkDetail, sampleProjectIds } from '@/features/assignments';
export function generateStaticParams() {
  return sampleProjectIds.map((projectId) => ({ projectId }));
}
export async function generateMetadata({
  params,
}: PageProps<'/projects/[projectId]'>): Promise<Metadata> {
  const { projectId } = await params;
  return sampleProjectIds.includes(projectId) ? {} : { robots: { index: false, follow: false } };
}
export default async function DetailPage({ params }: PageProps<'/projects/[projectId]'>) {
  const { projectId } = await params;
  return <WorkDetail key={projectId} id={projectId} type="project" />;
}
