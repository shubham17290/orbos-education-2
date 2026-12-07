import { Suspense, type ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CoursesProvider } from '@/features/courses';
import { PlannerProvider } from '@/features/planner';
import '@/app/styles.css';
import { AssignmentsProvider } from '@/features/assignments';
import { CalendarSourcesProvider } from '@/components/calendar/calendar-sources';
import { ExaminationsProvider } from '@/features/exams';

/** One provider per domain. Academic work references shared course/exam/session IDs.
 * CalendarSourcesProvider holds read-only projections, never duplicate events.
 * State survives client navigation and resets on reload. Topic completion remains
 * owned by each domain; only the planner's explicit course action updates courses.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Opening your workspace…</p>}>
      <CalendarSourcesProvider>
        <CoursesProvider>
          <PlannerProvider>
            <ExaminationsProvider>
              <AssignmentsProvider>
                <DashboardShell>{children}</DashboardShell>
              </AssignmentsProvider>
            </ExaminationsProvider>
          </PlannerProvider>
        </CoursesProvider>
      </CalendarSourcesProvider>
    </Suspense>
  );
}
