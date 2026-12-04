import { Suspense, type ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import '@/styles.css';
import { CoursesProvider } from '@/features/courses';
import { ExaminationsProvider } from '@/features/exams';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Opening your workspace…</p>}>
      <CoursesProvider>
        <ExaminationsProvider>
          <DashboardShell>{children}</DashboardShell>
        </ExaminationsProvider>
      </CoursesProvider>
    </Suspense>
  );
}
