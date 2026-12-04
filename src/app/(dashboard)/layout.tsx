import { Suspense, type ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import '@/styles.css';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Opening your workspace…</p>}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
