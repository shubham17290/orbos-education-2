'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { topicProgress } from '../lib/analytics';
import { useExaminations } from '../state/exams-provider';
import { dateText, useToday } from './shared';

export function ExaminationDashboardPreview() {
  const { state } = useExaminations();
  const today = useToday();
  const exams = state.examinations
    .filter(
      (e) =>
        e.status !== 'archived' &&
        e.status !== 'completed' &&
        e.examDate &&
        (!today || e.examDate >= today),
    )
    .sort((a, b) => (a.examDate ?? '').localeCompare(b.examDate ?? ''))
    .slice(0, 2);
  return (
    <div className="em-dashboard-upcoming">
      <h3>Upcoming examinations · workspace targets</h3>
      {exams.length ? (
        exams.map((exam) => (
          <Link key={exam.id} href={`/examinations/${exam.id}`}>
            <strong>{exam.name}</strong>
            <span>{dateText(exam.examDate)}</span>
          </Link>
        ))
      ) : (
        <p className="em-note">No upcoming examination dates recorded.</p>
      )}
      <Link href="/examinations">View examination preparation →</Link>
    </div>
  );
}

/** Feature-owned composition keeps dashboard primitives independent of feature state. */
export function ExaminationDashboard({
  workSummary,
  onAddAssignment,
  assignmentProgress,
}: { workSummary?: ReactNode; onAddAssignment?: () => void; assignmentProgress?: number } = {}) {
  const { state } = useExaminations();
  const ids = new Set(state.examinations.filter((e) => e.status !== 'archived').map((e) => e.id));
  return (
    <DashboardOverview
      workSummary={workSummary}
      onAddAssignment={onAddAssignment}
      assignmentProgress={assignmentProgress}
      examinations={<ExaminationDashboardPreview />}
      examinationProgress={topicProgress(state.nodes.filter((n) => ids.has(n.examId))).percentage}
      preparationActivity={state.activities.find((a) => a.origin === 'session')?.message}
    />
  );
}
