'use client';
import Link from 'next/link';
import { ExaminationDashboard } from '@/features/exams';
import { WorkActions, useWorkActions } from './actions';
import { useWork } from '../state/provider';
import { deadlines, workAnalytics, workHref, pct } from '../lib/derived';
import { useWorkToday, displayDate } from './shared';
export function WorkDashboard() {
  return (
    <WorkActions>
      <ConnectedDashboard />
    </WorkActions>
  );
}
function ConnectedDashboard() {
  const { edit } = useWorkActions();
  const { state } = useWork();
  const leaves = state.tasks.filter((t) => !state.tasks.some((c) => c.parentTaskId === t.id));
  return (
    <ExaminationDashboard
      workSummary={<WorkDashboardSummary />}
      onAddAssignment={() => edit({ table: 'assignments' })}
      assignmentProgress={pct(leaves.filter((t) => t.status === 'completed').length, leaves.length)}
    />
  );
}
function WorkDashboardSummary() {
  const { state } = useWork();
  const today = useWorkToday();
  const stats = workAnalytics(state, today);
  const due = deadlines(state)
    .filter((d) => !d.done)
    .slice(0, 3);
  const completed = state.tasks
    .filter((t) => t.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
    .slice(0, 2);
  return (
    <section className="aw-dashboard panel" aria-label="Assignment and project workspace summary">
      <div>
        <h2>Academic work, at a glance</h2>
        <p>
          {stats.assignments.pending} pending assignments · {stats.projects.active} active projects
          · {today ? stats.assignments.overdue : '—'} overdue assignments
        </p>
      </div>
      <div className="aw-dashboard-grid">
        <div>
          <h3>Open deadlines</h3>
          {due.length ? (
            due.map((d) => (
              <Link key={d.id} href={d.href}>
                {d.title}
                <span>{displayDate(d.date)}</span>
              </Link>
            ))
          ) : (
            <p>No open deadlines recorded.</p>
          )}
        </div>
        <div>
          <h3>Recently completed tasks</h3>
          {completed.length ? (
            completed.map((t) => (
              <Link key={t.id} href={workHref(t.ownerType, t.ownerId)}>
                {t.title}
                <span>{t.origin === 'sample' ? 'Illustrative sample' : 'This session'}</span>
              </Link>
            ))
          ) : (
            <p>No completed tasks yet.</p>
          )}
        </div>
      </div>
      <Link className="text-action" href="/assignments">
        Open assignment workspace →
      </Link>
    </section>
  );
}
