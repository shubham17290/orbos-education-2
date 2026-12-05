'use client';
import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useWork } from '../state/provider';
import { assignmentOverdue, label, workAnalytics } from '../lib/derived';
import { WorkActions, useWorkActions } from './actions';
import { Add, Heading, Metrics, WorkNote, useWorkToday } from './shared';
import { WorkList } from './work-list';
import { TaskManager } from './task-manager';
import { DeadlineManager } from './deadlines';
import { SubmissionManager } from './submissions';
import { WorkAnalytics } from './analytics';
const sections = [
  'overview',
  'my-assignments',
  'projects',
  'tasks',
  'deadlines',
  'submissions',
  'completed-work',
];
export function AssignmentWorkspace({ initialSection = 'overview' }: { initialSection?: string }) {
  return (
    <WorkActions>
      <Workspace initialSection={initialSection} />
    </WorkActions>
  );
}
function Workspace({ initialSection }: { initialSection: string }) {
  const { state } = useWork();
  const { edit } = useWorkActions();
  const today = useWorkToday();
  const [section, setSection] = useState(initialSection);
  const stats = workAnalytics(state, today);
  return (
    <div className="aw-page">
      <header className="aw-page-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR MEANINGFUL WORK</span>
          <h1>Assignments & Projects</h1>
          <p>A clear next step for every deadline, practical and project.</p>
        </div>
        <Add onClick={() => edit({ table: 'assignments' })}>Create Assignment</Add>
      </header>
      <WorkNote />
      <Tabs.Root value={section} onValueChange={setSection}>
        <Tabs.List className="aw-tabs" aria-label="Assignment workspace sections">
          {sections.map((s) => (
            <Tabs.Trigger className="aw-tab" key={s} value={s}>
              {s === 'my-assignments' ? 'My Assignments' : label(s)}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content className="aw-tab-panel" value="overview">
          <Heading
            title="Your academic workload"
            description="Everything below is derived from your current in-memory records."
          />
          <Metrics
            items={[
              { label: 'Total Assignments', value: state.assignments.length },
              { label: 'Pending Assignments', value: stats.assignments.pending },
              {
                label: 'In Progress Assignments',
                value: state.assignments.filter((a) => a.status === 'in-progress').length,
              },
              { label: 'Submitted Assignments', value: stats.assignments.submitted },
              {
                label: 'Completed Assignments',
                value: state.assignments.filter(
                  (a) => a.status === 'completed' || a.status === 'evaluated',
                ).length,
              },
              {
                label: 'Overdue Assignments',
                value: today
                  ? state.assignments.filter((a) => assignmentOverdue(a, today)).length
                  : '—',
              },
            ]}
          />
          <div className="aw-callout">
            <div>
              <h2>One task at a time.</h2>
              <p>
                Break a major project into smaller steps. Progress follows the work you actually
                complete.
              </p>
            </div>
            <button className="button secondary" onClick={() => setSection('projects')}>
              Explore projects →
            </button>
          </div>
          <WorkAnalytics />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="my-assignments">
          <WorkList type="assignment" />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="projects">
          <WorkList type="project" />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="tasks">
          <TaskManager />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="deadlines">
          <DeadlineManager />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="submissions">
          <SubmissionManager />
        </Tabs.Content>
        <Tabs.Content className="aw-tab-panel" value="completed-work">
          <WorkList type="assignment" completedOnly />
          <div className="aw-section-gap" />
          <WorkList type="project" completedOnly />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
