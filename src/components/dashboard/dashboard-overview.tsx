'use client';

import type { ReactNode } from 'react';
import { useDashboardNotice } from '../layout/dashboard-context';
import { WelcomeSection } from './welcome-section';
import { OverviewStats } from './overview-stats';
import { CourseOverview } from './course-overview';
import { UpcomingActivities } from './upcoming-activities';
import { WeeklyStudyChart } from './weekly-study-chart';
import { RecentActivity } from './recent-activity';
import { AcademicProgress } from './academic-progress';

export function DashboardOverview({
  examinations,
  workSummary,
  onAddAssignment,
  assignmentProgress,
  examinationProgress,
  preparationActivity,
}: {
  examinations?: ReactNode;
  workSummary?: ReactNode;
  onAddAssignment?: () => void;
  assignmentProgress?: number;
  examinationProgress?: number;
  preparationActivity?: string;
}) {
  const onNotice = useDashboardNotice();
  return (
    <>
      <WelcomeSection onNotice={onNotice} onAddAssignment={onAddAssignment} />
      <OverviewStats />
      <CourseOverview onNotice={onNotice} />
      {workSummary}
      <div className="dashboard-two-column">
        <UpcomingActivities examinations={examinations} />
        <WeeklyStudyChart onNotice={onNotice} />
        <RecentActivity onNotice={onNotice} preparationActivity={preparationActivity} />
        <AcademicProgress
          examinationProgress={examinationProgress}
          assignmentProgress={assignmentProgress}
        />
      </div>
    </>
  );
}
