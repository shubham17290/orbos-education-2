'use client';

import { useDashboardNotice } from '../layout/dashboard-context';
import { WelcomeSection } from './welcome-section';
import { OverviewStats } from './overview-stats';
import { CourseOverview } from './course-overview';
import { UpcomingActivities } from './upcoming-activities';
import { WeeklyStudyChart } from './weekly-study-chart';
import { RecentActivity } from './recent-activity';
import { AcademicProgress } from './academic-progress';

export function DashboardOverview() {
  const onNotice = useDashboardNotice();
  return (
    <>
      <WelcomeSection onNotice={onNotice} />
      <OverviewStats />
      <CourseOverview onNotice={onNotice} />
      <div className="dashboard-two-column">
        <UpcomingActivities />
        <WeeklyStudyChart onNotice={onNotice} />
        <RecentActivity onNotice={onNotice} />
        <AcademicProgress />
      </div>
    </>
  );
}
