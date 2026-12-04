import { Suspense, type ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { CoursesProvider } from '@/features/courses';
import { PlannerProvider } from '@/features/planner';
import '@/styles.css';
import { ExaminationsProvider } from '@/features/exams';

/**
 * Workspace layout. The in-memory feature stores are mounted here (rather
 * than per route) so Course Management, the Academic Planner and Examination
 * Preparation share ONE course store: planner subjects/sessions/milestones and
 * examination syllabi reference the same courses and topics, and completing a
 * topic from either module is visible in My Courses immediately. State survives client-side navigation and is reset
 * on a full reload — nothing is persisted yet.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Opening your workspace…</p>}>
      <CoursesProvider>
        <PlannerProvider>
          <ExaminationsProvider>
            <DashboardShell>{children}</DashboardShell>
          </ExaminationsProvider>
        </PlannerProvider>
      </CoursesProvider>
    </Suspense>
  );
}
