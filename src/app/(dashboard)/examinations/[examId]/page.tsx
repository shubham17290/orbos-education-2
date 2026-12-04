import type { Metadata } from 'next';
import { ExaminationDetails, sampleExamIds } from '@/features/exams';

export function generateStaticParams() {
  return sampleExamIds.map((examId) => ({ examId }));
}
export async function generateMetadata({
  params,
}: PageProps<'/examinations/[examId]'>): Promise<Metadata> {
  const { examId } = await params;
  return sampleExamIds.includes(examId) ? {} : { robots: { index: false, follow: false } };
}
export default async function ExamPage({ params }: PageProps<'/examinations/[examId]'>) {
  const { examId } = await params;
  return <ExaminationDetails key={examId} examId={examId} />;
}
